import {
  Home,
  LayoutGrid,
  Heart,
  ShoppingCart,
  Package,
  User,
  Headphones,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ROUTES } from "./routes";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badgeKey?: "wishlist" | "cart";
}

export const SIDEBAR_NAV: NavItem[] = [
  { label: "Discover", href: ROUTES.home, icon: Home },
  { label: "All Products", href: ROUTES.products, icon: LayoutGrid },
  { label: "My Wishlist", href: ROUTES.wishlist, icon: Heart },
  { label: "My Cart", href: ROUTES.cart, icon: ShoppingCart },
  { label: "My Orders", href: ROUTES.orders, icon: Package },
  { label: "My Account", href: ROUTES.account, icon: User },
  { label: "Support", href: ROUTES.support, icon: Headphones },
];