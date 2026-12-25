const SEARCH_KEY = "fifiora_search_history";
const VIEWED_KEY = "fifiora_viewed_products";
const CART_KEY = "fifiora_cart_activity";
const VIEWED_EVENT = "fifiora:viewed-products";

function readList(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x) => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

function writeList(key: string, list: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(list.slice(0, 50)));
  } catch {
    // ignore quota errors
  }
}

export function recordSearch(term: string) {
  const trimmed = term.trim().toLowerCase();
  if (!trimmed) return;
  const current = readList(SEARCH_KEY).filter((t) => t !== trimmed);
  writeList(SEARCH_KEY, [trimmed, ...current]);
}

export function getSearchHistory(): string[] {
  return readList(SEARCH_KEY);
}

export function recordViewedProduct(slug: string) {
  if (!slug) return;
  const current = readList(VIEWED_KEY).filter((s) => s !== slug);
  writeList(VIEWED_KEY, [slug, ...current]);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(VIEWED_EVENT));
  }
}

export function getViewedProducts(): string[] {
  return readList(VIEWED_KEY);
}

export function getViewedProductsSnapshot(): string {
  return JSON.stringify(getViewedProducts());
}

export function subscribeToViewedProducts(onChange: () => void) {
  if (typeof window === "undefined") return () => {};

  window.addEventListener(VIEWED_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(VIEWED_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function recordCartActivity(productId: string) {
  if (!productId) return;
  const current = readList(CART_KEY).filter((s) => s !== productId);
  writeList(CART_KEY, [productId, ...current]);
}

export function getCartActivity(): string[] {
  return readList(CART_KEY);
}

export function getActivitySnapshot() {
  return {
    searches: getSearchHistory(),
    viewedSlugs: getViewedProducts(),
    cartProductIds: getCartActivity(),
  };
}