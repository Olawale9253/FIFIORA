import type { ID } from "./common";

export type PaymentMethod = "CARD" | "BANK_TRANSFER" | "OPAY" | "PALMPAY";

export type PaymentStatus =
  | "CREATED"
  | "PENDING"
  | "SUCCEEDED"
  | "FAILED"
  | "EXPIRED"
  | "CANCELLED"
  | "REFUND_PENDING"
  | "PARTIALLY_REFUNDED"
  | "REFUNDED";

export type FulfilmentStatus =
  | "PENDING"
  | "PROCESSING"
  | "READY_FOR_DISPATCH"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURN_IN_PROGRESS";

export interface Address {
  id?: ID;
  fullName: string;
  phone: string;
  email: string;
  street: string;
  city: string;
  state: string;
  landmark?: string;
  isDefault?: boolean;
}

export interface OrderLineItem {
  productId: ID;
  productSlug: string;
  variantId?: ID;
  name: string;
  variantLabel?: string;
  sku: string;
  unitPriceKobo: number;
  quantity: number;
  lineTotalKobo: number;
}

export interface Order {
  id: ID;
  orderNumber: string;
  items: OrderLineItem[];
  subtotalKobo: number;
  discountKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  fulfilmentStatus: FulfilmentStatus;
  shippingAddress: Address;
  createdAt: string;
}