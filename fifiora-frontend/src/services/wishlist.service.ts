import { apiClient } from "@/lib/api-client";
import type { Product } from "@/types";

export function fetchWishlist(): Promise<Product[]> {
  return apiClient<Product[]>("/wishlist");
}

export function addToWishlist(productId: string): Promise<void> {
  return apiClient<void>("/wishlist", {
    method: "POST",
    body: { productId },
  });
}

export function removeFromWishlist(productId: string): Promise<void> {
  return apiClient<void>(`/wishlist/${encodeURIComponent(productId)}`, {
    method: "DELETE",
  });
}