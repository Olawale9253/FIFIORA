import { Router } from "express";
import { z } from "zod";
import { supabaseAdmin } from "../lib/supabase.js";
import { requireOwner } from "../middleware/auth.js";
import { HttpError } from "../middleware/errors.js";

const router = Router();

const categorySchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().optional(),
  imageUrl: z.string().url().optional(),
  imageAlt: z.string().optional(),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

const collectionSchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().optional(),
  imageUrl: z.string().url().optional(),
  imageAlt: z.string().optional(),
  isCurated: z.boolean().default(true),
  isActive: z.boolean().default(true),
});

const imageSchema = z.object({
  url: z.string().url(),
  alt: z.string().default(""),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  sortOrder: z.number().int().default(0),
});

const variantSchema = z.object({
  sku: z.string().min(1),
  label: z.string().min(1),
  options: z.record(z.string(), z.string()).default({}),
  priceKobo: z.number().int().nonnegative(),
  salePriceKobo: z.number().int().nonnegative().nullable().optional(),
  stock: z.number().int().nonnegative(),
  imageUrl: z.string().url().optional(),
  imageAlt: z.string().optional(),
});

const specSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
  sortOrder: z.number().int().default(0),
});

const productSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  shortDescription: z.string().default(""),
  description: z.string().default(""),
  categoryId: z.string().uuid(),
  categorySlug: z.string().min(1),
  subcategorySlug: z.string().optional(),
  brand: z.string().default("Fifiora"),
  sku: z.string().min(1),
  priceKobo: z.number().int().nonnegative(),
  salePriceKobo: z.number().int().nonnegative().nullable().optional(),
  stock: z.number().int().nonnegative(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("PUBLISHED"),
  isFeatured: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  audienceTags: z.array(z.enum(["MEN", "WOMEN", "UNISEX"])).default([]),
  collectionSlugs: z.array(z.string()).default([]),
  images: z.array(imageSchema).default([]),
  variants: z.array(variantSchema).default([]),
  specifications: z.array(specSchema).default([]),
});

router.get("/categories", requireOwner, async (_req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (error) throw error;
    res.json(data ?? []);
  } catch (err) {
    next(err);
  }
});

router.post("/categories", requireOwner, async (req, res, next) => {
  try {
    const data = categorySchema.parse(req.body);

    const { data: inserted, error } = await supabaseAdmin
      .from("categories")
      .insert({
        name: data.name.trim(),
        slug: data.slug.trim(),
        description: data.description?.trim() || null,
        image_url: data.imageUrl || null,
        image_alt: data.imageAlt || null,
        sort_order: data.sortOrder,
        is_active: data.isActive,
      })
      .select("id, name, slug")
      .single();

    if (error) throw error;
    res.status(201).json(inserted);
  } catch (err) {
    next(err);
  }
});

router.patch("/categories/:id", requireOwner, async (req, res, next) => {
  try {
    const id = req.params.id;
    const data = categorySchema.partial().parse(req.body);

    const { error } = await supabaseAdmin
      .from("categories")
      .update({
        ...(data.name !== undefined ? { name: data.name.trim() } : {}),
        ...(data.slug !== undefined ? { slug: data.slug.trim() } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.imageUrl !== undefined ? { image_url: data.imageUrl } : {}),
        ...(data.imageAlt !== undefined ? { image_alt: data.imageAlt } : {}),
        ...(data.sortOrder !== undefined ? { sort_order: data.sortOrder } : {}),
        ...(data.isActive !== undefined ? { is_active: data.isActive } : {}),
      })
      .eq("id", id);

    if (error) throw error;
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.delete("/categories/:id", requireOwner, async (req, res, next) => {
  try {
    const id = req.params.id;
    const { count, error: countError } = await supabaseAdmin
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("category_id", id);

    if (countError) throw countError;
    if ((count ?? 0) > 0) {
      throw new HttpError(400, "Category has products assigned");
    }

    const { error } = await supabaseAdmin.from("categories").delete().eq("id", id);
    if (error) throw error;

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get("/collections", requireOwner, async (_req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("collections")
      .select("*")
      .order("name", { ascending: true });

    if (error) throw error;
    res.json(data ?? []);
  } catch (err) {
    next(err);
  }
});

router.post("/collections", requireOwner, async (req, res, next) => {
  try {
    const data = collectionSchema.parse(req.body);

    const { data: inserted, error } = await supabaseAdmin
      .from("collections")
      .insert({
        name: data.name.trim(),
        slug: data.slug.trim(),
        description: data.description?.trim() || null,
        image_url: data.imageUrl || null,
        image_alt: data.imageAlt || null,
        is_curated: data.isCurated,
        is_active: data.isActive,
      })
      .select("id, name, slug")
      .single();

    if (error) throw error;
    res.status(201).json(inserted);
  } catch (err) {
    next(err);
  }
});

router.patch("/collections/:id", requireOwner, async (req, res, next) => {
  try {
    const id = req.params.id;
    const data = collectionSchema.partial().parse(req.body);

    const { error } = await supabaseAdmin
      .from("collections")
      .update({
        ...(data.name !== undefined ? { name: data.name.trim() } : {}),
        ...(data.slug !== undefined ? { slug: data.slug.trim() } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.imageUrl !== undefined ? { image_url: data.imageUrl } : {}),
        ...(data.imageAlt !== undefined ? { image_alt: data.imageAlt } : {}),
        ...(data.isCurated !== undefined ? { is_curated: data.isCurated } : {}),
        ...(data.isActive !== undefined ? { is_active: data.isActive } : {}),
      })
      .eq("id", id);

    if (error) throw error;
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.delete("/collections/:id", requireOwner, async (req, res, next) => {
  try {
    const id = req.params.id;
    const { error } = await supabaseAdmin.from("collections").delete().eq("id", id);
    if (error) throw error;
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get("/products", requireOwner, async (_req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    res.json(data ?? []);
  } catch (err) {
    next(err);
  }
});

router.get("/products/:id", requireOwner, async (req, res, next) => {
  try {
    const id = req.params.id;
    const [productResult, imagesResult, variantsResult, specsResult, tagsResult, collectionsResult] =
      await Promise.all([
        supabaseAdmin.from("products").select("*").eq("id", id).single(),
        supabaseAdmin
          .from("product_images")
          .select("*")
          .eq("product_id", id)
          .order("sort_order", { ascending: true }),
        supabaseAdmin
          .from("product_variants")
          .select("*")
          .eq("product_id", id),
        supabaseAdmin
          .from("product_specifications")
          .select("*")
          .eq("product_id", id)
          .order("sort_order", { ascending: true }),
        supabaseAdmin
          .from("product_audience_tags")
          .select("tag")
          .eq("product_id", id),
        supabaseAdmin
          .from("product_collections")
          .select("collections(slug)")
          .eq("product_id", id),
      ]);

    if (productResult.error) throw productResult.error;
    for (const result of [
      imagesResult,
      variantsResult,
      specsResult,
      tagsResult,
      collectionsResult,
    ]) {
      if (result.error) throw result.error;
    }

    res.json({
      product: productResult.data,
      images: imagesResult.data ?? [],
      variants: variantsResult.data ?? [],
      specifications: specsResult.data ?? [],
      audienceTags: (tagsResult.data ?? []).map((row) => row.tag),
      collectionSlugs: (collectionsResult.data ?? [])
        .map((row) => {
          const collection = row.collections as
            | { slug: string }
            | { slug: string }[]
            | null;
          return Array.isArray(collection)
            ? collection[0]?.slug
            : collection?.slug;
        })
        .filter((slug): slug is string => Boolean(slug)),
    });
  } catch (err) {
    next(err);
  }
});

router.post("/products", requireOwner, async (req, res, next) => {
  try {
    const data = productSchema.parse(req.body);

    if (
      data.salePriceKobo !== undefined &&
      data.salePriceKobo !== null &&
      data.salePriceKobo > data.priceKobo
    ) {
      throw new HttpError(400, "Sale price cannot be greater than price");
    }

    const { data: product, error: productError } = await supabaseAdmin
      .from("products")
      .insert({
        slug: data.slug.trim(),
        name: data.name.trim(),
        short_description: data.shortDescription,
        description: data.description,
        category_id: data.categoryId,
        category_slug: data.categorySlug.trim(),
        subcategory_slug: data.subcategorySlug ?? null,
        brand: data.brand,
        sku: data.sku.trim(),
        price_kobo: data.priceKobo,
        sale_price_kobo: data.salePriceKobo ?? null,
        stock: data.stock,
        status: data.status,
        is_featured: data.isFeatured,
        is_trending: data.isTrending,
        is_new_arrival: data.isNewArrival,
        is_best_seller: data.isBestSeller,
      })
      .select("id")
      .single();

    if (productError) throw productError;

    const productId = product.id as string;

    if (data.images.length > 0) {
      const { error: imgError } = await supabaseAdmin.from("product_images").insert(
        data.images.map((img) => ({
          product_id: productId,
          url: img.url,
          alt: img.alt,
          width: img.width ?? null,
          height: img.height ?? null,
          sort_order: img.sortOrder,
        }))
      );
      if (imgError) throw imgError;
    }

    if (data.variants.length > 0) {
      const { error: varError } = await supabaseAdmin.from("product_variants").insert(
        data.variants.map((v) => ({
          product_id: productId,
          sku: v.sku.trim(),
          label: v.label.trim(),
          options: v.options,
          price_kobo: v.priceKobo,
          sale_price_kobo: v.salePriceKobo ?? null,
          stock: v.stock,
          image_url: v.imageUrl ?? null,
          image_alt: v.imageAlt ?? null,
        }))
      );
      if (varError) throw varError;
    }

    if (data.specifications.length > 0) {
      const { error: specError } = await supabaseAdmin
        .from("product_specifications")
        .insert(
          data.specifications.map((s) => ({
            product_id: productId,
            label: s.label,
            value: s.value,
            sort_order: s.sortOrder,
          }))
        );
      if (specError) throw specError;
    }

    if (data.audienceTags.length > 0) {
      const { error: tagError } = await supabaseAdmin
        .from("product_audience_tags")
        .insert(
          data.audienceTags.map((tag) => ({
            product_id: productId,
            tag,
          }))
        );
      if (tagError) throw tagError;
    }

    if (data.collectionSlugs.length > 0) {
      const { data: cols, error: colError } = await supabaseAdmin
        .from("collections")
        .select("id, slug")
        .in("slug", data.collectionSlugs);

      if (colError) throw colError;

      if (cols && cols.length > 0) {
        const { error: linkError } = await supabaseAdmin
          .from("product_collections")
          .insert(
            cols.map((c) => ({
              product_id: productId,
              collection_id: c.id,
            }))
          );
        if (linkError) throw linkError;
      }
    }

    res.status(201).json({ id: productId });
  } catch (err) {
    next(err);
  }
});

router.patch("/products/:id", requireOwner, async (req, res, next) => {
  try {
    const id = req.params.id;
    const data = productSchema.partial().parse(req.body);

    if (
      data.priceKobo !== undefined &&
      data.salePriceKobo !== undefined &&
      data.salePriceKobo !== null &&
      data.salePriceKobo > data.priceKobo
    ) {
      throw new HttpError(400, "Sale price cannot be greater than price");
    }

    const { error } = await supabaseAdmin
      .from("products")
      .update({
        ...(data.slug !== undefined ? { slug: data.slug.trim() } : {}),
        ...(data.name !== undefined ? { name: data.name.trim() } : {}),
        ...(data.shortDescription !== undefined
          ? { short_description: data.shortDescription }
          : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.categoryId !== undefined ? { category_id: data.categoryId } : {}),
        ...(data.categorySlug !== undefined
          ? { category_slug: data.categorySlug.trim() }
          : {}),
        ...(data.subcategorySlug !== undefined
          ? { subcategory_slug: data.subcategorySlug }
          : {}),
        ...(data.brand !== undefined ? { brand: data.brand } : {}),
        ...(data.sku !== undefined ? { sku: data.sku.trim() } : {}),
        ...(data.priceKobo !== undefined ? { price_kobo: data.priceKobo } : {}),
        ...(data.salePriceKobo !== undefined
          ? { sale_price_kobo: data.salePriceKobo }
          : {}),
        ...(data.stock !== undefined ? { stock: data.stock } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.isFeatured !== undefined ? { is_featured: data.isFeatured } : {}),
        ...(data.isTrending !== undefined ? { is_trending: data.isTrending } : {}),
        ...(data.isNewArrival !== undefined
          ? { is_new_arrival: data.isNewArrival }
          : {}),
        ...(data.isBestSeller !== undefined
          ? { is_best_seller: data.isBestSeller }
          : {}),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) throw error;

    if (data.images) {
      await supabaseAdmin.from("product_images").delete().eq("product_id", id);
      if (data.images.length > 0) {
        await supabaseAdmin.from("product_images").insert(
          data.images.map((img) => ({
            product_id: id,
            url: img.url,
            alt: img.alt,
            width: img.width ?? null,
            height: img.height ?? null,
            sort_order: img.sortOrder,
          }))
        );
      }
    }

    if (data.variants) {
      await supabaseAdmin
        .from("product_variants")
        .delete()
        .eq("product_id", id);
      if (data.variants.length > 0) {
        await supabaseAdmin.from("product_variants").insert(
          data.variants.map((variant) => ({
            product_id: id,
            sku: variant.sku.trim(),
            label: variant.label.trim(),
            options: variant.options,
            price_kobo: variant.priceKobo,
            sale_price_kobo: variant.salePriceKobo ?? null,
            stock: variant.stock,
            image_url: variant.imageUrl ?? null,
            image_alt: variant.imageAlt ?? null,
          }))
        );
      }
    }

    if (data.specifications) {
      await supabaseAdmin
        .from("product_specifications")
        .delete()
        .eq("product_id", id);
      if (data.specifications.length > 0) {
        await supabaseAdmin.from("product_specifications").insert(
          data.specifications.map((s) => ({
            product_id: id,
            label: s.label,
            value: s.value,
            sort_order: s.sortOrder,
          }))
        );
      }
    }

    if (data.audienceTags) {
      await supabaseAdmin
        .from("product_audience_tags")
        .delete()
        .eq("product_id", id);
      if (data.audienceTags.length > 0) {
        await supabaseAdmin.from("product_audience_tags").insert(
          data.audienceTags.map((tag) => ({
            product_id: id,
            tag,
          }))
        );
      }
    }

    if (data.collectionSlugs) {
      await supabaseAdmin
        .from("product_collections")
        .delete()
        .eq("product_id", id);

      if (data.collectionSlugs.length > 0) {
        const { data: cols } = await supabaseAdmin
          .from("collections")
          .select("id")
          .in("slug", data.collectionSlugs);

        if (cols && cols.length > 0) {
          await supabaseAdmin.from("product_collections").insert(
            cols.map((c) => ({
              product_id: id,
              collection_id: c.id,
            }))
          );
        }
      }
    }

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.delete("/products/:id", requireOwner, async (req, res, next) => {
  try {
    const id = req.params.id;
    const { error } = await supabaseAdmin.from("products").delete().eq("id", id);
    if (error) throw error;
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;