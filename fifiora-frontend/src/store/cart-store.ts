"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface LocalCartItem {
  id: string;
  productId: string;
  productSlug: string;
  variantId?: string;
  name: string;
  variantLabel?: string;
  image: { url: string; alt: string };
  unitPriceKobo: number;
  quantity: number;
  maxStock: number;
}

interface CartStoreState {
  items: LocalCartItem[];
  addItem: (item: Omit<LocalCartItem, "id">) => void;
  updateQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  setItemsFromServer: (items: LocalCartItem[]) => void;
  subtotalKobo: () => number;
  itemCount: () => number;
}

export const useCartStore = create<CartStoreState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (incoming) => {
        const existing = get().items.find(
          (i) =>
            i.productId === incoming.productId &&
            i.variantId === incoming.variantId
        );

        if (existing) {
          set({
            items: get().items.map((i) =>
              i.id === existing.id
                ? {
                    ...i,
                    quantity: Math.min(
                      i.quantity + incoming.quantity,
                      i.maxStock
                    ),
                  }
                : i
            ),
          });
          return;
        }

        const id = `${incoming.productId}-${incoming.variantId ?? "base"}`;
        set({ items: [...get().items, { ...incoming, id }] });
      },

      updateQuantity: (id, quantity) => {
        if (quantity <= 0) {
          set({ items: get().items.filter((i) => i.id !== id) });
          return;
        }
        set({
          items: get().items.map((i) =>
            i.id === id
              ? { ...i, quantity: Math.min(quantity, i.maxStock) }
              : i
          ),
        });
      },

      removeItem: (id) => {
        set({ items: get().items.filter((i) => i.id !== id) });
      },

      clearCart: () => set({ items: [] }),

      setItemsFromServer: (items) => set({ items }),

      subtotalKobo: () =>
        get().items.reduce(
          (sum, i) => sum + i.unitPriceKobo * i.quantity,
          0
        ),

      itemCount: () =>
        get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    {
      name: "fifiora-cart",
      storage: createJSONStorage(() => localStorage),
      version: 1,
    }
  )
);