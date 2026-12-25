"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { HeroBanner } from "@/components/home/HeroBanner";
import { ProductCard } from "@/components/product/ProductCard";
import { useRecommendedProducts } from "@/hooks/use-products";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/States";
import { ROUTES } from "@/constants/routes";

export default function HomePage() {
  const {
    data: recommended,
    isLoading,
    isError,
    refetch,
  } = useRecommendedProducts();

  return (
    <AppShell>
      <HeroBanner />

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="font-heading text-xl font-bold text-text">
              Recommended For You
            </h2>
          </div>
          <Link
            href={ROUTES.products}
            className="text-sm font-medium text-primary hover:underline"
          >
            See More
          </Link>
        </div>

        {isLoading && <LoadingState label="Loading recommendations..." />}

        {isError && (
          <ErrorState
            message="Could not load recommended products from the server."
            onRetry={() => refetch()}
          />
        )}

        {!isLoading && !isError && (!recommended || recommended.length === 0) && (
          <EmptyState
            title="No products yet"
            description="Products from your backend will appear here."
          />
        )}

        {!isLoading && !isError && recommended && recommended.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {recommended.slice(0, 10).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}