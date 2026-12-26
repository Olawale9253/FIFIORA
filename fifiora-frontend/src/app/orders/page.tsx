"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Clock,
  Truck,
  CheckCircle2,
  XCircle,
  ArrowRight,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Check,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/States";
import { useQuery } from "@tanstack/react-query";
import { fetchOrders } from "@/services/order.service";
import { formatNairaFromKobo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/constants/routes";
import type { FulfilmentStatus, Order } from "@/types";
import { fetchCurrentUser } from "@/services/auth.service";
import { Button } from "@/components/ui/Button";

type FilterKey =
  | "all"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

const STEPS = ["Placed", "Processing", "Shipped", "Delivered"] as const;

function getStepIndex(status: FulfilmentStatus): number {
  switch (status) {
    case "PENDING":
    case "PROCESSING":
    case "READY_FOR_DISPATCH":
      return 1;
    case "SHIPPED":
      return 2;
    case "DELIVERED":
      return 3;
    case "CANCELLED":
    case "RETURN_IN_PROGRESS":
    default:
      return 0;
  }
}

function getStatusMeta(status: FulfilmentStatus) {
  switch (status) {
    case "PENDING":
    case "PROCESSING":
    case "READY_FOR_DISPATCH":
      return {
        label: "Processing",
        filter: "processing" as FilterKey,
        description: "Your order is being prepared.",
        icon: Clock,
        badgeClass: "bg-soft-pink text-primary",
        iconClass: "text-primary",
      };
    case "SHIPPED":
      return {
        label: "Shipped",
        filter: "shipped" as FilterKey,
        description: "Your order is on the way.",
        icon: Truck,
        badgeClass: "bg-soft-pink text-primary",
        iconClass: "text-primary",
      };
    case "DELIVERED":
      return {
        label: "Delivered",
        filter: "delivered" as FilterKey,
        description: "Your order has been delivered.",
        icon: CheckCircle2,
        badgeClass: "bg-emerald-50 text-emerald-700",
        iconClass: "text-emerald-600",
      };
    case "CANCELLED":
    case "RETURN_IN_PROGRESS":
      return {
        label: status === "CANCELLED" ? "Cancelled" : "Return In Progress",
        filter: "cancelled" as FilterKey,
        description:
          status === "CANCELLED"
            ? "This order was cancelled."
            : "Return is being processed.",
        icon: XCircle,
        badgeClass: "bg-red-50 text-red-700",
        iconClass: "text-red-600",
      };
  }
}

const PAGE_SIZE = 6;

export default function OrdersPage() {
  const { data: currentUser, isLoading: authLoading } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchCurrentUser,
    retry: false,
    staleTime: 1000 * 60,
  });

  const { data: orders, isLoading, isError, refetch } = useQuery({
    queryKey: ["orders"],
    queryFn: fetchOrders,
    enabled: Boolean(currentUser),
  });

  const [activeFilter, setActiveFilter] = useState<FilterKey>("all");
  const [page, setPage] = useState(1);

  const list = orders ?? [];

  const counts = useMemo(() => {
    const result: Record<FilterKey, number> = {
      all: list.length,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };

    for (const order of list) {
      const meta = getStatusMeta(order.fulfilmentStatus);
      result[meta.filter] += 1;
    }

    return result;
  }, [list]);

  const FILTERS: { key: FilterKey; label: string }[] = [
    { key: "all", label: "All Orders" },
    { key: "processing", label: "Processing" },
    { key: "shipped", label: "Shipped" },
    { key: "delivered", label: "Delivered" },
    { key: "cancelled", label: "Cancelled" },
  ];

  const filtered = useMemo(() => {
    if (activeFilter === "all") return list;
    return list.filter(
      (o) => getStatusMeta(o.fulfilmentStatus).filter === activeFilter
    );
  }, [list, activeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleFilterChange = (key: FilterKey) => {
    setActiveFilter(key);
    setPage(1);
  };

  return (
    <AppShell>
      <section className="space-y-5">
        {/* Sticky Header Banner — stays pinned under the Topbar */}
        <div className="sticky top-[64px] z-20 -mx-4 border-b border-[#F3D6E2] bg-[#F9EEF2]/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="overflow-hidden rounded-3xl bg-[#F9DCE8]">
            <img
              src="/images/banners/fifiora_my_orders_header.png"
              alt="My Orders — Track and manage all your orders in one place."
              className="block h-auto w-full object-contain"
            />
          </div>
        </div>

        {/* Filter Pills */}
        {!isLoading && !isError && list.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {FILTERS.map((f) => {
              const active = activeFilter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => handleFilterChange(f.key)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-colors sm:text-sm",
                    active
                      ? "bg-primary text-white"
                      : "bg-soft-pink text-text hover:bg-accent/50"
                  )}
                >
                  <span>
                    {f.label} ({counts[f.key]})
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Loading / Error / Empty States */}
        {authLoading || (Boolean(currentUser) && isLoading) ? (
          <LoadingState label="Loading your orders..." />
        ) : null}

        {!authLoading && !currentUser && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <ShoppingBag className="h-10 w-10 text-primary" aria-hidden="true" />
            <h3 className="mt-3 font-heading text-lg text-primary">
              Sign in to view your orders
            </h3>
            <p className="mt-1 max-w-sm text-sm text-muted">
              Log in to track purchases, delivery progress, and order history.
            </p>
            <Link href="/login?redirect=/orders" className="mt-4">
              <Button size="sm">Log In</Button>
            </Link>
          </div>
        )}

        {!authLoading && currentUser && isError && (
          <ErrorState
            message="Could not load your orders from the server."
            onRetry={() => refetch()}
          />
        )}

        {!authLoading && Boolean(currentUser) && !isLoading && !isError && list.length === 0 && (
          <EmptyState
            title="No orders yet"
            description="When you place an order, it will appear here."
          />
        )}

        {!isLoading &&
          !isError &&
          list.length > 0 &&
          filtered.length === 0 && (
            <EmptyState
              title="No orders in this status"
              description="Try selecting a different filter."
            />
          )}

        {/* Orders List */}
        {!isLoading && !isError && paginated.length > 0 && (
          <>
            <div className="space-y-4">
              {paginated.map((order) => (
                <OrderRow key={order.id} order={order} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-primary disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setPage(num)}
                      className={cn(
                        "inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                        num === safePage
                          ? "bg-primary text-white"
                          : "border border-border bg-surface text-text hover:bg-soft-pink"
                      )}
                    >
                      {num}
                    </button>
                  )
                )}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(totalPages, p + 1))
                  }
                  aria-label="Next page"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-primary disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </AppShell>
  );
}

function OrderRow({ order }: { order: Order }) {
  const meta = getStatusMeta(order.fulfilmentStatus);
  const StatusIcon = meta.icon;
  const stepIndex = getStepIndex(order.fulfilmentStatus);
  const isCancelled = order.fulfilmentStatus === "CANCELLED";

  const primaryItem = order.items[0];
  const extraCount = Math.max(0, order.items.length - 1);

  return (
    <article className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Thumbnail + Order Info */}
        <div className="flex items-start gap-4">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-soft-pink/70 sm:h-20 sm:w-20">
            {primaryItem ? (
              <div className="flex h-full w-full items-center justify-center text-primary">
                <ShoppingBag className="h-6 w-6" aria-hidden="true" />
              </div>
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <AlertCircle
                  className="h-5 w-5 text-muted"
                  aria-hidden="true"
                />
              </div>
            )}
          </div>

          <div className="min-w-0">
            <p className="text-sm font-bold text-text sm:text-base">
              Order #{order.orderNumber}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              Placed on:{" "}
              {new Date(order.createdAt).toLocaleString("en-NG", {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })}
            </p>

            {primaryItem && (
              <div className="mt-2 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-soft-pink px-2 py-1 text-[11px] font-medium text-primary">
                  <ShoppingBag className="h-3 w-3" aria-hidden="true" />
                  {primaryItem.quantity}x
                </span>
                {extraCount > 0 && (
                  <span className="rounded-full border border-border px-2 py-0.5 text-[11px] font-medium text-muted">
                    +{extraCount} more
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Center: Status + Progress Tracker */}
        <div className="flex-1 lg:max-w-md">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold sm:text-xs",
                meta.badgeClass
              )}
            >
              <StatusIcon
                className={cn("h-3.5 w-3.5", meta.iconClass)}
                aria-hidden="true"
              />
              <span>{meta.label}</span>
            </span>
          </div>

          <p className="mt-1.5 text-xs text-muted">{meta.description}</p>

          {/* 4-Step Progress */}
          <div className="mt-3">
            <div className="flex items-center">
              {STEPS.map((step, idx) => {
                const reached = !isCancelled && idx <= stepIndex;
                const isLast = idx === STEPS.length - 1;

                return (
                  <div
                    key={step}
                    className="flex flex-1 items-center last:flex-none"
                  >
                    <div className="flex flex-col items-center">
                      <span
                        className={cn(
                          "flex h-5 w-5 items-center justify-center rounded-full border-2",
                          isCancelled
                            ? "border-border bg-surface text-muted"
                            : reached
                              ? "border-primary bg-primary text-white"
                              : "border-border bg-surface text-muted"
                        )}
                      >
                        {reached && (
                          <Check className="h-3 w-3" aria-hidden="true" />
                        )}
                      </span>
                      <span
                        className={cn(
                          "mt-1 text-[10px] font-medium",
                          reached ? "text-primary" : "text-muted"
                        )}
                      >
                        {step}
                      </span>
                    </div>

                    {!isLast && (
                      <span
                        className={cn(
                          "-mt-4 h-0.5 flex-1",
                          !isCancelled && idx < stepIndex
                            ? "bg-primary"
                            : "bg-border"
                        )}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Total + View Details */}
        <div className="flex items-center justify-between gap-4 border-t border-border pt-3 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
          <p className="font-heading text-lg font-bold text-primary sm:text-xl">
            {formatNairaFromKobo(order.totalKobo)}
          </p>

          <Link
            href={`${ROUTES.orders}/${order.id}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-primary px-4 py-1.5 text-xs font-semibold text-primary transition hover:bg-soft-pink"
          >
            <span>View Details</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}