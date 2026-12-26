"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addCartItem,
  applyCartCoupon,
  clearCart,
  fetchCart,
  removeCartItem,
  updateCartItem,
} from "@/services/cart-supabase.service";
import { useCartStore, type LocalCartItem } from "@/store/cart-store";
import type { Cart } from "@/types";
import { SITE_CONFIG } from "@/config/site";

interface AddCartItemVariables {
  productId: string;
  variantId?: string;
  localItem: Omit<LocalCartItem, "id">;
}

let addCartQueue: Promise<void> = Promise.resolve();

function queueCartAdd(payload: {
  productId: string;
  variantId?: string;
  quantity: number;
}) {
  const request = addCartQueue.then(() => addCartItem(payload));
  addCartQueue = request.then(
    () => undefined,
    () => undefined
  );
  return request;
}

function computeSubtotal(items: Cart["items"]): number {
  return items.reduce(
    (sum, item) => sum + item.unitPriceKobo * item.quantity,
    0
  );
}

export function useCart() {
  return useQuery({
    queryKey: ["cart"],
    queryFn: fetchCart,
    retry: false,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  });
}

export function useAddCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ productId, variantId, localItem }: AddCartItemVariables) =>
      queueCartAdd({
        productId,
        variantId,
        quantity: localItem.quantity,
      }),
    onMutate: ({ localItem }) => {
      const previousCart = queryClient.getQueryData<Cart>(["cart"]);

      const store = useCartStore.getState();
      const existing = store.items.find(
        (item) =>
          item.productId === localItem.productId &&
          item.variantId === localItem.variantId
      );
      const previousQuantity = existing?.quantity ?? 0;

      store.addItem(localItem);

      const updatedItem = useCartStore
        .getState()
        .items.find(
          (item) =>
            item.productId === localItem.productId &&
            item.variantId === localItem.variantId
        );

      if (previousCart) {
        const existingIndex = previousCart.items.findIndex(
          (item) =>
            item.productId === localItem.productId &&
            item.variantId === localItem.variantId
        );

        const nextItems =
          existingIndex >= 0
            ? previousCart.items.map((item, index) =>
                index === existingIndex
                  ? {
                      ...item,
                      quantity: Math.min(
                        item.quantity + localItem.quantity,
                        item.maxStock
                      ),
                    }
                  : item
              )
            : [
                ...previousCart.items,
                {
                  ...localItem,
                  id: `${localItem.productId}-${localItem.variantId ?? "base"}`,
                },
              ];

        queryClient.setQueryData<Cart>(["cart"], {
          ...previousCart,
          items: nextItems,
          subtotalKobo: computeSubtotal(nextItems),
        });
      } else {
        const fallbackItem = {
          ...localItem,
          id: `${localItem.productId}-${localItem.variantId ?? "base"}`,
        };
        queryClient.setQueryData<Cart>(["cart"], {
          id: "guest-cart",
          items: [fallbackItem],
          subtotalKobo: computeSubtotal([fallbackItem]),
          discountKobo: 0,
          deliveryFeeKobo: SITE_CONFIG.standardDeliveryFeeKobo,
          totalKobo:
            computeSubtotal([fallbackItem]) +
            SITE_CONFIG.standardDeliveryFeeKobo,
        });
      }

      return {
        itemId: updatedItem?.id,
        optimisticIncrease:
          (updatedItem?.quantity ?? previousQuantity) - previousQuantity,
        previousCart,
      };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousCart) {
        queryClient.setQueryData(["cart"], context.previousCart);
        useCartStore
          .getState()
          .setItemsFromServer(context.previousCart.items);
        return;
      }

      if (!context?.itemId || context.optimisticIncrease <= 0) return;

      const store = useCartStore.getState();
      const item = store.items.find(
        (cartItem) => cartItem.id === context.itemId
      );
      if (item) {
        store.updateQuantity(
          item.id,
          item.quantity - context.optimisticIncrease
        );
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useUpdateCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: string; quantity: number }) =>
      updateCartItem(itemId, quantity),
    onMutate: async ({ itemId, quantity }) => {
      await queryClient.cancelQueries({ queryKey: ["cart"] });
      const previous = queryClient.getQueryData<Cart>(["cart"]);

      if (previous) {
        const items = previous.items.map((item) =>
          item.id === itemId ? { ...item, quantity } : item
        );
        queryClient.setQueryData<Cart>(["cart"], {
          ...previous,
          items,
          subtotalKobo: computeSubtotal(items),
        });
        useCartStore.getState().updateQuantity(itemId, quantity);
      }

      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (!context?.previous) return;
      queryClient.setQueryData(["cart"], context.previous);
      useCartStore
        .getState()
        .setItemsFromServer(context.previous.items);
    },
    onSuccess: (cart) => {
      queryClient.setQueryData(["cart"], cart);
      useCartStore.getState().setItemsFromServer(cart.items);
    },
  });
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (itemId: string) => removeCartItem(itemId),
    onMutate: async (itemId) => {
      await queryClient.cancelQueries({ queryKey: ["cart"] });
      const previous = queryClient.getQueryData<Cart>(["cart"]);

      if (previous) {
        const items = previous.items.filter((item) => item.id !== itemId);
        queryClient.setQueryData<Cart>(["cart"], {
          ...previous,
          items,
          subtotalKobo: computeSubtotal(items),
        });
        useCartStore.getState().removeItem(itemId);
      }

      return { previous };
    },
    onError: (_error, _itemId, context) => {
      if (!context?.previous) return;
      queryClient.setQueryData(["cart"], context.previous);
      useCartStore
        .getState()
        .setItemsFromServer(context.previous.items);
    },
    onSuccess: (cart) => {
      queryClient.setQueryData(["cart"], cart);
      useCartStore.getState().setItemsFromServer(cart.items);
    },
  });
}

export function useApplyCartCoupon() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (couponCode: string) => applyCartCoupon(couponCode),
    onSuccess: (cart) => {
      queryClient.setQueryData(["cart"], cart);
      useCartStore.getState().setItemsFromServer(cart.items);
    },
  });
}

export function useClearCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: clearCart,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["cart"] });
      const previous = queryClient.getQueryData<Cart>(["cart"]);

      if (previous) {
        queryClient.setQueryData<Cart>(["cart"], {
          ...previous,
          items: [],
          subtotalKobo: 0,
          discountKobo: 0,
        });
        useCartStore.getState().clearCart();
      }

      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (!context?.previous) return;
      queryClient.setQueryData(["cart"], context.previous);
      useCartStore
        .getState()
        .setItemsFromServer(context.previous.items);
    },
    onSuccess: () => {
      const previous = queryClient.getQueryData<Cart>(["cart"]);
      if (previous) {
        queryClient.setQueryData<Cart>(["cart"], {
          ...previous,
          items: [],
          subtotalKobo: 0,
          discountKobo: 0,
        });
      }
      useCartStore.getState().clearCart();
    },
  });
}