import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/products/recommended", async (_req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("products")
      .select("*")
      .eq("status", "PUBLISHED")
      .or("is_featured.eq.true,is_trending.eq.true,is_best_seller.eq.true")
      .limit(10);
    if (error) throw error;
    res.json(data ?? []);
  } catch (err) {
    next(err);
  }
});

router.get("/products", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page ?? 1));
    const pageSize = Math.min(
      50,
      Math.max(1, Number(req.query.pageSize ?? 12))
    );
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, error, count } = await supabaseAdmin
      .from("products")
      .select("*", { count: "exact" })
      .eq("status", "PUBLISHED")
      .range(from, to);

    if (error) throw error;

    res.json({
      items: data ?? [],
      page,
      pageSize,
      total: count ?? 0,
      totalPages: Math.max(1, Math.ceil((count ?? 0) / pageSize)),
    });
  } catch (err) {
    next(err);
  }
});

router.get("/products/:slug", async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("products")
      .select("*")
      .eq("slug", req.params.slug)
      .eq("status", "PUBLISHED")
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ message: "Product not found" });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get("/categories", async (_req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    if (error) throw error;
    res.json(data ?? []);
  } catch (err) {
    next(err);
  }
});

router.get("/collections", async (_req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("collections")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true });
    if (error) throw error;
    res.json(data ?? []);
  } catch (err) {
    next(err);
  }
});

/* ---------------- Reviews ---------------- */

router.get("/products/:id/reviews", async (req, res, next) => {
  try {
    const productId = req.params.id;

    const { data, error } = await supabaseAdmin
      .from("reviews")
      .select("id, product_id, user_id, rating, comment, created_at")
      .eq("product_id", productId)
      .eq("is_approved", true)
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json(
      (data ?? []).map((r) => ({
        id: r.id,
        productId: r.product_id,
        userId: r.user_id,
        rating: Number(r.rating),
        comment: r.comment ?? null,
        createdAt: r.created_at,
      }))
    );
  } catch (err) {
    next(err);
  }
});

router.post("/products/:id/reviews", requireAuth, async (req, res, next) => {
  try {
    const productId = req.params.id;
    const rating = Number((req.body as { rating?: number }).rating);
    const comment =
      ((req.body as { comment?: string }).comment ?? "").trim() || null;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res
        .status(400)
        .json({ message: "Rating must be an integer between 1 and 5" });
    }

    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    // Verify product exists
    const { data: product, error: productError } = await supabaseAdmin
      .from("products")
      .select("id")
      .eq("id", productId)
      .maybeSingle();

    if (productError) throw productError;
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Insert review
    const { error: insertError } = await supabaseAdmin.from("reviews").insert({
      product_id: productId,
      user_id: userId,
      rating,
      comment,
      is_approved: true,
    });

    if (insertError) throw insertError;

    // Recalculate rating + review_count for this product
    const { data: allReviews, error: reviewsError } = await supabaseAdmin
      .from("reviews")
      .select("rating")
      .eq("product_id", productId)
      .eq("is_approved", true);

    if (reviewsError) throw reviewsError;

    const list = allReviews ?? [];
    const reviewCount = list.length;
    const avgRating =
      reviewCount > 0
        ? list.reduce((sum, r) => sum + Number(r.rating), 0) / reviewCount
        : 0;

    const { error: updateError } = await supabaseAdmin
      .from("products")
      .update({ rating: avgRating, review_count: reviewCount })
      .eq("id", productId);

    if (updateError) throw updateError;

    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;