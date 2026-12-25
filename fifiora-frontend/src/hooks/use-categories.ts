"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchCategories, fetchCollections } from "@/services/catalog.service";

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories,
  });
}

export function useCollections() {
  return useQuery({
    queryKey: ["collections"],
    queryFn: fetchCollections,
  });
}