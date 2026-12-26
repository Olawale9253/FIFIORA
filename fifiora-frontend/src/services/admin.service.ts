import { apiClient } from "@/lib/api-client";

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  imageAlt?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminCollection {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  imageAlt?: string;
  isCurated: boolean;
  isActive: boolean;
}

interface AdminCategoryResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  image_alt: string | null;
  sort_order: number;
  is_active: boolean;
}

interface AdminCollectionResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  image_alt: string | null;
  is_curated: boolean;
  is_active: boolean;
}

export interface AdminProduct {
  id: string;
  slug: string;
  name: string;
  sku: string;
  priceKobo: number;
  salePriceKobo?: number;
  stock: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  isFeatured: boolean;
  isTrending: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  createdAt: string;
}

export interface AdminImagePayload {
  url: string;
  alt: string;
  width?: number;
  height?: number;
  sortOrder: number;
}

export interface AdminVariantPayload {
  sku: string;
  label: string;
  options: Record<string, string>;
  priceKobo: number;
  salePriceKobo?: number | null;
  stock: number;
  imageUrl?: string;
  imageAlt?: string;
}

export interface AdminSpecPayload {
  label: string;
  value: string;
  sortOrder: number;
}

export interface AdminProductPayload {
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  categoryId: string;
  categorySlug: string;
  subcategorySlug?: string;
  brand: string;
  sku: string;
  priceKobo: number;
  salePriceKobo?: number | null;
  stock: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  isFeatured: boolean;
  isTrending: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  audienceTags: ("MEN" | "WOMEN" | "UNISEX")[];
  collectionSlugs: string[];
  images: AdminImagePayload[];
  variants: AdminVariantPayload[];
  specifications: AdminSpecPayload[];
}

export interface AdminProductDetail {
  product: {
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
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
    is_featured: boolean;
    is_trending: boolean;
    is_new_arrival: boolean;
    is_best_seller: boolean;
  };
  images: Array<{
    url: string;
    alt: string;
    width: number | null;
    height: number | null;
    sort_order: number;
  }>;
  variants: Array<{
    id: string;
    sku: string;
    label: string;
    options: Record<string, string>;
    price_kobo: number | string;
    sale_price_kobo: number | string | null;
    stock: number;
    image_url: string | null;
    image_alt: string | null;
  }>;
  specifications: Array<{
    label: string;
    value: string;
    sort_order: number;
  }>;
  audienceTags: ("MEN" | "WOMEN" | "UNISEX")[];
  collectionSlugs: string[];
}

export function adminFetchCategories(): Promise<AdminCategory[]> {
  return apiClient<AdminCategoryResponse[]>("/admin/categories").then((rows) =>
    rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description ?? undefined,
      imageUrl: row.image_url ?? undefined,
      imageAlt: row.image_alt ?? undefined,
      sortOrder: row.sort_order,
      isActive: row.is_active,
    }))
  );
}

export function adminCreateCategory(payload: Omit<AdminCategory, "id">): Promise<{ id: string }> {
  return apiClient<{ id: string }>("/admin/categories", {
    method: "POST",
    body: payload,
  });
}

export function adminUpdateCategory(
  id: string,
  payload: Partial<Omit<AdminCategory, "id">>
): Promise<void> {
  return apiClient<void>(`/admin/categories/${id}`, {
    method: "PATCH",
    body: payload,
  });
}

export function adminDeleteCategory(id: string): Promise<void> {
  return apiClient<void>(`/admin/categories/${id}`, {
    method: "DELETE",
  });
}

export function adminFetchCollections(): Promise<AdminCollection[]> {
  return apiClient<AdminCollectionResponse[]>("/admin/collections").then(
    (rows) =>
      rows.map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description ?? undefined,
        imageUrl: row.image_url ?? undefined,
        imageAlt: row.image_alt ?? undefined,
        isCurated: row.is_curated,
        isActive: row.is_active,
      }))
  );
}

export function adminCreateCollection(
  payload: Omit<AdminCollection, "id">
): Promise<{ id: string }> {
  return apiClient<{ id: string }>("/admin/collections", {
    method: "POST",
    body: payload,
  });
}

export function adminUpdateCollection(
  id: string,
  payload: Partial<Omit<AdminCollection, "id">>
): Promise<void> {
  return apiClient<void>(`/admin/collections/${id}`, {
    method: "PATCH",
    body: payload,
  });
}

export function adminDeleteCollection(id: string): Promise<void> {
  return apiClient<void>(`/admin/collections/${id}`, {
    method: "DELETE",
  });
}

export function adminFetchProducts(): Promise<AdminProduct[]> {
  return apiClient<AdminProduct[]>("/admin/products");
}

export function adminFetchProduct(id: string): Promise<AdminProductDetail> {
  return apiClient<AdminProductDetail>(`/admin/products/${id}`);
}

export function adminCreateProduct(
  payload: AdminProductPayload
): Promise<{ id: string }> {
  return apiClient<{ id: string }>("/admin/products", {
    method: "POST",
    body: payload,
  });
}

export function adminUpdateProduct(
  id: string,
  payload: Partial<AdminProductPayload>
): Promise<void> {
  return apiClient<void>(`/admin/products/${id}`, {
    method: "PATCH",
    body: payload,
  });
}

export function adminDeleteProduct(id: string): Promise<void> {
  return apiClient<void>(`/admin/products/${id}`, {
    method: "DELETE",
  });
}