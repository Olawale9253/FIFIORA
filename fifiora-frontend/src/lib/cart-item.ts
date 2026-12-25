import type { Product } from "@/types";
import type { LocalCartItem } from "@/store/cart-store";

export function toLocalCartItem(
  product: Product,
  quantity: number,
  variantId?: string
): Omit<LocalCartItem, "id"> {
  const variant =
    product.variants?.find((item) => item.id === variantId) ??
    product.variants?.[0];

  return {
    productId: product.id,
    productSlug: product.slug,
    variantId: variant?.id,
    name: product.name,
    variantLabel: variant?.label,
    image: variant?.image ?? product.images[0] ?? { url: "", alt: product.name },
    unitPriceKobo: product.salePriceKobo ?? product.priceKobo,
    quantity,
    maxStock: variant?.stock ?? product.stock,
  };
}
