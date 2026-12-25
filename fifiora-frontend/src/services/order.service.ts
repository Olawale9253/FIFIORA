import { apiClient } from "@/lib/api-client";
import type { Order } from "@/types";

import type { Address, PaymentMethod } from "@/types";

export interface CreateOrderPayload {
  shippingAddress: Omit<Address, "id" | "isDefault">;
  paymentMethod: PaymentMethod;
  couponCode?: string;
}

export function createOrder(payload: CreateOrderPayload): Promise<Order> {
  return apiClient<Order>("/orders", {
    method: "POST",
    body: payload,
  });
}

export function fetchOrders(): Promise<Order[]> {
  return apiClient<Order[]>("/orders");
}

export function fetchOrderById(orderId: string): Promise<Order> {
  return apiClient<Order>(`/orders/${encodeURIComponent(orderId)}`);
}