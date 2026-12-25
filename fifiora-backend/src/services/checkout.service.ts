import { apiClient } from "@/lib/api-client";

export interface CheckoutAddress {
  fullName: string;
  phone: string;
  email: string;
  street: string;
  city: string;
  state: string;
  landmark?: string;
}

export interface CreateOrderPayload {
  shippingAddress: CheckoutAddress;
  paymentMethod: "CARD" | "BANK_TRANSFER" | "OPAY" | "PALMPAY";
  couponCode?: string;
  guestToken?: string;
}

export interface CreateOrderResponse {
  orderId: string;
  orderNumber: string;
  totalKobo: number;
  paymentMethod: string;
  paymentStatus: string;
}

export function createOrder(
  payload: CreateOrderPayload
): Promise<CreateOrderResponse> {
  return apiClient<CreateOrderResponse>("/orders", {
    method: "POST",
    body: payload,
  });
}

export function markOrderPaymentSuccess(
  orderId: string,
  payload?: {
    paymentMethod: string;
    card?: { cardNumber: string; expiry: string; cvc: string };
  }
): Promise<{ ok: boolean }> {
  return apiClient<{ ok: boolean }>(`/orders/${orderId}/payment-success`, {
    method: "POST",
    body: payload,
  });
}

export interface TrackedOrder {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method: string;
  subtotal_kobo: number;
  delivery_fee_kobo: number;
  total_kobo: number;
  shipping_address: {
    fullName: string;
    phone: string;
    email: string;
    street: string;
    city: string;
    state: string;
    landmark?: string;
  };
  created_at: string;
  confirmed_at?: string;
  items: {
    name: string;
    variant_label?: string;
    quantity: number;
    unit_price_kobo: number;
    line_total_kobo: number;
    product_id: string;
    variant_id?: string;
    sku: string;
  }[];
}

export function trackOrderByNumber(orderNumber: string): Promise<TrackedOrder> {
  return apiClient<TrackedOrder>(`/orders/track/${encodeURIComponent(orderNumber)}`);
}