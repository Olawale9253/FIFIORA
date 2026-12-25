import { apiClient } from "@/lib/api-client";
import type { Cart } from "@/types";

export function fetchCart(): Promise<Cart> {
  return apiClient<Cart>("/cart");
}

export function addCartItem(payload: {
  productId: string;
  variantId?: string;
  quantity: number;
}): Promise<Cart> {
  return apiClient<Cart>("/cart/items", {
    method: "POST",
    body: payload,
  });
}

export function updateCartItem(itemId: string, quantity: number): Promise<Cart> {
  return apiClient<Cart>(`/cart/items/${encodeURIComponent(itemId)}`, {
    method: "PATCH",
    body: { quantity },
  });
}

export function removeCartItem(itemId: string): Promise<Cart> {
  return apiClient<Cart>(`/cart/items/${encodeURIComponent(itemId)}`, {
    method: "DELETE",
  });
}

export function applyCartCoupon(couponCode: string): Promise<Cart> {
  return apiClient<Cart>("/cart/coupon", {
    method: "POST",
    body: { couponCode },
  });
}

export function clearCart(): Promise<void> {
  return apiClient<void>("/cart", {
    method: "DELETE",
  });
}