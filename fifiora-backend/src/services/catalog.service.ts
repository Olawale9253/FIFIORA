import { supabase } from "@/lib/supabase-client";
import type {
  Category,
  Collection,
  ImageAsset,
  PaginatedResponse,
  Product,
  ProductVariant,
} from "@/types";
import { getActivitySnapshot } from "@/lib/activity";

export interface ProductQueryParams {
  categorySlug?: string;
  collectionSlug?: string;
  audience?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

/* Row types ... keep as before ... */

interface ProductRow {
  id: string;
  slug: string;
  name: string;
  short_description: string;
  description: string;
  category_id: string | null;
  category_slug: string;
  subcategory_slug: string | null;
  brand: string;
  sku: string;
  price_kobo: number;
  sale_price_kobo: number | null;
  currency: string;
  stock: number;
  rating: number | string;
  review_count: number;
  status: string;
  is_featured: boolean;
  is_trending: boolean;
  is_new_arrival: boolean;
  is_best_seller: boolean;
  created_at: string;
}

interface ImageRow {
  product_id: string;
  url: string;
  alt: string;
  width: number | null;
  height: number | null;
}

interface VariantRow {
  product_id: string;
  id: string;
  sku: string;
  label: string;
  options: Record<string, string>;
  price_kobo: number;
  sale_price_kobo: number | null;
  stock: number;
  image_url: string | null;
  image_alt: string | null;
}

interface SpecRow {
  product_id: string;
  label: string;
  value: string;
}

interface TagRow {
  product_id: string;
  tag: "MEN" | "WOMEN" | "UNISEX";
}

interface CollectionRow {
  product_id: string;
  collection_id: string;
  collections: { slug: string }[] | null;
}

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  image_alt: string | null;
  sort_order: number;
}

interface CollectionDbRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  image_alt: string | null;
  is_curated: boolean;
}

async function hydrateProducts(rows: ProductRow[]): Promise<Product[]> {
  if (rows.length === 0) return [];

  const ids = rows.map((r) => r.id);

  const [imagesRes, variantsRes, specsRes, tagsRes, collectionsRes] =
    await Promise.all([
      supabase
        .from("product_images")
        .select("product_id, url, alt, width, height")
        .in("product_id", ids)
        .order("sort_order", { ascending: true }),
      supabase
        .from("product_variants")
        .select(
          "product_id, id, sku, label, options, price_kobo, sale_price_kobo, stock, image_url, image_alt"
        )
        .in("product_id", ids),
      supabase
        .from("product_specifications")
        .select("product_id, label, value")
        .in("product_id", ids)
        .order("sort_order", { ascending: true }),
      supabase
        .from("product_audience_tags")
        .select("product_id, tag")
        .in("product_id", ids),
      supabase
        .from("product_collections")
        .select("product_id, collection_id, collections(slug)")
        .in("product_id", ids),
    ]);

  const imagesBy = new Map<string, ImageRow[]>();
  for (const img of (imagesRes.data ?? []) as ImageRow[]) {
    const arr = imagesBy.get(img.product_id) ?? [];
    arr.push(img);
    imagesBy.set(img.product_id, arr);
  }

  const variantsBy = new Map<string, VariantRow[]>();
  for (const v of (variantsRes.data ?? []) as VariantRow[]) {
    const arr = variantsBy.get(v.product_id) ?? [];
    arr.push(v);
    variantsBy.set(v.product_id, arr);
  }

  const specsBy = new Map<string, SpecRow[]>();
  for (const s of (specsRes.data ?? []) as SpecRow[]) {
    const arr = specsBy.get(s.product_id) ?? [];
    arr.push(s);
    specsBy.set(s.product_id, arr);
  }

  const tagsBy = new Map<string, ("MEN" | "WOMEN" | "UNISEX")[]>();
  for (const t of (tagsRes.data ?? []) as TagRow[]) {
    const arr = tagsBy.get(t.product_id) ?? [];
    arr.push(t.tag);
    tagsBy.set(t.product_id, arr);
  }

  const collectionsBy = new Map<string, string[]>();
  for (const c of (collectionsRes.data ?? []) as CollectionRow[]) {
    const slug = c.collections?.[0]?.slug;
    if (!slug) continue;
    const arr = collectionsBy.get(c.product_id) ?? [];
    arr.push(slug);
    collectionsBy.set(c.product_id, arr);
  }

  return rows.map((row) => {
    const images: ImageAsset[] = (imagesBy.get(row.id) ?? []).map((img) => ({
      url: img.url,
      alt: img.alt || row.name,
      width: img.width ?? undefined,
      height: img.height ?? undefined,
    }));

    const variants: ProductVariant[] = (variantsBy.get(row.id) ?? []).map(
      (v) => ({
        id: v.id,
        sku: v.sku,
        label: v.label,
        options: v.options ?? {},
        priceKobo: Number(v.price_kobo),
        salePriceKobo:
          v.sale_price_kobo !== null ? Number(v.sale_price_kobo) : undefined,
        stock: v.stock,
        image: v.image_url
          ? { url: v.image_url, alt: v.image_alt ?? row.name }
          : undefined,
      })
    );

    const specifications = (specsBy.get(row.id) ?? []).map((s) => ({
      label: s.label,
      value: s.value,
    }));

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      shortDescription: row.short_description ?? "",
      description: row.description ?? "",
      categoryId: row.category_id ?? "",
      categorySlug: row.category_slug ?? "",
      subcategorySlug: row.subcategory_slug ?? undefined,
      collectionSlugs: collectionsBy.get(row.id) ?? [],
      audienceTags: tagsBy.get(row.id) ?? [],
      brand: row.brand ?? "Fifiora",
      sku: row.sku,
      priceKobo: Number(row.price_kobo),
      salePriceKobo:
        row.sale_price_kobo !== null ? Number(row.sale_price_kobo) : undefined,
      currency: "NGN",
      images,
      specifications,
      variants,
      stock: row.stock,
      rating: Number(row.rating ?? 0),
      reviewCount: row.review_count ?? 0,
      status: row.status as Product["status"],
      isFeatured: row.is_featured,
      isTrending: row.is_trending,
      isNewArrival: row.is_new_arrival,
      isBestSeller: row.is_best_seller,
      createdAt: row.created_at,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Activity scoring for Recommended (20 items, old + new mix)           */
/* ------------------------------------------------------------------ */

function daysSince(iso: string): number {
  const created = new Date(iso).getTime();
  if (Number.isNaN(created)) return 9999;
  return (Date.now() - created) / (1000 * 60 * 60 * 24);
}

function scoreProduct(
  product: Product,
  activity: {
    searches: string[];
    viewedSlugs: string[];
    cartProductIds: string[];
  }
): number {
  let score = 0;

  if (product.isFeatured) score += 30;
  if (product.isTrending) score += 20;
  if (product.isBestSeller) score += 20;
  if (product.isNewArrival) score += 15;

  const ageDays = daysSince(product.createdAt);
  if (ageDays <= 7) score += 25;
  else if (ageDays <= 30) score += 18;
  else if (ageDays <= 90) score += 10;
  else score += 4;

  if (activity.searches.length > 0) {
    const haystack = `${product.name} ${product.shortDescription} ${product.brand} ${product.categorySlug} ${product.sku}`.toLowerCase();
    for (const term of activity.searches) {
      if (haystack.includes(term)) score += 18;
    }
  }

  if (activity.viewedSlugs.includes(product.slug)) score += 10;
  if (activity.cartProductIds.includes(product.id)) score += 12;

  score += (product.rating || 0) * 2;

  return score;
}

/* ------------------------------------------------------------------ */
/* Public catalog API                                                  */
/* ------------------------------------------------------------------ */

export async function fetchProducts(
  params: ProductQueryParams = {}
): Promise<PaginatedResponse<Product>> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 12));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("products")
    .select("*", { count: "exact" })
    .eq("status", "PUBLISHED")
    .order("created_at", { ascending: false })
    .range(from, to);

  if (params.categorySlug && params.categorySlug !== "all") {
    query = query.eq("category_slug", params.categorySlug);
  }

  if (params.audience) {
    const audience = params.audience.toUpperCase();
    const { data: tagged } = await supabase
      .from("product_audience_tags")
      .select("product_id")
      .eq("tag", audience);

    const ids = (tagged ?? []).map((r: { product_id: string }) => r.product_id);
    if (ids.length === 0) {
      return { items: [], page, pageSize, total: 0, totalPages: 1 };
    }
    query = query.in("id", ids);
  }

  if (params.collectionSlug) {
    const { data: col } = await supabase
      .from("collections")
      .select("id")
      .eq("slug", params.collectionSlug)
      .eq("is_active", true)
      .maybeSingle();

    if (!col) {
      return { items: [], page, pageSize, total: 0, totalPages: 1 };
    }

    const { data: linked } = await supabase
      .from("product_collections")
      .select("product_id")
      .eq("collection_id", col.id);

    const ids = (linked ?? []).map((r: { product_id: string }) => r.product_id);
    if (ids.length === 0) {
      return { items: [], page, pageSize, total: 0, totalPages: 1 };
    }
    query = query.in("id", ids);
  }

  if (params.search) {
    const term = params.search.trim().toLowerCase();
    if (term) {
      query = query.or(
        `name.ilike.%${term}%,short_description.ilike.%${term}%,brand.ilike.%${term}%,sku.ilike.%${term}%`
      );
    }
  }

  const { data, error, count } = await query;
  if (error) throw new Error(error.message);

  const total = count ?? 0;
  const items = await hydrateProducts((data ?? []) as ProductRow[]);

  return {
    items,
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function fetchProductBySlug(slug: string): Promise<Product> {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("slug", slug)
    .eq("status", "PUBLISHED")
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error("Product not found");

  const hydrated = await hydrateProducts([data as ProductRow]);
  return hydrated[0];
}

export async function fetchRecommendedProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("status", "PUBLISHED")
    .order("created_at", { ascending: false })
    .limit(60);

  if (error) throw new Error(error.message);

  const hydrated = await hydrateProducts((data ?? []) as ProductRow[]);
  if (hydrated.length === 0) return [];

  const activity = getActivitySnapshot();

  const sorted = [...hydrated].sort(
    (a, b) => scoreProduct(b, activity) - scoreProduct(a, activity)
  );

  const limit = 20;
  const top = sorted.slice(0, limit);

  const newCount = top.filter((p) => p.isNewArrival).length;
  if (newCount >= limit - 3) {
    const older = sorted.filter((p) => !p.isNewArrival).slice(0, 4);
    return [...top.slice(0, limit - older.length), ...older].slice(0, limit);
  }

  return top;
}

export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug, description, image_url, image_alt, sort_order")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);

  return ((data ?? []) as CategoryRow[]).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description ?? undefined,
    image: c.image_url
      ? { url: c.image_url, alt: c.image_alt ?? c.name }
      : undefined,
    order: c.sort_order,
  }));
}

export async function fetchCollections(): Promise<Collection[]> {
  const { data, error } = await supabase
    .from("collections")
    .select("id, name, slug, description, image_url, image_alt, is_curated")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);

  return ((data ?? []) as CollectionDbRow[]).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description ?? undefined,
    image: c.image_url
      ? { url: c.image_url, alt: c.image_alt ?? c.name }
      : undefined,
    isCurated: c.is_curated,
  }));
}

export async function fetchRecentlyViewedProducts(
  slugs: string[]
): Promise<Product[]> {
  const cleanSlugs = Array.from(new Set(slugs.filter(Boolean))).slice(0, 5);
  if (cleanSlugs.length === 0) return [];

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .in("slug", cleanSlugs)
    .eq("status", "PUBLISHED");

  if (error) throw new Error(error.message);

  const hydrated = await hydrateProducts((data ?? []) as ProductRow[]);
  const bySlug = new Map(hydrated.map((p) => [p.slug, p]));

  return cleanSlugs
    .map((slug) => bySlug.get(slug))
    .filter((p): p is Product => Boolean(p));
}