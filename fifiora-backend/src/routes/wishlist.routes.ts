import { Router } from "express";
import { z } from "zod";
import { supabaseAdmin } from "../lib/supabase.js";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/errors.js";
import { getWishlistProducts } from "../services/wishlist.service.js";

const router = Router();

const addWishlistItemSchema = z.object({
  productId: z.string().uuid(),
});

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const products = await getWishlistProducts(req.user!.id);
    res.json(products);
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { productId } = addWishlistItemSchema.parse(req.body);

    const { data: product, error: productError } = await supabaseAdmin
      .from("products")
      .select("id")
      .eq("id", productId)
      .eq("status", "PUBLISHED")
      .maybeSingle();

    if (productError) throw productError;
    if (!product) throw new HttpError(404, "Product not found");

    const { error } = await supabaseAdmin.from("wishlist_items").upsert(
      {
        user_id: req.user!.id,
        product_id: productId,
      },
      {
        onConflict: "user_id,product_id",
        ignoreDuplicates: true,
      }
    );

    if (error) throw error;
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

router.delete("/:productId", async (req, res, next) => {
  try {
    const productId = z.string().uuid().parse(req.params.productId);
    const { error } = await supabaseAdmin
      .from("wishlist_items")
      .delete()
      .eq("user_id", req.user!.id)
      .eq("product_id", productId);

    if (error) throw error;
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
