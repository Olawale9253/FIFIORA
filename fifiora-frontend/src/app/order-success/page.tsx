"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Package,
  CreditCard,
  Truck,
  Clock,
  Heart,
  Headphones,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { LoadingState, ErrorState } from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import { trackOrderByNumber, type TrackedOrder } from "@/services/checkout.service";
import { formatNairaFromKobo } from "@/lib/format";
import { ROUTES } from "@/constants/routes";

function OrderSuccessContent() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("orderNumber") ?? "";

  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!orderNumber) {
        setError("Missing order number");
        setLoading(false);
        return;
      }
      try {
        const data = await trackOrderByNumber(orderNumber);
        if (!cancelled) {
          setOrder(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load order"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [orderNumber]);

  if (loading) {
    return (
      <AppShell>
        <LoadingState label="Loading order confirmation..." />
      </AppShell>
    );
  }

  if (error || !order) {
    return (
      <AppShell>
        <ErrorState message={error ?? "Order not found"} />
      </AppShell>
    );
  }

  const formattedDate = new Date(order.created_at).toLocaleDateString("en-NG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="rounded-3xl bg-gradient-to-r from-[#F7C6D9] via-[#F9DCE8] to-[#F3B6CE] p-6 sm:p-10 text-center relative overflow-hidden">
          <div className="relative z-10 flex flex-col items-center gap-4">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-white shadow-lg">
              <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
            </span>

            <h1 className="font-heading text-3xl font-bold text-primary sm:text-5xl">
              Order Successful!
            </h1>
            <p className="max-w-lg text-xs text-text/80 sm:text-base">
              Thank you for shopping with Fifiora. Your order has been placed
              successfully. You&apos;ll receive an email confirmation shortly.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <p className="flex items-center gap-1.5 text-[11px] text-muted">
              <Package className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Order Number
            </p>
            <p className="mt-1 text-sm font-bold text-text">
              #{order.order_number}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <p className="flex items-center gap-1.5 text-[11px] text-muted">
              <CreditCard className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Payment Status
            </p>
            <p className="mt-1 text-sm font-bold text-emerald-700">
              Paid
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <p className="flex items-center gap-1.5 text-[11px] text-muted">
              <Truck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Estimated Delivery
            </p>
            <p className="mt-1 text-sm font-bold text-text">
              Processing
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <p className="flex items-center gap-1.5 text-[11px] text-muted">
              <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Order Date
            </p>
            <p className="mt-1 text-sm font-bold text-text">{formattedDate}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-text">
              Order Summary
            </h2>
            <Link
              href={ROUTES.orders}
              className="text-xs font-semibold text-primary hover:underline"
            >
              View Order Details
            </Link>
          </div>

          <div className="divide-y divide-border">
            {order.items.map((item, idx) => (
              <div
                key={`${item.product_id}-${idx}`}
                className="flex items-center justify-between gap-3 py-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-text">{item.name}</p>
                  {item.variant_label && (
                    <p className="text-[11px] text-muted">
                      {item.variant_label}
                    </p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-muted">Qty: {item.quantity}</p>
                  <p className="font-bold text-primary">
                    {formatNairaFromKobo(item.line_total_kobo)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3">
            <span className="font-semibold text-text">Total Paid</span>
            <span className="font-heading text-2xl font-bold text-primary">
              {formatNairaFromKobo(order.total_kobo)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href={ROUTES.home}>
            <Button size="lg">
              <Package className="h-4 w-4" aria-hidden="true" />
              <span>Continue Shopping</span>
            </Button>
          </Link>

          <Link href={ROUTES.orders}>
            <Button variant="outline" size="lg">
              <Heart className="h-4 w-4" aria-hidden="true" />
              <span>View My Orders</span>
            </Button>
          </Link>

          <Link href={ROUTES.support}>
            <Button variant="outline" size="lg">
              <Headphones className="h-4 w-4" aria-hidden="true" />
              <span>Contact Support</span>
            </Button>
          </Link>
        </div>

        <div className="rounded-2xl bg-soft-pink/70 p-4 flex items-center justify-center gap-3 text-xs text-text">
          <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>
            Need help? Our support team is here for you. Reach out via our{" "}
            <Link href={ROUTES.support} className="font-semibold text-primary hover:underline">
              Support
            </Link>{" "}
            page.
          </span>
        </div>
      </div>
    </AppShell>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div />}>
      <OrderSuccessContent />
    </Suspense>
  );
}