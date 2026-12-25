import type { ID, ImageAsset } from "./common";

export interface CartItem {
  id: ID;
  productId: ID;
  productSlug: string;
  variantId?: ID;
  name: string;
  variantLabel?: string;
  image: ImageAsset;
  unitPriceKobo: number;
  quantity: number;
  maxStock: number;
}

export interface Cart {
  id?: ID;
  items: CartItem[];
  subtotalKobo: number;
  discountKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
}