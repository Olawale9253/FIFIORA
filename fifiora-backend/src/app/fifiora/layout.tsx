"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Layers, Tag, Package } from "lucide-react";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { label: "Dashboard", href: "/fifiora", icon: LayoutDashboard },
  { label: "Categories", href: "/fifiora/categories", icon: Layers },
  { label: "Collections", href: "/fifiora/collections", icon: Tag },
  { label: "Products", href: "/fifiora/products", icon: Package },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  if (pathname === "/fifiora/login") {
    return <>{children}</>;
  }

  return (
    <AdminGuard>
      <div className="min-h-screen bg-[#FCE4EF] text-text">
        <header className="sticky top-0 z-30 border-b border-[#F3D6E2] bg-[#FCE4EF]/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <Link href="/fifiora" className="flex items-center gap-2">
              <span className="font-heading text-xl font-bold text-primary">
                Fifiora
              </span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-primary">
                Admin
              </span>
            </Link>

            <nav className="flex items-center gap-1 overflow-x-auto text-xs font-medium sm:text-sm">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/fifiora"
                    ? pathname === "/fifiora"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition-colors",
                      active
                        ? "bg-primary text-white"
                        : "text-text hover:bg-white"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>
    </AdminGuard>
  );
}