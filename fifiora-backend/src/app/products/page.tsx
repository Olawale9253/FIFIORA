"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ProductCard } from "@/components/product/ProductCard";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import { useProducts } from "@/hooks/use-products";
import { useCategories } from "@/hooks/use-categories";
import { getCategoryIcon } from "@/lib/category-icons";
import { recordSearch } from "@/lib/activity";
import { cn } from "@/lib/utils";

function ProductsSearchRoute() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get("search")?.trim() ?? "";

  return (
    <ProductsPageContent
      key={initialSearch}
      initialSearch={initialSearch}
    />
  );
}

export default function AllProductsPage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <LoadingState label="Loading products..." />
        </AppShell>
      }
    >
      <ProductsSearchRoute />
    </Suspense>
  );
}

function ProductsPageContent({ initialSearch }: { initialSearch: string }) {
  const [categorySlug, setCategorySlug] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  useEffect(() => {
    const updatePageSize = () => {
      const isMobile = window.innerWidth < 768;
      setPageSize(isMobile ? 10 : 20);
      setPage(1);
    };

    updatePageSize();
    window.addEventListener("resize", updatePageSize);
    return () => window.removeEventListener("resize", updatePageSize);
  }, []);

  useEffect(() => {
    if (initialSearch) recordSearch(initialSearch);
  }, [initialSearch]);

  const search = initialSearch;
  const { data: categories } = useCategories();

  const { data, isLoading, isError, refetch, isFetching } = useProducts({
    search: search || undefined,
    categorySlug: categorySlug === "all" ? undefined : categorySlug,
    page,
    pageSize,
  });

  const totalPages = data?.totalPages ?? 1;
  const items = data?.items ?? [];

  const handleCategorySelect = (slug: string) => {
    setCategorySlug(slug);
    setPage(1);
  };

  const categoryFilters = (
    <>
      <button
        type="button"
        onClick={() => handleCategorySelect("all")}
        className={cn(
          "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors sm:px-4 sm:py-2 sm:text-sm",
          categorySlug === "all"
            ? "bg-primary text-white"
            : "bg-soft-pink text-text hover:bg-accent/50"
        )}
      >
        All
      </button>

      {categories?.map((cat) => {
        const iconSrc = getCategoryIcon(cat.slug, cat.name);
        const active = categorySlug === cat.slug;

        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => handleCategorySelect(cat.slug)}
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
            {cat.name}
          </button>
        );
      })}
    </>
  );

  return (
    <AppShell
      searchValue={initialSearch}
      topbarContent={
        <div className="flex items-center gap-2">{categoryFilters}</div>
      }
    >
      <section className="space-y-5 sm:space-y-6">
        <div className="-mx-4 border-b border-[#F3D6E2] bg-[#F9EEF2]/95 px-4 py-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="overflow-hidden rounded-3xl bg-[#F9DCE8]">
            <img
              src="/images/banners/all-products-header-rounded.png"
              alt="Shop all products from Fifiora."
              className="block h-auto w-full object-contain"
            />
          </div>
        </div>

        {/* Product States */}
        {isLoading && <LoadingState label="Loading products..." />}

        {isError && (
          <ErrorState
            message="Could not load products from the server."
            onRetry={() => refetch()}
          />
        )}

        {!isLoading && !isError && items.length === 0 && (
          <EmptyState
            title={search ? "Product not available" : "No products found"}
            description={
              search
                ? "Sorry for the inconvenience. We're working to make this product available."
                : "Try selecting a different category."
            }
          />
        )}

        {/* Product Grid */}
        {!isLoading && !isError && items.length > 0 && (
          <>
            <div
              className={cn(
                "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5",
                isFetching && "opacity-60"
              )}
            >
              {items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-col items-center justify-between gap-3 pt-4 sm:flex-row">
                <p className="text-xs text-muted">
                  Showing page {data?.page ?? page} of {totalPages}
                </p>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1 || isFetching}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Previous</span>
                  </Button>

                  <span className="px-2 text-xs font-medium text-text">
                    {data?.page ?? page}
                  </span>

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages || isFetching}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </AppShell>
  );
}