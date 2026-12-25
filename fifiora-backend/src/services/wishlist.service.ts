import { supabaseAdmin } from "../lib/supabase.js";

interface WishlistRow {
  product_id: string;
}

interface ProductRow {
  id: string;
  slug: string;
  name: string;
  short_description: string | null;
  description: string | null;
  category_id: string | null;
  category_slug: string | null;
  subcategory_slug: string | null;
  brand: string | null;
  sku: string;
  price_kobo: number | string;
  sale_price_kobo: number | string | null;
  stock: number;
  rating: number | string | null;
  review_count: number | null;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  is_featured: boolean;
  is_trending: boolean;
  is_new_arrival: boolean;
  is_best_seller: boolean;
  created_at: string;
}

interface ImageRow {
  product_id: string;
  url: string;
  alt: string | null;
  width: number | null;
  height: number | null;
}

interface VariantRow {
  product_id: string;
  id: string;
  sku: string;
  label: string;
  options: Record<string, string> | null;
  price_kobo: number | string;
  sale_price_kobo: number | string | null;
  stock: number;
  image_url: string | null;
  image_alt: string | null;
}

interface SpecificationRow {
  product_id: string;
  label: string;
  value: string;
}

interface AudienceTagRow {
  product_id: string;
  tag: "MEN" | "WOMEN" | "UNISEX";
}

interface ProductCollectionRow {
  product_id: string;
  collections:
    | { slug: string }
    | { slug: string }[]
    | null;
}

export async function getWishlistProducts(userId: string) {
  const { data: wishlistRows, error: wishlistError } = await supabaseAdmin
    .from("wishlist_items")
    .select("product_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (wishlistError) throw wishlistError;

  const productIds = (wishlistRows ?? []).map(
    (row) => (row as WishlistRow).product_id
  );
  if (productIds.length === 0) return [];

  const { data: productData, error: productError } = await supabaseAdmin
    .from("products")
    .select("*")
    .in("id", productIds)
    .eq("status", "PUBLISHED");

  if (productError) throw productError;

  const products = (productData ?? []) as ProductRow[];
  if (products.length === 0) return [];

  const ids = products.map((product) => product.id);
  const [
    imagesResult,
    variantsResult,
    specificationsResult,
    audienceTagsResult,
    collectionsResult,
  ] = await Promise.all([
    supabaseAdmin
      .from("product_images")
      .select("product_id, url, alt, width, height")
      .in("product_id", ids)
      .order("sort_order", { ascending: true }),
    supabaseAdmin
      .from("product_variants")
      .select(
        "product_id, id, sku, label, options, price_kobo, sale_price_kobo, stock, image_url, image_alt"
      )
      .in("product_id", ids),
    supabaseAdmin
      .from("product_specifications")
      .select("product_id, label, value")
      .in("product_id", ids)
      .order("sort_order", { ascending: true }),
    supabaseAdmin
      .from("product_audience_tags")
      .select("product_id, tag")
      .in("product_id", ids),
    supabaseAdmin
      .from("product_collections")
      .select("product_id, collections(slug)")
      .in("product_id", ids),
  ]);

  for (const result of [
    imagesResult,
    variantsResult,
    specificationsResult,
    audienceTagsResult,
    collectionsResult,
  ]) {
    if (result.error) throw result.error;
  }

  const imagesByProduct = groupBy(
    (imagesResult.data ?? []) as ImageRow[],
    (row) => row.product_id
  );
  const variantsByProduct = groupBy(
    (variantsResult.data ?? []) as VariantRow[],
    (row) => row.product_id
  );
  const specificationsByProduct = groupBy(
    (specificationsResult.data ?? []) as SpecificationRow[],
    (row) => row.product_id
  );
  const audienceTagsByProduct = groupBy(
    (audienceTagsResult.data ?? []) as AudienceTagRow[],
    (row) => row.product_id
  );
  const collectionsByProduct = groupBy(
    (collectionsResult.data ?? []) as ProductCollectionRow[],
    (row) => row.product_id
  );

  const hydrated = products.map((product) => ({
    id: product.id,
    slug: product.slug,
    name: product.name,
    shortDescription: product.short_description ?? "",
    description: product.description ?? "",
    categoryId: product.category_id ?? "",
    categorySlug: product.category_slug ?? "",
    subcategorySlug: product.subcategory_slug ?? undefined,
    collectionSlugs: (collectionsByProduct.get(product.id) ?? [])
      .map((row) => {
        const collection = row.collections;
        return Array.isArray(collection) ? collection[0]?.slug : collection?.slug;
      })
      .filter((slug): slug is string => Boolean(slug)),
    audienceTags: (audienceTagsByProduct.get(product.id) ?? []).map(
      (row) => row.tag
    ),
    brand: product.brand ?? "Fifiora",
    sku: product.sku,
    priceKobo: Number(product.price_kobo),
    salePriceKobo:
      product.sale_price_kobo !== null
        ? Number(product.sale_price_kobo)
        : undefined,
    currency: "NGN" as const,
    images: (imagesByProduct.get(product.id) ?? []).map((image) => ({
      url: image.url,
      alt: image.alt || product.name,
      width: image.width ?? undefined,
      height: image.height ?? undefined,
    })),
    specifications: (
      specificationsByProduct.get(product.id) ?? []
    ).map(({ label, value }) => ({ label, value })),
    variants: (variantsByProduct.get(product.id) ?? []).map((variant) => ({
      id: variant.id,
      sku: variant.sku,
      label: variant.label,
      options: variant.options ?? {},
      priceKobo: Number(variant.price_kobo),
      salePriceKobo:
        variant.sale_price_kobo !== null
          ? Number(variant.sale_price_kobo)
          : undefined,
      stock: variant.stock,
      image: variant.image_url
        ? { url: variant.image_url, alt: variant.image_alt ?? product.name }
        : undefined,
    })),
    stock: product.stock,
    rating: Number(product.rating ?? 0),
    reviewCount: product.review_count ?? 0,
    status: product.status,
    isFeatured: product.is_featured,
    isTrending: product.is_trending,
    isNewArrival: product.is_new_arrival,
    isBestSeller: product.is_best_seller,
    createdAt: product.created_at,
  }));

  const wishlistOrder = new Map(productIds.map((id, index) => [id, index]));
  return hydrated.sort(
    (a, b) =>
      (wishlistOrder.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
      (wishlistOrder.get(b.id) ?? Number.MAX_SAFE_INTEGER)
  );
}

function groupBy<T>(
  rows: T[],
  getKey: (row: T) => string
): Map<string, T[]> {
  const grouped = new Map<string, T[]>();
  for (const row of rows) {
    const key = getKey(row);
    const group = grouped.get(key) ?? [];
    group.push(row);
    grouped.set(key, group);
  }
  return grouped;
}
