"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  CreditCard,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldCheck,
  Package,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { apiClient } from "@/lib/api-client";
import { formatNairaFromKobo } from "@/lib/format";
import { useCart } from "@/hooks/use-cart";

interface OrderDetail {
  id: string;
  order_number: string;
  payment_status: string;
  status: string;
  total_kobo: number;
  subtotal_kobo: number;
  delivery_fee_kobo: number;
  payment_method: string;
}

interface OrderItem {
  name: string;
  variant_label?: string;
  quantity: number;
  unit_price_kobo: number;
  line_total_kobo: number;
}

function ProcessingContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId = searchParams.get("orderId") ?? "";
  const orderNumber = searchParams.get("orderNumber") ?? "";

  const { data: cart } = useCart();

  const {
    data: order,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => apiClient<OrderDetail>(`/orders/${orderId}`),
    enabled: Boolean(orderId),
    refetchInterval: (query) => {
      const data = query.state.data as OrderDetail | undefined;
      if (!data) return 2000;
      if (data.payment_status === "SUCCEEDED") return false;
      if (data.payment_status === "FAILED") return false;
      return 2000;
    },
  });

  useEffect(() => {
    if (order?.payment_status === "SUCCEEDED") {
      router.replace(
        `/order-success?orderNumber=${encodeURIComponent(orderNumber)}&orderId=${orderId}`
      );
    }
  }, [order, orderNumber, orderId, router]);

  const items: OrderItem[] = [];

  return (
    <AppShell>
      <div className="space-y-6">
        <Link
          href="/cart/checkout"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-xs font-medium text-primary hover:bg-soft-pink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Checkout</span>
        </Link>

        <div className="rounded-3xl bg-gradient-to-r from-[#F7C6D9] via-[#F9DCE8] to-[#F3B6CE] p-5 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/85 text-primary">
              <CreditCard className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-heading text-2xl font-bold text-text sm:text-4xl">
                Processing Payment
              </h1>
              <p className="mt-0.5 text-xs text-text/80 sm:text-sm">
                Please wait while we confirm your payment...
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm text-center space-y-6">
          <div className="flex flex-col items-center gap-3">
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-soft-pink">
              <span className="absolute inset-0 animate-ping rounded-full bg-accent/30" />
              <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-white text-primary">
                {isLoading || order?.payment_status !== "SUCCEEDED" ? (
                  <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                )}
              </span>
            </div>

            <h2 className="font-heading text-xl font-bold text-primary sm:text-2xl">
              Processing Your Payment...
            </h2>
            <p className="max-w-md text-xs text-muted sm:text-sm">
              This may take a few moments. Please do not close this page.
            </p>
          </div>

          {/* Steps */}
          <div className="grid grid-cols-1 gap-4 rounded-2xl bg-soft-pink/50 p-4 sm:grid-cols-3">
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="text-xs font-semibold text-text">Payment Sent</p>
              <p className="text-[11px] text-muted">
                Your payment details have been received.
              </p>
            </div>

            <div className="flex flex-col items-center gap-2 text-center">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-primary">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              </span>
              <p className="text-xs font-semibold text-text">
                Verifying Payment
              </p>
              <p className="text-[11px] text-muted">
                We are verifying your payment with our bank.
              </p>
            </div>

            <div className="flex flex-col items-center gap-2 text-center">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-muted">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="text-xs font-semibold text-text">
                Confirming Order
              </p>
              <p className="text-[11px] text-muted">
                Your order will be confirmed shortly.
              </p>
            </div>
          </div>

          {order && (
            <div className="rounded-2xl border border-border bg-background p-4 text-left space-y-3">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-primary" aria-hidden="true" />
                <span className="text-xs font-semibold text-text">
                  Order Details
                </span>
              </div>
              <div className="text-xs text-muted">
                Order Number:{" "}
                <span className="font-semibold text-text">{order.order_number}</span>
              </div>
              <div className="flex items-center justify-between text-sm border-t border-border pt-3">
                <span className="font-semibold text-text">Total Amount</span>
                <span className="font-heading text-lg font-bold text-primary">
                  {formatNairaFromKobo(order.total_kobo)}
                </span>
              </div>
            </div>
          )}

          {isError && (
            <p className="text-xs font-medium text-red-600">
              Could not verify payment status. Please check your orders.
            </p>
          )}
        </div>

        <div className="flex items-center justify-center gap-2 text-[11px] text-muted">
          <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Your payment is secured with bank-level encryption</span>
        </div>
      </div>
    </AppShell>
  );
}

export default function ProcessingPage() {
  return (
    <Suspense fallback={<div />}>
      <ProcessingContent />
    </Suspense>
  );
}