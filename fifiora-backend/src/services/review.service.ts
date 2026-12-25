import { apiClient } from "@/lib/api-client";

export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

export function fetchProductReviews(productId: string): Promise<ProductReview[]> {
  return apiClient<ProductReview[]>(`/products/${productId}/reviews`);
}

export function createProductReview(payload: {
  productId: string;
  rating: number;
  comment?: string;
}): Promise<void> {
  return apiClient<void>(`/products/${payload.productId}/reviews`, {
    method: "POST",
    body: {
      rating: payload.rating,
      comment: payload.comment ?? null,
    },
  });
}