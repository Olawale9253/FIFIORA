import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase.js";
import { requireOwner } from "../middleware/auth.js";

const router = Router();

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function daysAgo(days: number): Date {
  const d = startOfToday();
  d.setDate(d.getDate() - days);
  return d;
}

router.use(requireOwner);

router.get("/stats", async (_req, res, next) => {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      ordersCountRes,
      customersCountRes,
      productsCountRes,
      revenueRes,
      monthOrdersRes,
      monthRevenueRes,
      statusesRes,
      customersTotalRes,
      customersLastMonthRes,
      productsLastMonthRes,
      ordersLastMonthRes,
    ] = await Promise.all([
      supabaseAdmin
        .from("orders")
        .select("id", { count: "exact", head: true }),
      supabaseAdmin
        .from("users")
        .select("id", { count: "exact", head: true })
        .eq("role", "CUSTOMER"),
      supabaseAdmin
        .from("products")
        .select("id", { count: "exact", head: true }),
      supabaseAdmin
        .from("orders")
        .select("total_kobo")
        .eq("payment_status", "SUCCEEDED"),
      supabaseAdmin
        .from("orders")
        .select("id", { count: "exact", head: true })
        .gte("created_at", monthStart.toISOString()),
      supabaseAdmin
        .from("orders")
        .select("total_kobo")
        .eq("payment_status", "SUCCEEDED")
        .gte("created_at", monthStart.toISOString()),
      supabaseAdmin.from("orders").select("status"),
      supabaseAdmin
        .from("users")
        .select("id", { count: "exact", head: true })
        .eq("role", "CUSTOMER")
        .lt("created_at", monthStart.toISOString()),
      supabaseAdmin
        .from("users")
        .select("id", { count: "exact", head: true })
        .eq("role", "CUSTOMER")
        .gte("created_at", daysAgo(60).toISOString())
        .lt("created_at", daysAgo(30).toISOString()),
      supabaseAdmin
        .from("products")
        .select("id", { count: "exact", head: true })
        .gte("created_at", daysAgo(30).toISOString())
        .lt("created_at", now.toISOString()),
      supabaseAdmin
        .from("orders")
        .select("id", { count: "exact", head: true })
        .gte("created_at", daysAgo(30).toISOString())
        .lt("created_at", now.toISOString()),
    ]);

    const totalOrders = ordersCountRes.count ?? 0;
    const totalCustomers = customersCountRes.count ?? 0;
    const totalProducts = productsCountRes.count ?? 0;

    const totalRevenueKobo = (revenueRes.data ?? []).reduce(
      (sum, o: { total_kobo: number }) => sum + Number(o.total_kobo ?? 0),
      0
    );

    const monthOrders = monthOrdersRes.count ?? 0;
    const monthRevenueKobo = (monthRevenueRes.data ?? []).reduce(
      (sum, o: { total_kobo: number }) => sum + Number(o.total_kobo ?? 0),
      0
    );

    const statusCounts: Record<string, number> = {};
    for (const row of (statusesRes.data ?? []) as { status: string }[]) {
      statusCounts[row.status] = (statusCounts[row.status] ?? 0) + 1;
    }

    const statusTotal = Math.max(
      1,
      Object.values(statusCounts).reduce((a, b) => a + b, 0)
    );

    const statusBreakdown = [
      { label: "Delivered", count: statusCounts["DELIVERED"] ?? 0 },
      { label: "Processing", count: statusCounts["PROCESSING"] ?? 0 },
      { label: "Shipped", count: statusCounts["SHIPPED"] ?? 0 },
      { label: "Cancelled", count: statusCounts["CANCELLED"] ?? 0 },
    ].map((s) => ({
      ...s,
      percentage: Math.round((s.count / statusTotal) * 100),
    }));

    // growth vs last 30 days simple placeholders calculated from data
    const ordersLastMonth = ordersLastMonthRes.count ?? 0;
    const ordersGrowth =
      ordersLastMonth > 0
        ? Math.round(((totalOrders - ordersLastMonth) / ordersLastMonth) * 100)
        : 0;

    const customersLastMonth = customersLastMonthRes.count ?? 0;
    const customersGrowth =
      customersLastMonth > 0
        ? Math.round(
            ((totalCustomers - customersLastMonth) / customersLastMonth) * 100
          )
        : 0;

    const productsLastMonth = productsLastMonthRes.count ?? 0;
    const productsGrowth =
      productsLastMonth > 0
        ? Math.round(
            ((totalProducts - productsLastMonth) / productsLastMonth) * 100
          )
        : 0;

    res.json({
      totalOrders,
      totalCustomers,
      totalProducts,
      totalRevenueKobo,
      monthOrders,
      monthRevenueKobo,
      ordersGrowth,
      customersGrowth,
      productsGrowth,
      statusBreakdown,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/sales", async (req, res, next) => {
  try {
    const range = String(req.query.range ?? "30d");
    const days = range === "7d" ? 7 : range === "90d" ? 90 : range === "1y" ? 365 : 30;

    const start = daysAgo(days);

    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("total_kobo, created_at")
      .eq("payment_status", "SUCCEEDED")
      .gte("created_at", start.toISOString());

    if (error) throw error;

    const buckets = new Map<string, number>();

    for (const row of (data ?? []) as { total_kobo: number; created_at: string }[]) {
      const date = new Date(row.created_at);
      const key = date.toISOString().slice(0, 10);
      buckets.set(key, (buckets.get(key) ?? 0) + Number(row.total_kobo));
    }

    const points = Array.from(buckets.entries())
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([date, totalKobo]) => ({
        date,
        totalKobo,
      }));

    res.json(points);
  } catch (err) {
    next(err);
  }
});

router.get("/recent-orders", async (_req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("id, order_number, status, total_kobo, created_at, user_id")
      .order("created_at", { ascending: false })
      .limit(6);

    if (error) throw error;

    const orders = data ?? [];
    const userIds = Array.from(new Set(orders.map((o) => o.user_id)));

    let usersMap = new Map<string, { first_name: string; last_name: string }>();
    if (userIds.length > 0) {
      const { data: users } = await supabaseAdmin
        .from("users")
        .select("id, first_name, last_name")
        .in("id", userIds);
      for (const u of users ?? []) {
        usersMap.set(u.id, {
          first_name: u.first_name,
          last_name: u.last_name,
        });
      }
    }

    res.json(
      orders.map((o) => {
        const u = usersMap.get(o.user_id);
        return {
          id: o.id,
          orderNumber: o.order_number,
          customerName: u ? `${u.first_name} ${u.last_name}` : "Customer",
          amountKobo: Number(o.total_kobo),
          status: o.status,
          date: o.created_at,
        };
      })
    );
  } catch (err) {
    next(err);
  }
});

export default router;