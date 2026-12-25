import type { ID, ImageAsset } from "./common";

export type AudienceTag = "MEN" | "WOMEN" | "UNISEX";
export type ProductStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export interface ProductVariant {
  id: ID;
  sku: string;
  label: string;
  options: Record<string, string>;
  priceKobo: number;
  salePriceKobo?: number;
  stock: number;
  image?: ImageAsset;
}

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface Product {
  id: ID;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  categoryId: ID;
  categorySlug: string;
  subcategorySlug?: string;
  collectionSlugs: string[];
  audienceTags: AudienceTag[];
  brand: string;
  sku: string;
  priceKobo: number;
  salePriceKobo?: number;
  currency: "NGN";
  images: ImageAsset[];
  specifications: ProductSpecification[];
  variants: ProductVariant[];
  stock: number;
  rating: number;
  reviewCount: number;
  status: ProductStatus;
  isFeatured?: boolean;
  isTrending?: boolean;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  createdAt: string;
}