const CATEGORY_ICON_MAP: Record<string, string> = {
  footwear: "/images/icons/footwear.svg",
  mensfashion: "/images/icons/mens-fashion.svg",
  womensfashion: "/images/icons/womens-fashion.svg",
  watches: "/images/icons/watches.svg",
  bags: "/images/icons/bags.svg",
  accessories: "/images/icons/accessories.svg",
  electronics: "/images/icons/electronics.svg",
};

export function getCategoryIcon(slug: string, label = "") {
  const normalized = `${slug} ${label}`.toLowerCase().replace(/[^a-z0-9]/g, "");

  if (normalized.includes("women")) return CATEGORY_ICON_MAP.womensfashion;
  if (normalized.includes("men")) return CATEGORY_ICON_MAP.mensfashion;
  if (normalized.includes("electronic") || normalized.includes("device")) {
    return CATEGORY_ICON_MAP.electronics;
  }
  if (normalized.includes("bag") || normalized.includes("handbag")) {
    return CATEGORY_ICON_MAP.bags;
  }

  return CATEGORY_ICON_MAP[slug.toLowerCase().replace(/[^a-z0-9]/g, "")];
}
