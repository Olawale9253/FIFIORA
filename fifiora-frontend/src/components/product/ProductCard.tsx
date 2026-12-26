"use client";

import { recordCartActivity } from "@/lib/activity";
import Link from "next/link";
import Image from "next/image";
import { Heart, ShoppingCart, Star } from "lucide-react";
import type { Product } from "@/types";
import { toLocalCartItem } from "@/lib/cart-item";
import { formatNairaFromKobo } from "@/lib/format";
import { useAddCartItem } from "@/hooks/use-cart";
import {
  useAddToWishlist,
  useRemoveFromWishlist,
  useWishlist,
} from "@/hooks/use-wishlist";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/constants/routes";
import { Button } from "@/components/ui/Button";

export function ProductCard({
  product,
  showAddToCart = true,
}: {
  product: Product;
  showAddToCart?: boolean;
}) {
  const addCart = useAddCartItem();
  const { data: wishlist } = useWishlist();
  const addWish = useAddToWishlist();
  const removeWish = useRemoveFromWishlist();

  const isWished = wishlist?.some((p) => p.id === product.id) ?? false;
  const displayPrice = product.salePriceKobo ?? product.priceKobo;
  const hasDiscount =
    typeof product.salePriceKobo === "number" &&
    product.salePriceKobo < product.priceKobo;

  const discountPercent = hasDiscount
    ? Math.round(
        ((product.priceKobo - (product.salePriceKobo as number)) /
          product.priceKobo) *
          100
      )
    : 0;

  const primaryImage = product.images?.[0];
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= 5;

  const toggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isWished) removeWish.mutate({ productId: product.id });
    else addWish.mutate({ productId: product.id, product });
  };

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface p-3 shadow-sm">
      {/* Clickable image */}
      <div className="relative mb-3 aspect-square w-full overflow-hidden rounded-xl bg-soft-pink/60">
        <Link
          href={`${ROUTES.products}/${product.slug}`}
          className="block h-full w-full"
        >
          {primaryImage?.url ? (
            <Image
              src={primaryImage.url}
              alt={primaryImage.alt || product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
              className="object-cover object-center transition-transform duration-300 hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-muted">
              No image
            </div>
          )}

          {hasDiscount && !outOfStock && (
            <span className="absolute bottom-2 left-2 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-white">
              -{discountPercent}%
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={toggleWishlist}
          aria-label={isWished ? "Remove from wishlist" : "Add to wishlist"}
          disabled={addWish.isPending || removeWish.isPending}
          className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-primary shadow-sm"
        >
          <Heart
            className={cn("h-4 w-4", isWished && "fill-primary")}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col">
        <Link
          href={`${ROUTES.products}/${product.slug}`}
          className="line-clamp-2 text-sm font-semibold text-text hover:text-primary"
        >
          {product.name}
        </Link>

        {outOfStock && (
          <p className="mt-1 text-xs font-semibold text-red-600">
            Out of Stock
          </p>
        )}

        {!outOfStock && lowStock && (
          <p className="mt-1 text-xs font-semibold text-amber-600">
            Only {product.stock} left in stock
          </p>
        )}

        <div className="mt-1 flex items-center gap-1 text-xs text-muted">
          <Star
            className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
            aria-hidden="true"
          />
          <span>{product.rating.toFixed(1)}</span>
          <span>({product.reviewCount})</span>
        </div>

        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-sm font-bold text-primary">
            {formatNairaFromKobo(displayPrice)}
          </span>
          {hasDiscount && (
            <del className="text-xs text-muted">
              {formatNairaFromKobo(product.priceKobo)}
            </del>
          )}
        </div>

        {showAddToCart && (
          <div className="mt-auto pt-3">
            <Button
              size="sm"
              className="w-full"
              disabled={outOfStock}
              onClick={() => {
                if (outOfStock) return;
                recordCartActivity(product.id);
                addCart.mutate({
                  productId: product.id,
                  variantId: product.variants?.[0]?.id,
                  localItem: toLocalCartItem(product, 1),
                });
              }}
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              <span>{outOfStock ? "Out of Stock" : "Add to Cart"}</span>
            </Button>
            {addCart.isError && (
              <p className="mt-2 text-[11px] text-red-600" role="alert">
                Could not add this product to your cart. Please try again.
              </p>
            )}
          </div>
        )}
      </div>
    </article>
  );
}