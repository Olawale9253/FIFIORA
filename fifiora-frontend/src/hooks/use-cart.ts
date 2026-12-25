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

export function useCart() {
  return useQuery({
    queryKey: ["cart"],
    queryFn: fetchCart,
    retry: false,
    staleTime: 1000 * 30,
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

      return {
        itemId: updatedItem?.id,
        optimisticIncrease:
          (updatedItem?.quantity ?? previousQuantity) - previousQuantity,
      };
    },
    onError: (_error, _variables, context) => {
      if (!context?.itemId || context.optimisticIncrease <= 0) return;

      const store = useCartStore.getState();
      const item = store.items.find((cartItem) => cartItem.id === context.itemId);
      if (item) {
        store.updateQuantity(item.id, item.quantity - context.optimisticIncrease);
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
    onSuccess: (cart) => {
      useCartStore.getState().setItemsFromServer(cart.items);
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => removeCartItem(itemId),
    onSuccess: (cart) => {
      useCartStore.getState().setItemsFromServer(cart.items);
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useApplyCartCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (couponCode: string) => applyCartCoupon(couponCode),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useClearCart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: clearCart,
    onSuccess: () => {
      useCartStore.getState().clearCart();
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}