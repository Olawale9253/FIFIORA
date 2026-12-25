"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Menu, Search, Check, ShoppingCart, X } from "lucide-react";
import {
  useNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
} from "@/hooks/use-notifications";
import { useCart } from "@/hooks/use-cart";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/constants/routes";

interface TopbarProps {
  onOpenMobileMenu: () => void;
  content?: ReactNode;
  searchValue?: string;
}

const subscribeToMount = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function HeaderSearch({ searchValue }: { searchValue: string }) {
  const router = useRouter();
  const [value, setValue] = useState(searchValue);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = value.trim();
    const searchParams = new URLSearchParams();
    if (query) searchParams.set("search", query);

    router.push(
      searchParams.size > 0
        ? `${ROUTES.products}?${searchParams.toString()}`
        : ROUTES.products
    );
  };

  const clearSearch = () => {
    setValue("");
    if (searchValue) router.replace(ROUTES.products);
  };

  return (
    <form
      onSubmit={handleSearchSubmit}
      role="search"
      className="relative min-w-0 flex-1"
    >
      <button
        type="submit"
        aria-label="Search products"
        className="absolute left-3.5 top-1/2 inline-flex -translate-y-1/2 items-center justify-center text-muted"
      >
        <Search className="h-4 w-4" aria-hidden="true" />
      </button>
      <input
        type="search"
        name="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search products..."
        aria-label="Search products"
        className="h-10 w-full appearance-none rounded-full border border-border bg-surface pl-10 pr-10 text-xs text-text placeholder:text-muted focus:border-primary focus:outline-none sm:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={clearSearch}
          aria-label="Clear search"
          className="absolute right-3 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-soft-pink text-muted transition-colors hover:bg-accent/50 hover:text-primary"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </form>
  );
}

export function Topbar({
  onOpenMobileMenu,
  content,
  searchValue = "",
}: TopbarProps) {
  const mounted = useSyncExternalStore(
    subscribeToMount,
    getClientSnapshot,
    getServerSnapshot
  );

  const { data: cart } = useCart();
  const cartCount = mounted
    ? cart?.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0
    : 0;

  const { data: notifications, isLoading } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const list = notifications ?? [];
  const unreadCount = list.filter((n) => !n.isRead).length;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 px-3 py-3 backdrop-blur sm:px-6">
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-soft-pink text-primary lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <HeaderSearch key={searchValue} searchValue={searchValue} />

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={ROUTES.cart}
            aria-label={`Shopping cart (${cartCount} items)`}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-soft-pink text-primary"
          >
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1">
                <Badge variant="primary" className="h-5 min-w-5 px-1.5">
                  {cartCount}
                </Badge>
              </span>
            )}
          </Link>

          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-soft-pink text-primary"
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1">
                  <Badge variant="primary" className="h-5 min-w-5 px-1.5">
                    {unreadCount}
                  </Badge>
                </span>
              )}
            </button>

            {open && (
              <div className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
                <div className="flex items-center justify-between border-b border-border bg-soft-pink/60 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span className="text-sm font-semibold text-text">
                      Notifications
                    </span>
                  </div>

                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => markAllRead.mutate()}
                      disabled={markAllRead.isPending}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                    >
                      <Check className="h-3 w-3" aria-hidden="true" />
                      <span>Mark all read</span>
                    </button>
                  )}
                </div>

                <div className="max-h-80 divide-y divide-border overflow-y-auto">
                  {isLoading && (
                    <p className="px-4 py-6 text-center text-xs text-muted">
                      Loading notifications...
                    </p>
                  )}

                  {!isLoading && list.length === 0 && (
                    <p className="px-4 py-6 text-center text-xs text-muted">
                      No notifications yet.
                    </p>
                  )}

                  {!isLoading &&
                    list.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          if (!n.isRead) markRead.mutate(n.id);
                        }}
                        className={cn(
                          "flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-soft-pink/40",
                          !n.isRead && "bg-soft-pink/25"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-text">
                            {n.title}
                          </p>
                          {!n.isRead && (
                            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
                          )}
                        </div>
                        <p className="text-[11px] text-muted">{n.message}</p>
                        <p className="text-[10px] text-muted">
                          {new Date(n.createdAt).toLocaleString("en-NG")}
                        </p>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {content && (
        <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {content}
        </div>
      )}
    </header>
  );
}