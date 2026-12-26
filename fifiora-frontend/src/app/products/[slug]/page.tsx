"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Heart,
  ShoppingCart,
  Star,
  Truck,
  RotateCcw,
  Check,
  AlertCircle,
  Minus,
  Plus,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { LoadingState, ErrorState } from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import { ProductCard } from "@/components/product/ProductCard";
import { useProduct } from "@/hooks/use-product";
import { useAddCartItem, useCart } from "@/hooks/use-cart";
import {
  useRecentlyViewedProducts,
} from "@/hooks/use-products";
import {
  useAddToWishlist,
  useRemoveFromWishlist,
  useWishlist,
} from "@/hooks/use-wishlist";
import { fetchCurrentUser } from "@/services/auth.service";
import {
  fetchProductReviews,
  createProductReview,
} from "@/services/review.service";
import { formatNairaFromKobo } from "@/lib/format";
import { toLocalCartItem } from "@/lib/cart-item";
import { recordCartActivity, recordViewedProduct } from "@/lib/activity";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/constants/routes";
import Image from "next/image";

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? "";
  const queryClient = useQueryClient();

  const { data: product, isLoading, isError, refetch } = useProduct(slug);
  const addCart = useAddCartItem();
  const { data: cartData } = useCart();

  const { data: wishlist } = useWishlist();
  const addWish = useAddToWishlist();
  const removeWish = useRemoveFromWishlist();

  const { data: currentUser } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchCurrentUser,
    retry: false,
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ["reviews", product?.id],
    queryFn: () => fetchProductReviews(product!.id),
    enabled: Boolean(product?.id),
  });

  const { data: recentlyViewed = [] } = useRecentlyViewedProducts();

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(
    undefined
  );
  const [quantity, setQuantity] = useState(1);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    if (product?.slug) {
      recordViewedProduct(product.slug);
    }
  }, [product?.slug]);

  useEffect(() => {
    const interval = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    }, 30_000);
    return () => clearInterval(interval);
  }, [queryClient]);

  const submitReview = useMutation({
    mutationFn: async () => {
      if (!product) return;
      await createProductReview({
        productId: product.id,
        rating: reviewRating,
        comment: reviewComment.trim() || undefined,
      });
    },
    onSuccess: () => {
      setReviewComment("");
      setReviewRating(5);
      queryClient.invalidateQueries({ queryKey: ["reviews", product?.id] });
    },
    onError: (err: unknown) => {
      setReviewError(
        err instanceof Error ? err.message : "Could not submit review"
      );
    },
  });

  if (isLoading) {
    return (
      <AppShell>
        <LoadingState label="Loading product details..." />
      </AppShell>
    );
  }

  if (isError || !product) {
    return (
      <AppShell>
        <ErrorState
          message="Could not load this product from the server."
          onRetry={() => refetch()}
        />
      </AppShell>
    );
  }

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0];

  const displayPrice =
    selectedVariant?.salePriceKobo ??
    selectedVariant?.priceKobo ??
    product.salePriceKobo ??
    product.priceKobo;

  const originalPrice = selectedVariant?.priceKobo ?? product.priceKobo;
  const hasDiscount = displayPrice < originalPrice;

  const stockForVariant = selectedVariant
    ? selectedVariant.stock
    : product.stock;

  const myCartItems =
    cartData?.items?.filter((i) => i.productId === product.id) ?? [];

  const myCartQty = myCartItems.reduce((sum, i) => sum + i.quantity, 0);

  const remainingFromCart = myCartItems.length
    ? Math.max(...myCartItems.map((i) => i.maxStock))
    : undefined;

  const remainingAvailable =
    remainingFromCart !== undefined
      ? remainingFromCart
      : stockForVariant;

  const effectiveRemaining = Math.max(0, remainingAvailable);
  const outOfStock = effectiveRemaining <= 0;
  const lowStock = effectiveRemaining > 0 && effectiveRemaining <= 5;

  const canAddMore = Math.max(0, effectiveRemaining - myCartQty);
  const addDisabled = addCart.isPending || outOfStock || canAddMore <= 0;

  const isWished = wishlist?.some((p) => p.id === product.id) ?? false;
  const images = product.images ?? [];
  const activeImage = images[selectedImageIndex] ?? images[0];

  const avgRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : product.rating;
  const reviewCount =
    reviews.length > 0 ? reviews.length : product.reviewCount;

  const handleAddToCart = () => {
    if (addDisabled) return;
    const qty = Math.min(quantity, canAddMore);
    if (qty <= 0) return;

    recordCartActivity(product.id);
    addCart.mutate({
      productId: product.id,
      variantId: selectedVariant?.id,
      localItem: toLocalCartItem(product, qty, selectedVariant?.id),
    });
  };

  const toggleWishlist = () => {
    if (isWished) removeWish.mutate({ productId: product.id });
    else addWish.mutate({ productId: product.id, product });
  };

  const recentList =
    recentlyViewed.length > 0 ? recentlyViewed.slice(0, 5) : [product];

  return (
    <AppShell>
      <div className="space-y-6">
        <Link
          href={ROUTES.products}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to All Products</span>
        </Link>

        <div className="grid h-[calc(100dvh-190px)] min-h-[460px] max-h-[760px] grid-cols-1 grid-rows-[minmax(0,1.1fr)_minmax(0,0.9fr)] gap-4 overflow-hidden lg:grid-cols-2 lg:grid-rows-1 lg:gap-8">
          {/* Image gallery */}
          <div className="flex min-h-0 flex-col gap-3">
            <div className="relative min-h-0 flex-1 overflow-hidden rounded-3xl border border-border bg-soft-pink/60">
              {activeImage?.url ? (
                <Image
                  src={activeImage.url}
                  alt={activeImage.alt || product.name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  priority
                  className="object-contain p-2"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-sm text-muted">
                  No image available
                </div>
              )}

              <button
                type="button"
                onClick={toggleWishlist}
                aria-label={isWished ? "Remove from wishlist" : "Add to wishlist"}
                disabled={addWish.isPending || removeWish.isPending}
                className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-primary shadow"
              >
                <Heart
                  className={cn("h-5 w-5", isWished && "fill-primary")}
                  aria-hidden="true"
                />
              </button>
            </div>

            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={img.url + idx}
                    type="button"
                    onClick={() => setSelectedImageIndex(idx)}
                    className={cn(
                      "relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-soft-pink/40",
                      idx === selectedImageIndex
                        ? "border-primary"
                        : "border-transparent"
                    )}
                  >
                    {img.url && (
                      <Image
                        src={img.url}
                        alt={img.alt || product.name}
                        fill
                        sizes="64px"
                        className="h-full w-full object-contain p-1"
                      />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product info */}
          <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted">
                {product.brand} · {product.categorySlug}
              </p>
              <h1 className="mt-1 font-heading text-3xl font-bold text-text">
                {product.name}
              </h1>
              <p className="mt-2 text-sm text-muted">
                {product.shortDescription}
              </p>
            </div>

            <div className="flex items-center gap-2 text-sm">
              <div className="flex items-center gap-1">
                <Star
                  className="h-4 w-4 fill-amber-400 text-amber-400"
                  aria-hidden="true"
                />
                <span className="font-semibold text-text">
                  {avgRating.toFixed(1)}
                </span>
              </div>
              <span className="text-muted">({reviewCount} reviews)</span>
              <span className="text-muted">· SKU: {product.sku}</span>
            </div>

            <div className="flex items-baseline gap-3">
              <span className="font-heading text-3xl font-bold text-primary">
                {formatNairaFromKobo(displayPrice)}
              </span>
              {hasDiscount && (
                <del className="text-base text-muted">
                  {formatNairaFromKobo(originalPrice)}
                </del>
              )}
            </div>

            {/* Availability */}
            {outOfStock ? (
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-600">
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
                Out of Stock
              </p>
            ) : lowStock ? (
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-600">
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
                Only {effectiveRemaining} left in stock
              </p>
            ) : (
              <p className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                <Check className="h-4 w-4" aria-hidden="true" />
                In Stock ({effectiveRemaining} available)
              </p>
            )}

            {/* Variants */}
            {product.variants.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Select Option
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const isSelected =
                      (selectedVariantId ?? product.variants[0]?.id) ===
                      variant.id;
                    const disabled = variant.stock <= 0;

                    return (
                      <button
                        key={variant.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          setSelectedVariantId(variant.id);
                          setQuantity(1);
                        }}
                        className={cn(
                          "rounded-xl border px-3 py-2 text-sm font-medium transition",
                          isSelected
                            ? "border-primary bg-primary text-white"
                            : "border-border bg-surface text-text hover:border-primary/50",
                          disabled && "cursor-not-allowed opacity-40"
                        )}
                      >
                        {variant.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity & Add to Cart */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="inline-flex items-center rounded-full border border-border bg-surface">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1 || addDisabled}
                  className="px-3 py-2 text-sm font-medium text-text disabled:opacity-40"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="min-w-8 text-center text-sm font-semibold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(canAddMore, q + 1))
                  }
                  disabled={quantity >= canAddMore || addDisabled}
                  className="px-3 py-2 text-sm font-medium text-text disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <Button size="lg" disabled={addDisabled} onClick={handleAddToCart}>
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                <span>
                  {outOfStock
                    ? "Out of Stock"
                    : canAddMore <= 0
                      ? "All available in your cart"
                      : addCart.isPending
                        ? "Adding..."
                        : addCart.isSuccess
                          ? "Added"
                          : "Add to Cart"}
                </span>
              </Button>
            </div>

            {!outOfStock && canAddMore <= 0 && (
              <p className="text-xs text-muted">
                You already have all available stock in your cart. Complete
                checkout or remove items from your cart to add more.
              </p>
            )}

            {/* Delivery highlights */}
            <div className="grid grid-cols-1 gap-3 rounded-2xl bg-soft-pink/70 p-4 sm:grid-cols-2">
              <div className="flex items-center gap-2 text-xs text-text">
                <Truck className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Local & nationwide delivery</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-text">
                <RotateCcw className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Eligible returns & exchanges</span>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1 pt-2">
              <h2 className="font-heading text-lg font-bold text-text">
                Description
              </h2>
              <p className="text-sm leading-relaxed text-muted">
                {product.description}
              </p>
            </div>

            {/* Specifications */}
            {product.specifications.length > 0 && (
              <div className="space-y-2 pt-2">
                <h2 className="font-heading text-lg font-bold text-text">
                  Specifications
                </h2>
                <dl className="divide-y divide-border rounded-2xl border border-border bg-surface text-sm">
                  {product.specifications.map((spec, index) => (
                    <div
                      key={`${spec.label}-${index}`}
                      className="flex items-center justify-between px-4 py-2.5"
                    >
                      <dt className="text-muted">{spec.label}</dt>
                      <dd className="font-medium text-text">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {/* Ratings & Reviews */}
            <div className="space-y-3 pt-2">
              <h2 className="font-heading text-lg font-bold text-text">
                Ratings &amp; Reviews
              </h2>

              <div className="flex h-[28rem] max-h-[70vh] min-h-0 flex-col rounded-2xl border border-border bg-surface p-4">
                <div className="shrink-0">
                  <div className="flex items-center gap-2">
                    <Star
                      className="h-5 w-5 fill-amber-400 text-amber-400"
                      aria-hidden="true"
                    />
                    <span className="font-heading text-xl font-bold text-text">
                      {avgRating.toFixed(1)}
                    </span>
                    <span className="text-xs text-muted">
                      based on {reviewCount}{" "}
                      {reviewCount === 1 ? "review" : "reviews"}
                    </span>
                  </div>

                  {currentUser ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        setReviewError(null);
                        submitReview.mutate();
                      }}
                      className="mt-4 space-y-2"
                    >
                      <p className="text-xs font-semibold text-text">
                        Leave a review
                      </p>

                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            aria-label={`Rate ${star} star`}
                            className="text-amber-400"
                          >
                            <Star
                              className={
                                star <= reviewRating
                                  ? "h-5 w-5 fill-amber-400"
                                  : "h-5 w-5"
                              }
                              aria-hidden="true"
                            />
                          </button>
                        ))}
                      </div>

                      <textarea
                        rows={3}
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Share your experience with this product"
                        className="w-full rounded-xl border border-border bg-background p-3 text-sm focus:border-primary focus:outline-none"
                      />

                      {reviewError && (
                        <p className="text-xs font-medium text-red-600">
                          {reviewError}
                        </p>
                      )}
                      <button
                        type="submit"
                        disabled={submitReview.isPending}
                        className="inline-flex h-9 items-center justify-center rounded-full bg-primary px-4 text-xs font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
                      >
                        {submitReview.isPending
                          ? "Submitting..."
                          : "Submit Review"}
                      </button>
                    </form>
                  ) : (
                    <p className="mt-3 text-xs text-muted">
                      <Link
                        href="/login"
                        className="font-semibold text-primary hover:underline"
                      >
                        Log in
                      </Link>{" "}
                      to leave a review.
                    </p>
                  )}
                </div>

                <div className="mt-5 min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {reviews.length === 0 ? (
                    <p className="text-xs text-muted">No reviews yet.</p>
                  ) : (
                    reviews.map((review) => (
                      <div
                        key={review.id}
                        className="rounded-xl border border-border bg-background p-3 text-sm"
                      >
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={
                                  star <= review.rating
                                    ? "h-3.5 w-3.5 fill-amber-400 text-amber-400"
                                    : "h-3.5 w-3.5 text-muted"
                                }
                                aria-hidden="true"
                              />
                            ))}
                          </div>
                          <span className="text-[11px] text-muted">
                            {new Date(review.createdAt).toLocaleDateString(
                              "en-NG"
                            )}
                          </span>
                        </div>
                        {review.comment && (
                          <p className="mt-1 text-xs text-text">
                            {review.comment}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recently Viewed */}
        {recentList.length > 0 && (
          <section className="space-y-4 pt-2">
            <h2 className="font-heading text-xl font-bold text-text">
              Recently Viewed
            </h2>

            <div className="hidden grid-cols-3 gap-4 sm:grid lg:grid-cols-5">
              {recentList.slice(0, 5).map((item) => (
                <ProductCard
                  key={`desktop-${item.id}`}
                  product={item}
                  showAddToCart={false}
                />
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4 sm:hidden">
              {recentList.slice(0, 2).map((item) => (
                <ProductCard
                  key={`mobile-${item.id}`}
                  product={item}
                  showAddToCart={false}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}