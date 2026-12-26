"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Heart,
  ShoppingCart,
  Star,
  ChevronDown,
  LayoutGrid,
  List
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  LoadingState,
  ErrorState,
  EmptyState,
} from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import {
  useWishlist,
  useRemoveFromWishlist,
} from "@/hooks/use-wishlist";
import { useAddCartItem } from "@/hooks/use-cart";
import { toLocalCartItem } from "@/lib/cart-item";
import { formatNairaFromKobo } from "@/lib/format";
import { getCategoryIcon } from "@/lib/category-icons";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";
import { fetchCurrentUser } from "@/services/auth.service";
import { useQuery } from "@tanstack/react-query";

type SortKey = "recent" | "price-asc" | "price-desc" | "rating";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "recent", label: "Recently Added" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
];

export default function WishlistPage() {
  const { data: currentUser, isLoading: authLoading } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchCurrentUser,
    retry: false,
    staleTime: 1000 * 60,
  });
  const { data: wishlist, isLoading, isError, refetch } = useWishlist();
  const removeWishlist = useRemoveFromWishlist();
  const addCart = useAddCartItem();

  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [cartErrorProductId, setCartErrorProductId] = useState<string | null>(
    null
  );
  const [sortBy, setSortBy] = useState<SortKey>("recent");
  const [sortOpen, setSortOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const items = currentUser ? (wishlist ?? []) : [];

  const filterPills = useMemo(() => {
    if (items.length === 0) return [];

    const counts = new Map<string, { label: string; count: number }>();
    for (const item of items) {
      const slug = item.categorySlug || "other";
      const existing = counts.get(slug);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(slug, {
          label: slug
            .replace(/-/g, " ")
            .replace(/\b\w/g, (c) => c.toUpperCase()),
          count: 1,
        });
      }
    }

    return [
      { slug: "all", label: "All Items", count: items.length },
      ...Array.from(counts.entries()).map(([slug, info]) => ({
        slug,
        label: info.label,
        count: info.count,
      })),
    ];
  }, [items]);

  const wishlistFilterButtons =
    Boolean(currentUser) && !isLoading && !isError && filterPills.length > 0 ? (
      <div className="flex items-center gap-2">
        {filterPills.map((pill) => {
          const active = activeFilter === pill.slug;
          const iconSrc = getCategoryIcon(pill.slug, pill.label);

          return (
            <button
              key={pill.slug}
              type="button"
              onClick={() => setActiveFilter(pill.slug)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors sm:gap-2 sm:px-4 sm:py-2 sm:text-sm",
                active
                  ? "bg-primary text-white"
                  : "bg-soft-pink text-text hover:bg-accent/50"
              )}
            >
              {iconSrc && (
                <img
                  src={iconSrc}
                  alt=""
                  aria-hidden="true"
                  className={cn(
                    "h-4 w-4 shrink-0 object-contain sm:h-[18px] sm:w-[18px]",
                    active && "brightness-0 invert"
                  )}
                />
              )}
              <span>
                {pill.label} ({pill.count})
              </span>
            </button>
          );
        })}
      </div>
    ) : undefined;

  const filtered = useMemo(() => {
    const list =
      activeFilter === "all"
        ? [...items]
        : items.filter((p) => p.categorySlug === activeFilter);

    if (sortBy === "price-asc") {
      list.sort(
        (a, b) =>
          (a.salePriceKobo ?? a.priceKobo) -
          (b.salePriceKobo ?? b.priceKobo)
      );
    } else if (sortBy === "price-desc") {
      list.sort(
        (a, b) =>
          (b.salePriceKobo ?? b.priceKobo) -
          (a.salePriceKobo ?? a.priceKobo)
      );
    } else if (sortBy === "rating") {
      list.sort((a, b) => b.rating - a.rating);
    } else {
      list.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    return list;
  }, [items, activeFilter, sortBy]);

  const activeSortLabel =
    SORT_OPTIONS.find((o) => o.value === sortBy)?.label ?? "Recently Added";

  const handleAddToCart = (product: Product) => {
    setCartErrorProductId(null);
    addCart.mutate({
      productId: product.id,
      variantId: product.variants?.[0]?.id,
      localItem: toLocalCartItem(product, 1),
    }, {
      onError: () => setCartErrorProductId(product.id),
    });
  };

  return (
    <AppShell topbarContent={wishlistFilterButtons}>
      <section className="space-y-5">
        <div className="-mx-4 border-b border-[#F3D6E2] bg-[#F9EEF2]/95 px-4 py-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="overflow-hidden rounded-3xl bg-[#F9DCE8]">
            <img
              src="/images/banners/wishlist-header.png"
              alt="My Wishlist — Your favourite items, saved for later."
              className="block h-auto w-full object-contain"
            />
          </div>
        </div>

        {/* Filter Pills + Custom Sort + View Toggle */}
        {Boolean(currentUser) && !isLoading && !isError && filterPills.length > 0 && (
          <div className="flex items-center justify-end gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted">Sort by:</span>
                <div ref={sortRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setSortOpen((o) => !o)}
                    className="inline-flex h-9 min-w-[160px] items-center justify-between gap-2 rounded-full border border-border bg-surface px-3.5 text-xs font-medium text-text hover:border-primary/50 focus:border-primary focus:outline-none"
                  >
                    <span>{activeSortLabel}</span>
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 text-muted transition-transform",
                        sortOpen && "rotate-180"
                      )}
                      aria-hidden="true"
                    />
                  </button>

                  {sortOpen && (
                    <div className="absolute right-0 z-30 mt-1.5 w-48 overflow-hidden rounded-2xl border border-border bg-surface p-1.5 shadow-lg">
                      {SORT_OPTIONS.map((option) => {
                        const selected = sortBy === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => {
                              setSortBy(option.value);
                              setSortOpen(false);
                            }}
                            className={cn(
                              "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors",
                              selected
                                ? "bg-primary text-white"
                                : "text-text hover:bg-soft-pink"
                            )}
                          >
                            <span>{option.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 rounded-full border border-border bg-surface p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-label="Grid view"
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-full transition-colors",
                    viewMode === "grid"
                      ? "bg-primary text-white"
                      : "bg-soft-pink text-primary hover:bg-accent/40"
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  aria-label="List view"
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-full transition-colors",
                    viewMode === "list"
                      ? "bg-primary text-white"
                      : "bg-soft-pink text-primary hover:bg-accent/40"
                  )}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
          </div>
        )}

        {/* States */}
        {authLoading || (Boolean(currentUser) && isLoading) ? (
          <LoadingState label="Loading your wishlist..." />
        ) : null}

        {!authLoading && !currentUser && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Heart className="h-10 w-10 text-primary" aria-hidden="true" />
            <h3 className="mt-3 font-heading text-lg text-primary">
              Sign in to save your favourites
            </h3>
            <p className="mt-1 max-w-sm text-sm text-muted">
              Log in to add products to your wishlist and access them anytime.
            </p>
            <Link href="/login?redirect=/wishlist" className="mt-4">
              <Button size="sm">Log In</Button>
            </Link>
          </div>
        )}

        {!authLoading && currentUser && isError && (
          <ErrorState
            message="Could not load your wishlist from the server."
            onRetry={() => refetch()}
          />
        )}

        {!authLoading && Boolean(currentUser) && !isLoading && !isError && items.length === 0 && (
          <EmptyState
            title="Your wishlist is empty"
            description="Save products you love and they will appear here."
          />
        )}

        {/* Live Wishlist Content + Side Card */}
        {Boolean(currentUser) && !isLoading && !isError && items.length > 0 && (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-4">
            <div
              className={cn(
                "xl:col-span-3",
                viewMode === "grid"
                  ? "flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:snap-none sm:grid-cols-2 sm:overflow-visible sm:pb-0 lg:grid-cols-3"
                  : "flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:block sm:snap-none sm:space-y-4 sm:overflow-visible sm:pb-0"
              )}
            >
              {filtered.map((product) => {
                const displayPrice =
                  product.salePriceKobo ?? product.priceKobo;
                const hasDiscount =
                  typeof product.salePriceKobo === "number" &&
                  product.salePriceKobo < product.priceKobo;
                const discountPercent = hasDiscount
                  ? Math.round(
                      ((product.priceKobo -
                        (product.salePriceKobo as number)) /
                        product.priceKobo) *
                        100
                    )
                  : 0;
                const primaryImage = product.images?.[0];

                return (
                  <article
                    key={product.id}
                    className={cn(
                      "rounded-2xl border border-border bg-surface p-3 shadow-sm",
                      viewMode === "grid"
                        ? "flex w-full shrink-0 snap-start flex-col sm:w-auto sm:shrink"
                        : "flex w-full shrink-0 snap-start gap-3 sm:w-auto sm:shrink sm:gap-4"
                    )}
                  >
                    <div
                      className={cn(
                        "relative overflow-hidden rounded-xl bg-soft-pink/60",
                        viewMode === "grid"
                          ? "mb-3 aspect-square w-full"
                          : "h-16 w-16 shrink-0 sm:h-24 sm:w-24"
                      )}
                    >
                      {primaryImage?.url ? (
                        <img
                          src={primaryImage.url}
                          alt={primaryImage.alt || product.name}
                          className="h-full w-full object-contain p-2"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-muted">
                          No image
                        </div>
                      )}

                      {hasDiscount && (
                        <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-white">
                          -{discountPercent}%
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          removeWishlist.mutate({ productId: product.id })
                        }}
                        disabled={removeWishlist.isPending}
                        aria-label={`Remove ${product.name} from wishlist`}
                        className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-primary shadow-sm"
                      >
                        <Heart
                          className="h-3.5 w-3.5 fill-primary"
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <Link
                        href={`${ROUTES.products}/${product.slug}`}
                        className="line-clamp-1 text-sm font-semibold text-text hover:text-primary"
                      >
                        {product.name}
                      </Link>

                      <div className="mt-1 flex items-center gap-1 text-xs text-muted">
                        <Star
                          className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                          aria-hidden="true"
                        />
                        <span className="font-medium text-text">
                          {product.rating.toFixed(1)}
                        </span>
                        <span>({product.reviewCount})</span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-baseline gap-2">
                        <span className="text-sm font-bold text-primary">
                          {formatNairaFromKobo(displayPrice)}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs text-muted line-through">
                            {formatNairaFromKobo(product.priceKobo)}
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <Button
                          size="sm"
                          className="flex-1"
                          disabled={product.stock <= 0}
                          onClick={() => handleAddToCart(product)}
                        >
                          <ShoppingCart
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span className="whitespace-nowrap">
                            {product.stock <= 0
                              ? "Out of Stock"
                              : "Add to Cart"}
                          </span>
                        </Button>
                      </div>
                      {cartErrorProductId === product.id && (
                        <p className="mt-2 text-[11px] text-red-600" role="alert">
                          Could not add this product to your cart. Please try again.
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            
          </div>
        )}

        {/* Bottom Styled Banner */}
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#F3D6E2] bg-gradient-to-r from-[#FDF1F6] via-[#FCE9F1] to-[#FADCE9] px-6 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <img
              src="/images/banners/wishlist-bag.png"
              alt="Wishlist bag"
              className="h-12 w-12 shrink-0 object-contain sm:h-14 sm:w-14"
            />
            <div>
              <p className="text-sm font-semibold text-text sm:text-base">
                Your wishlist is looking good!
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Save more, shop later.
              </p>
            </div>
          </div>

          <Link
            href={ROUTES.products}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F6C7D9] px-5 py-2.5 text-xs font-semibold text-primary shadow-sm transition hover:brightness-95 sm:text-sm"
          >
            <span>Continue Shopping</span>
          </Link>
        </div>
      </section>
    </AppShell>
  );
}