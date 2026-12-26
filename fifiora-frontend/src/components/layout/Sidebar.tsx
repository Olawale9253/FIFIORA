"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { X } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SIDEBAR_NAV } from "@/constants/navigation";
import { fetchCurrentUser, logout } from "@/services/auth.service";
import { useCart } from "@/hooks/use-cart";
import { useWishlist } from "@/hooks/use-wishlist";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { ROUTES } from "@/constants/routes";

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const subscribeToMount = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();

  const mounted = useSyncExternalStore(
    subscribeToMount,
    getClientSnapshot,
    getServerSnapshot
  );
  const [logoutError, setLogoutError] = useState(false);

  const { data: cart } = useCart();
  const { data: wishlist } = useWishlist();

  const cartCount = mounted
    ? cart?.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0
    : 0;

  const wishlistCount = mounted ? wishlist?.length ?? 0 : 0;

  const {
    data: currentUser,
    isError: authError,
    isLoading: authLoading,
  } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchCurrentUser,
    retry: false,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  });

  const isLoggedIn =
    mounted && !authLoading && !authError && Boolean(currentUser);

  const badgeFor = (key?: "wishlist" | "cart") => {
    if (key === "cart") return cartCount;
    if (key === "wishlist") return wishlistCount;
    return 0;
  };

  const handleLogout = async () => {
    setLogoutError(false);
    try {
      await logout();
      queryClient.setQueryData(["auth", "me"], null);
      queryClient.removeQueries({ queryKey: ["auth", "me"] });
      queryClient.clear();
      onCloseMobile();
      router.replace(ROUTES.home);
    } catch {
      setLogoutError(true);
    }
  };

  const navContent = (
    <div className="flex h-full flex-col bg-primary text-white">
      <div className="flex items-start justify-between px-5 pt-6 pb-6">
        <Link href="/" onClick={onCloseMobile} className="block w-full">
          <img
            src="/images/brand/logo.svg"
            alt="Fifiora — Shop Smart. Live Stylish."
            className="h-28 w-auto max-w-[200px] object-contain object-left"
          />
        </Link>

        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-full p-1.5 text-white/80 hover:bg-white/10 lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav className="mt-2 flex-1 space-y-1 overflow-y-auto px-3">
        {SIDEBAR_NAV.filter(
          (item) =>
            isLoggedIn ||
            (item.href !== ROUTES.account && item.href !== ROUTES.wishlist)
        ).map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const count = badgeFor(item.badgeKey);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              className={cn(
                "flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition-colors",
                active
                  ? "bg-primary-light text-white shadow-sm"
                  : "text-white/85 hover:bg-white/10 hover:text-white"
              )}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </span>
              {count > 0 && (
                <Badge variant="accent" className="h-5 min-w-5 px-1.5">
                  {count}
                </Badge>
              )}
            </Link>
          );
        })}
      </nav>

      {isLoggedIn && (
        <div className="border-t border-white/10 px-5 py-4">
          {logoutError && (
            <p className="mb-2 text-xs text-white" role="alert">
              Could not log out. Please try again.
            </p>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full cursor-pointer rounded-lg px-2 py-2 text-left text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/30"
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        {navContent}
      </aside>

      <div
        aria-hidden={!mobileOpen}
        className={cn(
          "fixed inset-0 z-50 lg:hidden",
          mobileOpen ? "pointer-events-auto" : "pointer-events-none"
        )}
      >
        <div
          onClick={onCloseMobile}
          className={cn(
            "absolute inset-0 bg-black/50 transition-opacity duration-300 ease-in-out motion-reduce:transition-none",
            mobileOpen ? "opacity-100" : "opacity-0"
          )}
        />
        <div
          className={cn(
            "absolute inset-y-0 left-0 w-72 max-w-[85vw] transition-transform duration-300 ease-in-out motion-reduce:transition-none",
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          {navContent}
        </div>
      </div>
    </>
  );
}