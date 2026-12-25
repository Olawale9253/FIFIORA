import { apiClient } from "@/lib/api-client";

export interface DashboardStats {
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  totalRevenueKobo: number;
  monthOrders: number;
  monthRevenueKobo: number;
  ordersGrowth: number;
  customersGrowth: number;
  productsGrowth: number;
  statusBreakdown: { label: string; count: number; percentage: number }[];
}

export interface SalesPoint {
  date: string;
  totalKobo: number;
}

export interface RecentOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  amountKobo: number;
  status: string;
  date: string;
}

export function fetchDashboardStats(): Promise<DashboardStats> {
  return apiClient<DashboardStats>("/admin/dashboard/stats");
}

export function fetchSales(range: "7d" | "30d" | "90d" | "1y"): Promise<SalesPoint[]> {
  return apiClient<SalesPoint[]>(`/admin/dashboard/sales?range=${range}`);
}

export function fetchRecentOrders(): Promise<RecentOrder[]> {
  return apiClient<RecentOrder[]>("/admin/dashboard/recent-orders");
}