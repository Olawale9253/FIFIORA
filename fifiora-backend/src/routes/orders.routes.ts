import { Router } from "express";
import { z } from "zod";
import { supabaseAdmin } from "../lib/supabase.js";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/errors.js";

const router = Router();

const addressSchema = z.object({
  fullName: z.string().min(1),
  phone: z.string().min(1),
  email: z.string().email(),
  street: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
  landmark: z.string().optional(),
});

const createOrderSchema = z.object({
  shippingAddress: addressSchema,
  paymentMethod: z.enum(["CARD", "BANK_TRANSFER", "OPAY", "PALMPAY"]),
  couponCode: z.string().optional(),
});

const cardSchema = z.object({
  cardNumber: z.string().regex(/^\d{13,19}$/, "Card number must be 13 to 19 digits"),
  expiry: z
    .string()
    .regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Expiry must be MM/YY"),
  cvc: z.string().regex(/^\d{3,4}$/, "CVC must be 3 or 4 digits"),
});

const DELIVERY_FEE_KOBO = 250000; // ₦2,500

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(100000 + Math.random() * 900000);
  return `FIO${year}${random}`;
}

router.post("/", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const data = createOrderSchema.parse(req.body);
    const guestToken = (req.body as { guestToken?: string }).guestToken;

    let cartQuery = supabaseAdmin.from("carts").select("id");
    if (guestToken) {
      cartQuery = cartQuery.eq("guest_token", guestToken);
    } else {
      cartQuery = cartQuery.eq("user_id", userId);
    }

    const { data: cart, error: cartError } = await cartQuery.maybeSingle();
    if (cartError) throw cartError;
    if (!cart) throw new HttpError(400, "Cart not found");

    const { data: cartItems, error: itemsError } = await supabaseAdmin
      .from("cart_items")
      .select(
        "product_id, variant_id, quantity, unit_price_kobo, products(name, sku, stock), product_variants(label)"
      )
      .eq("cart_id", cart.id);

    if (itemsError) throw itemsError;
    if (!cartItems || cartItems.length === 0) {
      throw new HttpError(400, "Cart is empty");
    }

    for (const item of cartItems) {
      const product = item.products[0];
      if (!product || product.stock < item.quantity) {
        throw new HttpError(400, "Insufficient stock");
      }
    }


    const subtotalKobo = cartItems.reduce(
      (sum, i) => sum + Number(i.unit_price_kobo) * i.quantity,
      0
    );
    const deliveryFeeKobo = DELIVERY_FEE_KOBO;
    const totalKobo = subtotalKobo + deliveryFeeKobo;
    const orderNumber = generateOrderNumber();

    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: userId,
        status: "PENDING",
        payment_method: data.paymentMethod,
        payment_status: "PENDING",
        subtotal_kobo: subtotalKobo,
        discount_kobo: 0,
        delivery_fee_kobo: deliveryFeeKobo,
        total_kobo: totalKobo,
        coupon_code: data.couponCode ?? null,
        shipping_address: data.shippingAddress,
      })
      .select("id, order_number")
      .single();

    if (orderError) throw orderError;

    const orderItemsPayload = cartItems.map((item) => {
      const p = item.products[0];
      const v = item.product_variants[0];
      return {
        order_id: order.id,
        product_id: item.product_id,
        variant_id: item.variant_id,
        name: p?.name ?? "",
        variant_label: v?.label ?? null,
        sku: p?.sku ?? "",
        unit_price_kobo: Number(item.unit_price_kobo),
        quantity: item.quantity,
        line_total_kobo: Number(item.unit_price_kobo) * item.quantity,
      };
    });

    const { error: orderItemsError } = await supabaseAdmin
      .from("order_items")
      .insert(orderItemsPayload);

    if (orderItemsError) throw orderItemsError;

    res.status(201).json({
      orderId: order.id,
      orderNumber: order.order_number,
      totalKobo,
      paymentMethod: data.paymentMethod,
      paymentStatus: "PENDING",
    });
  } catch (err) {
    next(err);
  }
});

router.post("/:id/payment-success", requireAuth, async (req, res, next) => {
  try {
    const orderId = req.params.id;
    const userId = req.user!.id;

    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .select("id, user_id, payment_status, payment_method, total_kobo")
      .eq("id", orderId)
      .maybeSingle();

    if (orderError) throw orderError;
    if (!order) throw new HttpError(404, "Order not found");
    if (order.user_id !== userId) throw new HttpError(403, "Not allowed");

    if (order.payment_status === "SUCCEEDED") {
      return res.json({ ok: true });
    }

    const body = req.body as {
      paymentMethod?: string;
      card?: { cardNumber: string; expiry: string; cvc: string };
    };

    const method = body.paymentMethod ?? order.payment_method;

    if (method === "CARD") {
      const card = cardSchema.parse(body.card ?? {});

      const [mm, yy] = card.expiry.split("/").map(Number);
      const expiryDate = new Date(2000 + yy, mm, 1);
      if (expiryDate < new Date()) {
        throw new HttpError(400, "Card has expired");
      }

      // No real charge; simulated deduction accepted after format validation.
      // Replace with actual payment provider confirmation later.
    }

    const { data: items, error: itemsError } = await supabaseAdmin
      .from("order_items")
      .select("product_id, quantity")
      .eq("order_id", orderId);

    if (itemsError) throw itemsError;

    const itemsPayload = (items ?? []).map((i) => ({
      product_id: i.product_id,
      quantity: i.quantity,
    }));

    const { error: rpcError } = await supabaseAdmin.rpc("confirm_order_stock", {
      p_items: itemsPayload,
    });

    if (rpcError) throw new HttpError(400, rpcError.message);

    const { error: updateOrderError } = await supabaseAdmin
  .from("orders")
  .update({
    payment_status: "SUCCEEDED",
    status: "PROCESSING",
    confirmed_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  })
  .eq("id", orderId);

    if (updateOrderError) throw updateOrderError;

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get("/track/:orderNumber", async (req, res, next) => {
  try {
    const orderNumber = req.params.orderNumber;

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select("*")
      .eq("order_number", orderNumber)
      .maybeSingle();

    if (error) throw error;
    if (!order) throw new HttpError(404, "Order not found");

    if (order.order_tracking_used) {
      throw new HttpError(410, "Order tracking number already used");
    }

    if (order.payment_status !== "SUCCEEDED") {
      throw new HttpError(409, "Order payment not confirmed");
    }

    const { data: items, error: itemsError } = await supabaseAdmin
      .from("order_items")
      .select("*")
      .eq("order_id", order.id);

    if (itemsError) throw itemsError;

    // Mark tracking as used immediately after successful lookup
    await supabaseAdmin
      .from("orders")
      .update({ order_tracking_used: true })
      .eq("id", order.id);

    res.json({
      ...order,
      items: items ?? [],
    });
  } catch (err) {
    next(err);
  }
});

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.json(data ?? []);
  } catch (err) {
    next(err);
  }
});

router.get("/:id", requireAuth, async (req, res, next) => {
  try {
    const orderId = req.params.id;
    const userId = req.user!.id;

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();

    if (error) throw error;
    if (!order || order.user_id !== userId) {
      throw new HttpError(404, "Order not found");
    }

    const { data: items, error: itemsError } = await supabaseAdmin
      .from("order_items")
      .select("*")
      .eq("order_id", orderId);

    if (itemsError) throw itemsError;

    res.json({ ...order, items: items ?? [] });
  } catch (err) {
    next(err);
  }
});

export default router;