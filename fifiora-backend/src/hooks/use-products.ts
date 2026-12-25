"use client";

import { useQuery } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import {
  fetchProducts,
  fetchRecommendedProducts,
  fetchRecentlyViewedProducts,
  type ProductQueryParams,
} from "@/services/catalog.service";
import {
  getViewedProducts,
  getViewedProductsSnapshot,
  subscribeToViewedProducts,
} from "@/lib/activity";

export function useProducts(params: ProductQueryParams = {}) {
  return useQuery({
    queryKey: ["products", params],
    queryFn: () => fetchProducts(params),
  });
}

export function useRecommendedProducts() {
  return useQuery({
    queryKey: ["products", "recommended"],
    queryFn: fetchRecommendedProducts,
  });
}

export function useRecentlyViewedProducts() {
  const snapshot = useSyncExternalStore(
    subscribeToViewedProducts,
    getViewedProductsSnapshot,
    () => "[]"
  );

  const slugs: string[] = (() => {
    try {
      const parsed = JSON.parse(snapshot);
      return Array.isArray(parsed) ? parsed.filter((s) => typeof s === "string") : [];
    } catch {
      return [];
    }
  })();

  return useQuery({
    queryKey: ["products", "recently-viewed", slugs],
    queryFn: () => fetchRecentlyViewedProducts(slugs),
    enabled: slugs.length > 0,
    staleTime: 0,
  });
}