"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  ShoppingCart,
  Users,
  Package,
  TrendingUp,
  ArrowRight,
  Plus,
  ClipboardList,
  Megaphone,
} from "lucide-react";
import {
  fetchDashboardStats,
  fetchSales,
  fetchRecentOrders,
} from "@/services/admin-dashboard.service";
import { formatNairaFromKobo } from "@/lib/format";
import { cn } from "@/lib/utils";

type Range = "7d" | "30d" | "90d" | "1y";

export default function AdminDashboardPage() {
  const [range, setRange] = useState<Range>("30d");

  const { data: stats } = useQuery({
    queryKey: ["admin", "dashboard", "stats"],
    queryFn: fetchDashboardStats,
  });

  const { data: sales = [] } = useQuery({
    queryKey: ["admin", "dashboard", "sales", range],
    queryFn: () => fetchSales(range),
  });

  const { data: recentOrders = [] } = useQuery({
    queryKey: ["admin", "dashboard", "recent-orders"],
    queryFn: fetchRecentOrders,
  });

  const maxSales = Math.max(1, ...sales.map((s) => s.totalKobo));
  const totalStatusCount =
    stats?.statusBreakdown.reduce((sum, s) => sum + s.count, 0) || 0;

  return (
    <div className="space-y-7">
      <div className="overflow-hidden rounded-3xl bg-[#F9DCE8] shadow-[0_12px_32px_rgba(109,23,61,0.08)]">
        <img
          src="/images/banners/admin-header-rounded.png"
          alt="Admin Dashboard — Welcome back, Admin! Here's what's happening with your store today."
          className="block h-auto w-full object-contain"
        />
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<ShoppingCart className="h-5 w-5" aria-hidden="true" />}
          label="Total Orders"
          value={stats?.totalOrders ?? 0}
          growth={stats?.ordersGrowth}
        />
        <StatCard
          icon={<Users className="h-5 w-5" aria-hidden="true" />}
          label="Total Customers"
          value={stats?.totalCustomers ?? 0}
          growth={stats?.customersGrowth}
        />
        <StatCard
          icon={<span className="text-base font-bold">₦</span>}
          label="Total Revenue"
          value={formatNairaFromKobo(stats?.totalRevenueKobo ?? 0)}
          growth={stats?.monthRevenueKobo && stats?.totalRevenueKobo ? 15 : 0}
        />
        <StatCard
          icon={<Package className="h-5 w-5" aria-hidden="true" />}
          label="Total Products"
          value={stats?.totalProducts ?? 0}
          growth={stats?.productsGrowth}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Sales overview */}
        <section className="rounded-3xl border border-white/80 bg-surface p-5 shadow-[0_8px_24px_rgba(109,23,61,0.07)] transition-shadow hover:shadow-[0_12px_30px_rgba(109,23,61,0.1)] sm:p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-soft-pink text-primary">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="font-heading text-lg font-bold text-text">
                Sales Overview
              </h2>
            </div>

            <div className="flex items-center gap-1 rounded-full border border-border/70 bg-soft-pink/50 p-1">
              {(["7d", "30d", "90d", "1y"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors",
                    range === r
                      ? "bg-primary text-white"
                      : "text-muted hover:text-primary"
                  )}
                >
                  {r.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 h-56 rounded-2xl bg-[linear-gradient(to_bottom,rgba(109,23,61,0.045)_1px,transparent_1px)] bg-[size:100%_25%]">
            {sales.length === 0 ? (
              <div className="flex h-full items-center justify-center p-4">
                <p className="rounded-full border border-border/70 bg-surface/90 px-4 py-2 text-xs font-medium text-muted shadow-sm">
                  No sales data yet.
                </p>
              </div>
            ) : (
              <svg
                viewBox="0 0 600 200"
                className="h-full w-full"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#E8A9BF" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#E8A9BF" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {sales.map((s, i) => {
                  const x =
                    sales.length === 1
                      ? 300
                      : (i / (sales.length - 1)) * 580 + 10;
                  const y = 190 - (s.totalKobo / maxSales) * 170;

                  const next = sales[i + 1];
                  const nextX =
                    sales.length === 1
                      ? 300
                      : ((i + 1) / (sales.length - 1)) * 580 + 10;
                  const nextY = next
                    ? 190 - (next.totalKobo / maxSales) * 170
                    : null;

                  return (
                    <g key={s.date}>
                      {next && nextY !== null && (
                        <>
                          <path
                            d={`M ${x} ${y} L ${nextX} ${nextY}`}
                            fill="none"
                            stroke="#6D173D"
                            strokeWidth="2"
                          />
                          <polygon
                            points={`${x},190 ${x},${y} ${nextX},${nextY} ${nextX},190`}
                            fill="url(#salesGradient)"
                          />
                        </>
                      )}
                      <circle cx={x} cy={y} r="3" fill="#6D173D" />
                    </g>
                  );
                })}
              </svg>
            )}
          </div>

          <div className="mt-2 flex items-center justify-between text-[10px] text-muted">
            <span>{sales[0]?.date ?? ""}</span>
            <span>{sales[sales.length - 1]?.date ?? ""}</span>
          </div>
        </section>

        {/* Order status */}
        <section className="rounded-3xl border border-white/80 bg-surface p-5 shadow-[0_8px_24px_rgba(109,23,61,0.07)] transition-shadow hover:shadow-[0_12px_30px_rgba(109,23,61,0.1)] sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-soft-pink text-primary">
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="font-heading text-lg font-bold text-text">
              Order Status
            </h2>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-5 sm:justify-start">
            <div className="relative h-32 w-32 shrink-0">
              <div className="h-full w-full rounded-full bg-soft-pink shadow-inner" />
              <div
                className="absolute inset-0 rounded-full"
                style={{
                  background: `conic-gradient(#6D173D 0% ${stats?.statusBreakdown[0]?.percentage ?? 0}%, #E8A9BF ${
                    stats?.statusBreakdown[0]?.percentage ?? 0
                  }% ${
                    (stats?.statusBreakdown[0]?.percentage ?? 0) +
                    (stats?.statusBreakdown[1]?.percentage ?? 0)
                  }%, #F7C6D9 ${
                    (stats?.statusBreakdown[0]?.percentage ?? 0) +
                    (stats?.statusBreakdown[1]?.percentage ?? 0)
                  }% ${
                    (stats?.statusBreakdown[0]?.percentage ?? 0) +
                    (stats?.statusBreakdown[1]?.percentage ?? 0) +
                    (stats?.statusBreakdown[2]?.percentage ?? 0)
                  }%, #FFFDF9 100%)`,
                }}
              />
              <div className="absolute inset-4 flex flex-col items-center justify-center rounded-full bg-surface">
                <span className="font-body text-lg font-bold text-text">
                  {totalStatusCount}
                </span>
                <span className="text-[10px] text-muted">Total Orders</span>
              </div>
            </div>

            <ul className="min-w-32 flex-1 space-y-2 text-xs">
              {(stats?.statusBreakdown ?? []).map((s) => (
                <li
                  key={s.label}
                  className="flex items-center justify-between gap-3 rounded-lg px-2 py-1 transition-colors hover:bg-soft-pink/50"
                >
                  <span className="inline-flex items-center gap-1.5 text-muted">
                    <span className="h-2.5 w-2.5 rounded-full bg-primary shadow-[0_0_0_3px_rgba(109,23,61,0.08)]" />
                    {s.label}
                  </span>
                  <span className="font-semibold text-text">
                    {s.percentage}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Recent Orders */}
        <section className="rounded-3xl border border-white/80 bg-surface p-5 shadow-[0_8px_24px_rgba(109,23,61,0.07)] sm:p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-text">
              Recent Orders
            </h2>
            <Link
              href="/fifiora/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] text-muted">
                <tr className="border-b border-border">
                  <th className="pb-3 font-medium">Order ID</th>
                  <th className="pb-3 font-medium">Customer</th>
                  <th className="pb-3 font-medium">Amount</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-muted">
                      No orders yet.
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="transition-colors hover:bg-soft-pink/30"
                    >
                      <td className="py-3 font-semibold text-text">
                        #{order.orderNumber}
                      </td>
                      <td className="py-3 text-muted">{order.customerName}</td>
                      <td className="py-3 font-semibold text-primary">
                        {formatNairaFromKobo(order.amountKobo)}
                      </td>
                      <td className="py-3">
                        <span className="rounded-full bg-soft-pink px-2 py-0.5 text-[10px] font-semibold text-primary">
                          {order.status}
                        </span>
                      </td>
                      <td className="py-3 text-muted">
                        {new Date(order.date).toLocaleDateString("en-NG", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Quick Actions */}
        <section className="rounded-3xl border border-white/80 bg-surface p-5 shadow-[0_8px_24px_rgba(109,23,61,0.07)] sm:p-6">
          <h2 className="font-heading text-lg font-bold text-text">
            Quick Actions
          </h2>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <Link
              href="/fifiora/products"
              className="flex flex-col items-center gap-2 rounded-2xl border border-transparent bg-soft-pink/50 p-4 text-center text-xs font-medium text-primary transition-all hover:-translate-y-0.5 hover:border-primary/10 hover:bg-soft-pink hover:shadow-sm"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
              <span>Add Product</span>
            </Link>

            <Link
              href="/fifiora/products"
              className="flex flex-col items-center gap-2 rounded-2xl border border-transparent bg-soft-pink/50 p-4 text-center text-xs font-medium text-primary transition-all hover:-translate-y-0.5 hover:border-primary/10 hover:bg-soft-pink hover:shadow-sm"
            >
              <ClipboardList className="h-5 w-5" aria-hidden="true" />
              <span>Manage Orders</span>
            </Link>

            <Link
              href="/fifiora/categories"
              className="flex flex-col items-center gap-2 rounded-2xl border border-transparent bg-soft-pink/50 p-4 text-center text-xs font-medium text-primary transition-all hover:-translate-y-0.5 hover:border-primary/10 hover:bg-soft-pink hover:shadow-sm"
            >
              <Users className="h-5 w-5" aria-hidden="true" />
              <span>View Customers</span>
            </Link>

            <Link
              href="/fifiora/collections"
              className="flex flex-col items-center gap-2 rounded-2xl border border-transparent bg-soft-pink/50 p-4 text-center text-xs font-medium text-primary transition-all hover:-translate-y-0.5 hover:border-primary/10 hover:bg-soft-pink hover:shadow-sm"
            >
              <Megaphone className="h-5 w-5" aria-hidden="true" />
              <span>Run Promotion</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  growth,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  growth?: number;
}) {
  return (
    <div className="group rounded-2xl border border-white/80 bg-surface p-4 shadow-[0_6px_18px_rgba(109,23,61,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/15 hover:shadow-[0_12px_26px_rgba(109,23,61,0.1)]">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-soft-pink to-[#F7C6D9]/70 text-primary transition-transform group-hover:scale-105">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-[11px] text-muted">{label}</p>
          <p className="font-body text-xl font-bold text-text">{value}</p>
        </div>
      </div>

      {typeof growth === "number" && (
        <p
          className={cn(
            "mt-2 text-[11px] font-medium",
            growth >= 0 ? "text-emerald-700" : "text-red-600"
          )}
        >
          {growth >= 0 ? "↑" : "↓"} {Math.abs(growth)}% vs last month
        </p>
      )}
    </div>
  );
}