"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  addToWishlist,
  fetchWishlist,
  removeFromWishlist,
} from "@/services/wishlist.service";
import { ApiError } from "@/lib/api-client";
import { fetchCurrentUser } from "@/services/auth.service";
import type { Product } from "@/types";

interface WishlistMutationVariables {
  productId: string;
  product?: Product;
}

function getRedirectPath() {
  if (typeof window === "undefined") return "/";
  return `${window.location.pathname}${window.location.search}`;
}

export function useWishlist() {
  const auth = useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchCurrentUser,
    retry: false,
    staleTime: 1000 * 60,
  });

  const wishlist = useQuery({
    queryKey: ["wishlist"],
    queryFn: fetchWishlist,
    enabled: Boolean(auth.data),
    retry: false,
    staleTime: 1000 * 60,
    refetchOnWindowFocus: false,
  });

  if (!auth.data) {
    return {
      ...wishlist,
      data: [] as Product[],
      isLoading: auth.isLoading,
      isFetching: auth.isLoading,
      isError: false,
    };
  }

  return wishlist;
}

export function useAddToWishlist() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: ({ productId }: WishlistMutationVariables) =>
      addToWishlist(productId),
    onMutate: async ({ productId, product }) => {
      await queryClient.cancelQueries({ queryKey: ["wishlist"] });
      const previous = queryClient.getQueryData<Product[]>(["wishlist"]);
      if (product) {
        const next = previous ?? [];
        if (!next.some((item) => item.id === productId)) {
          queryClient.setQueryData<Product[]>(["wishlist"], [
            product,
            ...next,
          ]);
        }
      }
      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["wishlist"], context.previous);
      } else if (error instanceof ApiError && error.status === 401) {
        queryClient.setQueryData(["wishlist"], []);
      }
      if (error instanceof ApiError && error.status === 401) {
        router.push(`/login?redirect=${encodeURIComponent(getRedirectPath())}`);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
    },
  });
}

export function useRemoveFromWishlist() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: ({ productId }: WishlistMutationVariables) =>
      removeFromWishlist(productId),
    onMutate: async ({ productId }) => {
      await queryClient.cancelQueries({ queryKey: ["wishlist"] });
      const previous = queryClient.getQueryData<Product[]>(["wishlist"]);
      if (previous) {
        queryClient.setQueryData<Product[]>(["wishlist"],
          previous.filter((item) => item.id !== productId)
        );
      }
      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["wishlist"], context.previous);
      }
      if (error instanceof ApiError && error.status === 401) {
        router.push(`/login?redirect=${encodeURIComponent(getRedirectPath())}`);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
    },
  });
}