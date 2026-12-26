import { supabase } from "@/lib/supabase-client";
import { SITE_CONFIG } from "@/config/site";
import type { Cart, CartItem, ImageAsset } from "@/types";

const GUEST_TOKEN_KEY = "fifiora_guest_token";
const RESERVATION_MINUTES = 5;

function getGuestToken(): string {
  if (typeof window === "undefined") return "server";
  let token = window.localStorage.getItem(GUEST_TOKEN_KEY);
  if (!token) {
    token =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.localStorage.setItem(GUEST_TOKEN_KEY, token);
  }
  return token;
}

function reservationExpiryIso(): string {
  return new Date(Date.now() + RESERVATION_MINUTES * 60 * 1000).toISOString();
}

async function getOrCreateCartId(): Promise<string> {
  const guestToken = getGuestToken();

  const { data: existing, error } = await supabase
    .from("carts")
    .select("id")
    .eq("guest_token", guestToken)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (existing?.id) return existing.id as string;

  const { data: created, error: createError } = await supabase
    .from("carts")
    .insert({ guest_token: guestToken })
    .select("id")
    .single();

  if (createError) throw new Error(createError.message);
  return created.id as string;
}

interface CartItemRow {
  id: string;
  cart_id: string;
  product_id: string;
  variant_id: string | null;
  quantity: number;
  unit_price_kobo: number;
  reserved_until: string;
  products: {
    slug: string;
    name: string;
    stock: number;
    images: { url: string; alt: string }[];
  } | null;
  product_variants: { label: string } | null;
}

async function getReservedQtyExcludingCart(
  productId: string,
  excludeCartId: string
): Promise<number> {
  const nowIso = new Date().toISOString();

  const { data, error } = await supabase
    .from("cart_items")
    .select("quantity, cart_id, reserved_until")
    .eq("product_id", productId)
    .neq("cart_id", excludeCartId);

  if (error) throw new Error(error.message);

  return (data ?? []).reduce((sum, row) => {
    if (!row.reserved_until || row.reserved_until <= nowIso) return sum;
    return sum + Number(row.quantity ?? 0);
  }, 0);
}

async function mapCartItems(rows: CartItemRow[]): Promise<CartItem[]> {
  const nowIso = new Date().toISOString();

  const result: CartItem[] = [];

  for (const row of rows) {
    const stock = row.products?.stock ?? 0;
    const reservedByOthers = await getReservedQtyExcludingCart(
      row.product_id,
      row.cart_id
    );

    const remainingForUser = Math.max(
      0,
      stock - reservedByOthers
    );

    const image: ImageAsset =
      row.products?.images?.[0] ?? { url: "", alt: row.products?.name ?? "" };

    result.push({
      id: row.id,
      productId: row.product_id,
      productSlug: row.products?.slug ?? "",
      variantId: row.variant_id ?? undefined,
      name: row.products?.name ?? "",
      variantLabel: row.product_variants?.label ?? undefined,
      image,
      unitPriceKobo: Number(row.unit_price_kobo),
      quantity: row.quantity,
      maxStock: remainingForUser,
    });
  }

  return result;
}

export async function releaseExpiredReservations(): Promise<void> {
  const nowIso = new Date().toISOString();
  const { error } = await supabase
    .from("cart_items")
    .delete()
    .lt("reserved_until", nowIso);

  if (error) {
    // Ignore cleanup errors to avoid blocking UI
  }
}

export async function fetchCart(): Promise<Cart> {
  await releaseExpiredReservations();

  const cartId = await getOrCreateCartId();

  const { data, error } = await supabase
    .from("cart_items")
    .select(
      `
      id,
      cart_id,
      product_id,
      variant_id,
      quantity,
      unit_price_kobo,
      reserved_until,
      products ( slug, name, stock, images:product_images(url, alt) ),
      product_variants ( label )
    `
    )
    .eq("cart_id", cartId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);

  const items = await mapCartItems((data ?? []) as unknown as CartItemRow[]);
  const subtotalKobo = items.reduce(
    (sum, item) => sum + item.unitPriceKobo * item.quantity,
    0
  );
  const deliveryFeeKobo =
    items.length > 0 ? SITE_CONFIG.standardDeliveryFeeKobo : 0;

  return {
    id: cartId,
    items,
    subtotalKobo,
    discountKobo: 0,
    deliveryFeeKobo,
    totalKobo: subtotalKobo + deliveryFeeKobo,
  };
}

export async function addCartItem(payload: {
  productId: string;
  variantId?: string;
  quantity: number;
}): Promise<void> {
  const [cartId, productResult] = await Promise.all([
    getOrCreateCartId(),
    supabase
      .from("products")
      .select("id, price_kobo, sale_price_kobo, stock, status")
      .eq("id", payload.productId)
      .maybeSingle(),
  ]);

  const { data: product, error: productError } = productResult;

  if (productError) throw new Error(productError.message);
  if (!product || product.status !== "PUBLISHED") {
    throw new Error("Product not available");
  }
  if (product.stock <= 0) throw new Error("Out of stock");

  const reservedByOthers = await getReservedQtyExcludingCart(
    payload.productId,
    cartId
  );
  const remainingForUser = Math.max(0, product.stock - reservedByOthers);

  if (remainingForUser <= 0) {
    throw new Error("Out of stock");
  }

  const unitPrice =
    product.sale_price_kobo !== null
      ? Number(product.sale_price_kobo)
      : Number(product.price_kobo);

  let existingQuery = supabase
    .from("cart_items")
    .select("id, quantity")
    .eq("cart_id", cartId)
    .eq("product_id", payload.productId);

  if (payload.variantId) {
    existingQuery = existingQuery.eq("variant_id", payload.variantId);
  } else {
    existingQuery = existingQuery.is("variant_id", null);
  }

  const { data: existing, error: existingError } =
    await existingQuery.maybeSingle();
  if (existingError) throw new Error(existingError.message);

  const currentQty = existing?.quantity ? Number(existing.quantity) : 0;
  const allowedQty = Math.min(currentQty + payload.quantity, remainingForUser);

  if (allowedQty <= currentQty) {
    throw new Error("Out of stock");
  }

  const expiresAt = reservationExpiryIso();

  if (existing?.id) {
    const { error: updateError } = await supabase
      .from("cart_items")
      .update({
        quantity: allowedQty,
        unit_price_kobo: unitPrice,
        reserved_until: expiresAt,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id);

    if (updateError) throw new Error(updateError.message);
  } else {
    const { error: insertError } = await supabase.from("cart_items").insert({
      cart_id: cartId,
      product_id: payload.productId,
      variant_id: payload.variantId ?? null,
      quantity: allowedQty,
      unit_price_kobo: unitPrice,
      reserved_until: expiresAt,
    });

    if (insertError) throw new Error(insertError.message);
  }

}

export async function updateCartItem(
  itemId: string,
  quantity: number
): Promise<Cart> {
  await releaseExpiredReservations();

  if (quantity <= 0) return removeCartItem(itemId);

  const { data: item, error: itemError } = await supabase
    .from("cart_items")
    .select("cart_id, product_id")
    .eq("id", itemId)
    .maybeSingle();

  if (itemError) throw new Error(itemError.message);
  if (!item) throw new Error("Cart item not found");

  const { data: product, error: productError } = await supabase
    .from("products")
    .select("stock")
    .eq("id", item.product_id)
    .maybeSingle();

  if (productError) throw new Error(productError.message);
  if (!product) throw new Error("Product not found");

  const reservedByOthers = await getReservedQtyExcludingCart(
    item.product_id,
    item.cart_id
  );
  const remainingForUser = Math.max(0, product.stock - reservedByOthers);
  const allowedQty = Math.min(quantity, remainingForUser);

  if (allowedQty <= 0) {
    throw new Error("Out of stock");
  }

  const { error } = await supabase
    .from("cart_items")
    .update({
      quantity: allowedQty,
      reserved_until: reservationExpiryIso(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", itemId);

  if (error) throw new Error(error.message);
  return fetchCart();
}

export async function removeCartItem(itemId: string): Promise<Cart> {
  const { error } = await supabase
    .from("cart_items")
    .delete()
    .eq("id", itemId);

  if (error) throw new Error(error.message);
  return fetchCart();
}

export async function clearCart(): Promise<void> {
  const cartId = await getOrCreateCartId();
  const { error } = await supabase
    .from("cart_items")
    .delete()
    .eq("cart_id", cartId);
  if (error) throw new Error(error.message);
}

export async function applyCartCoupon(_couponCode: string): Promise<Cart> {
  return fetchCart();
}