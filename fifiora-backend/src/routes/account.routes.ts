import { Router } from "express";
import { z } from "zod";
import { supabaseAdmin } from "../lib/supabase.js";
import { requireAuth } from "../middleware/auth.js";
import { HttpError } from "../middleware/errors.js";

const router = Router();

const profilePatchSchema = z
  .object({
    firstName: z.string().trim().min(1).max(100).optional(),
    lastName: z.string().trim().min(1).max(100).optional(),
    phone: z.string().trim().max(40).optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "Provide at least one profile field to update",
  });

const addressSchema = z.object({
  fullName: z.string().trim().min(1),
  phone: z.string().trim().min(1),
  email: z.string().trim().email(),
  street: z.string().trim().min(1),
  city: z.string().trim().min(1),
  state: z.string().trim().min(1),
  landmark: z.string().trim().optional(),
  isDefault: z.boolean().optional(),
});

router.use(requireAuth);

async function loadAddresses(userId: string) {
  const { data, error } = await supabaseAdmin
    .from("addresses")
    .select("id, full_name, phone, email, street, city, state, landmark, is_default")
    .eq("user_id", userId)
    .order("is_default", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((address) => ({
    id: address.id,
    fullName: address.full_name,
    phone: address.phone,
    email: address.email,
    street: address.street,
    city: address.city,
    state: address.state,
    landmark: address.landmark ?? undefined,
    isDefault: address.is_default,
  }));
}

async function loadProfile(userId: string) {
  const { data: user, error } = await supabaseAdmin
    .from("users")
    .select("id, first_name, last_name, email, phone, avatar_url")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw error;
  if (!user) throw new HttpError(404, "User not found");

  return {
    id: user.id,
    firstName: user.first_name,
    lastName: user.last_name,
    email: user.email,
    phone: user.phone ?? undefined,
    avatarUrl: user.avatar_url ?? undefined,
    addresses: await loadAddresses(userId),
  };
}

router.get("/profile", async (req, res, next) => {
  try {
    res.json(await loadProfile(req.user!.id));
  } catch (err) {
    next(err);
  }
});

router.patch("/profile", async (req, res, next) => {
  try {
    const data = profilePatchSchema.parse(req.body);
    const { error } = await supabaseAdmin
      .from("users")
      .update({
        ...(data.firstName !== undefined ? { first_name: data.firstName } : {}),
        ...(data.lastName !== undefined ? { last_name: data.lastName } : {}),
        ...(data.phone !== undefined ? { phone: data.phone || null } : {}),
      })
      .eq("id", req.user!.id);

    if (error) throw error;

    res.json(await loadProfile(req.user!.id));
  } catch (err) {
    next(err);
  }
});

router.get("/addresses", async (req, res, next) => {
  try {
    res.json(await loadAddresses(req.user!.id));
  } catch (err) {
    next(err);
  }
});

router.post("/addresses", async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const data = addressSchema.parse(req.body);

    const { count, error: countError } = await supabaseAdmin
      .from("addresses")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);

    if (countError) throw countError;
    if ((count ?? 0) >= 2) {
      throw new HttpError(400, "You can save at most 2 addresses");
    }

    if (data.isDefault) {
      await supabaseAdmin
        .from("addresses")
        .update({ is_default: false })
        .eq("user_id", userId);
    }

    const { data: inserted, error } = await supabaseAdmin
      .from("addresses")
      .insert({
        user_id: userId,
        full_name: data.fullName,
        phone: data.phone,
        email: data.email,
        street: data.street,
        city: data.city,
        state: data.state,
        landmark: data.landmark ?? null,
        is_default: data.isDefault ?? false,
      })
      .select("id")
      .single();

    if (error) throw error;

    res.status(201).json({ id: inserted.id });
  } catch (err) {
    next(err);
  }
});

router.delete("/addresses/:id", async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const id = req.params.id;

    const { error } = await supabaseAdmin
      .from("addresses")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) throw error;

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post("/delete", async (req, res, next) => {
  try {
    const userId = req.user!.id;

    const { error } = await supabaseAdmin
      .from("users")
      .update({
        deleted_at: new Date().toISOString(),
        is_active: false,
      })
      .eq("id", userId);

    if (error) throw error;

    res.setHeader(
      "Set-Cookie",
      `fifiora_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`
    );

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;