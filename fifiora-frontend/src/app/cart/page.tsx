"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ShoppingCart,
  Trash2,
  Minus,
  Plus,
  Lock,
  Tag,
  Ticket,
  Info,
  CheckCircle2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import {
  useCart,
  useUpdateCartItem,
  useRemoveCartItem,
  useApplyCartCoupon,
  useClearCart,
} from "@/hooks/use-cart";
import { fetchCurrentUser } from "@/services/auth.service";
import { formatNairaFromKobo } from "@/lib/format";
import { SITE_CONFIG } from "@/config/site";
import { ROUTES } from "@/constants/routes";

export default function CartPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: cart, isLoading, isError, refetch } = useCart();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const applyCoupon = useApplyCartCoupon();
  const clearCart = useClearCart();

  const [couponCode, setCouponCode] = useState("");
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(false);

  const items = cart?.items ?? [];
  const subtotalKobo =
    cart?.subtotalKobo ??
    items.reduce((sum, item) => sum + item.unitPriceKobo * item.quantity, 0);
  const discountKobo = cart?.discountKobo ?? 0;
  const deliveryFeeKobo =
    items.length > 0 ? SITE_CONFIG.standardDeliveryFeeKobo : 0;
  const totalKobo = subtotalKobo + deliveryFeeKobo - discountKobo;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setCouponFeedback(null);
    applyCoupon.mutate(couponCode.trim(), {
      onSuccess: () => {
        setCouponFeedback("Coupon applied successfully.");
        setCouponCode("");
      },
      onError: () => {
        setCouponFeedback("Invalid or expired coupon code.");
      },
    });
  };

  const goToCheckout = async () => {
    setCheckingAuth(true);
    try {
      const user = await queryClient.fetchQuery({
        queryKey: ["auth", "me"],
        queryFn: fetchCurrentUser,
        staleTime: 1000 * 60 * 5,
      });
      if (!user) {
        router.push("/login?redirect=/cart/checkout");
        return;
      }
      router.push("/cart/checkout");
    } catch {
      router.push("/login?redirect=/cart/checkout");
    } finally {
      setCheckingAuth(false);
    }
  };

  return (
    <AppShell>
      <section className="space-y-5">
        <div className="-mx-4 border-b border-[#F3D6E2] bg-[#F9EEF2]/95 px-4 py-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="overflow-hidden rounded-3xl bg-[#F9DCE8]">
            <img
              src="/images/banners/fifiora_cart_header.png"
              alt="Shopping Cart — Review your items and proceed to checkout."
              className="block h-auto w-full object-contain"
            />
          </div>
        </div>

        {isLoading && <LoadingState label="Loading your cart..." />}

        {isError && (
          <ErrorState
            message="Could not load your cart from the server."
            onRetry={() => refetch()}
          />
        )}

        {!isLoading && !isError && items.length === 0 && (
          <EmptyState
            title="Your cart is empty"
            description="Browse products and add items to your cart."
          />
        )}

        {!isLoading && !isError && items.length > 0 && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
                <div className="hidden grid-cols-12 items-center gap-2 border-b border-border bg-soft-pink/60 px-4 py-3 text-xs font-semibold text-primary sm:grid">
                  <span className="col-span-5">Product</span>
                  <span className="col-span-2 text-center">Price</span>
                  <span className="col-span-3 text-center">Quantity</span>
                  <span className="col-span-1 text-right">Total</span>
                  <span className="col-span-1 text-right">Actions</span>
                </div>

                <div className="divide-y divide-border">
                  {items.map((item) => {
                    const isThisItemUpdating =
                      updateItem.isPending &&
                      updateItem.variables?.itemId === item.id;

                    return (
                      <div
                        key={item.id}
                        className="grid grid-cols-1 items-center gap-3 px-4 py-4 sm:grid-cols-12 sm:gap-2"
                      >
                        <div className="flex items-center gap-3 sm:col-span-5">
                          <span className="hidden h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-white sm:flex">
                            <CheckCircle2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </span>

                          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-soft-pink/60">
                            {item.image?.url ? (
                              <img
                                src={item.image.url}
                                alt={item.image.alt || item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[10px] text-muted">
                                No image
                              </div>
                            )}
                          </div>

                          <div className="min-w-0">
                            <Link
                              href={`${ROUTES.products}/${item.productSlug}`}
                              className="line-clamp-1 text-sm font-semibold text-text hover:text-primary"
                            >
                              {item.name}
                            </Link>
                            {item.variantLabel && (
                              <p className="mt-0.5 text-xs text-muted">
                                {item.variantLabel}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-sm sm:col-span-2 sm:justify-center">
                          <span className="text-xs text-muted sm:hidden">
                            Price:
                          </span>
                          <span className="font-semibold text-primary">
                            {formatNairaFromKobo(item.unitPriceKobo)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between sm:col-span-3 sm:justify-center">
                          <span className="text-xs text-muted sm:hidden">
                            Quantity:
                          </span>
                          <div className="inline-flex items-center rounded-full border border-border bg-background">
                            <button
                              type="button"
                              onClick={() =>
                                updateItem.mutate({
                                  itemId: item.id,
                                  quantity: item.quantity - 1,
                                })
                              }
                              disabled={
                                isThisItemUpdating || item.quantity <= 1
                              }
                              aria-label="Decrease quantity"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-primary disabled:opacity-40"
                            >
                              <Minus
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>

                            <span className="min-w-7 text-center text-xs font-semibold text-text">
                              {item.quantity}
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                updateItem.mutate({
                                  itemId: item.id,
                                  quantity: item.quantity + 1,
                                })
                              }
                              disabled={
                                isThisItemUpdating ||
                                item.quantity >= item.maxStock
                              }
                              aria-label="Increase quantity"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-primary disabled:opacity-40"
                            >
                              <Plus
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-sm sm:col-span-1 sm:justify-end">
                          <span className="text-xs text-muted sm:hidden">
                            Total:
                          </span>
                          <span className="font-bold text-primary">
                            {formatNairaFromKobo(
                              item.unitPriceKobo * item.quantity
                            )}
                          </span>
                        </div>

                        <div className="flex justify-end sm:col-span-1">
                          <button
                            type="button"
                            onClick={() => removeItem.mutate(item.id)}
                            disabled={removeItem.isPending}
                            aria-label={`Remove ${item.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-soft-pink text-primary hover:bg-accent/40 disabled:opacity-50"
                          >
                            <Trash2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => clearCart.mutate()}
                  disabled={clearCart.isPending}
                  className="inline-flex items-center gap-1.5 rounded-full border border-primary px-4 py-2 text-xs font-semibold text-primary hover:bg-soft-pink disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {clearCart.isPending ? "Clearing..." : "Clear Cart"}
                  </span>
                </button>

                <Link
                  href={ROUTES.products}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                >
                  <span>Continue Shopping</span>
                </Link>
              </div>
            </div>

            <aside className="h-fit space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm lg:col-span-4">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-primary" aria-hidden="true" />
                <h2 className="font-heading text-lg font-bold text-text">
                  Order Summary
                </h2>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between text-muted">
                  <span>Subtotal</span>
                  <span className="font-semibold text-text">
                    {formatNairaFromKobo(subtotalKobo)}
                  </span>
                </div>

                {discountKobo > 0 && (
                  <div className="flex items-center justify-between text-muted">
                    <span>Discount</span>
                    <span className="font-semibold text-primary">
                      -{formatNairaFromKobo(discountKobo)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between text-muted">
                  <span className="inline-flex items-center gap-1">
                    <span>Delivery Fee</span>
                    <Info
                      className="h-3.5 w-3.5 text-muted"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="font-semibold text-text">
                    {formatNairaFromKobo(deliveryFeeKobo)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="text-sm font-semibold text-text">Total</span>
                <span className="font-heading text-xl font-bold text-primary">
                  {formatNairaFromKobo(totalKobo)}
                </span>
              </div>

              <form onSubmit={handleApplyCoupon} className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Ticket
                      className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-primary"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="Enter coupon code"
                      className="h-9 w-full rounded-xl border border-border bg-background pl-8 pr-3 text-xs text-text placeholder:text-muted focus:border-primary focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={applyCoupon.isPending}
                    className="h-9 rounded-xl bg-primary px-3 text-xs font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
                  >
                    {applyCoupon.isPending ? "Applying..." : "Apply"}
                  </button>
                </div>

                {couponFeedback && (
                  <p className="text-[11px] font-medium text-primary">
                    {couponFeedback}
                  </p>
                )}
              </form>

              <Button
                className="w-full"
                size="lg"
                onClick={goToCheckout}
                disabled={checkingAuth}
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span>
                  {checkingAuth ? "Checking account..." : "Proceed to Checkout"}
                </span>
              </Button>

              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="text-[11px] text-muted">or</span>
                <span className="h-px flex-1 bg-border" />
              </div>

              <Link href={ROUTES.products} className="block">
                <Button variant="secondary" className="w-full">
                  <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                  <span>Continue Shopping</span>
                </Button>
              </Link>
            </aside>
          </div>
        )}
      </section>
    </AppShell>
  );
}