import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { supabaseAdmin } from "../lib/supabase.js";
import { HttpError } from "../middleware/errors.js";
import {
  signToken,
  requireAuth,
  type AuthUser,
} from "../middleware/auth.js";

const router = Router();

const loginSchema = z.object({
  identifier: z.string().trim().min(1),
  password: z.string().min(1),
  rememberMe: z.boolean().optional(),
});

const registerSchema = z.object({
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().min(1),
  email: z.string().trim().email(),
  phone: z.string().trim().optional(),
  password: z.string().min(6),
});

const registrationConflictMessage =
  "Please recheck your email and password and try again.";

function setSessionCookie(
  res: import("express").Response,
  token: string,
  rememberMe = true
) {
  const maxAge = rememberMe ? `; Max-Age=${60 * 60 * 24 * 7}` : "";
  res.setHeader(
    "Set-Cookie",
    `fifiora_session=${encodeURIComponent(
      token
    )}; Path=/; HttpOnly; SameSite=Lax${maxAge}`
  );
}

function clearSessionCookie(res: import("express").Response) {
  res.setHeader(
    "Set-Cookie",
    `fifiora_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`
  );
}

router.post("/login", async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const identifier = data.identifier.trim().toLowerCase();

    const { data: byEmail, error: emailError } = await supabaseAdmin
      .from("users")
      .select(
        "id, first_name, last_name, email, phone, password_hash, role, avatar_url, deleted_at, is_active"
      )
      .ilike("email", identifier)
      .maybeSingle();

    if (emailError) throw emailError;

    let user = byEmail;

    if (!user) {
      const { data: byPhone, error: phoneError } = await supabaseAdmin
        .from("users")
        .select(
          "id, first_name, last_name, email, phone, password_hash, role, avatar_url, deleted_at, is_active"
        )
        .eq("phone", data.identifier.trim())
        .maybeSingle();
      if (phoneError) throw phoneError;
      user = byPhone;
    }

    if (!user) throw new HttpError(401, "Invalid credentials");

    if (user.deleted_at || user.is_active === false) {
      throw new HttpError(401, "Invalid credentials");
    }

    const ok = await bcrypt.compare(data.password, user.password_hash);
    if (!ok) throw new HttpError(401, "Invalid credentials");

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    const rememberMe = data.rememberMe ?? false;
    const token = signToken(authUser, rememberMe ? undefined : "1d");
    setSessionCookie(res, token, rememberMe);

    res.json({
      token,
      user: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        phone: user.phone ?? undefined,
        avatarUrl: user.avatar_url ?? undefined,
        addresses: [],
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/register", async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const email = data.email.trim().toLowerCase();

    const { data: existing, error: existingError } = await supabaseAdmin
      .from("users")
      .select("id, deleted_at, is_active")
      .ilike("email", email)
      .maybeSingle();

    if (existingError) throw existingError;

    const isSoftDeleted =
      existing && (existing.deleted_at || existing.is_active === false);

    if (existing && !isSoftDeleted) {
      throw new HttpError(409, registrationConflictMessage);
    }

    const passwordHash = await bcrypt.hash(data.password, 12);

    let inserted: {
      id: string;
      first_name: string;
      last_name: string;
      email: string;
      phone: string | null;
      role: "CUSTOMER" | "OWNER";
    };

    if (isSoftDeleted && existing) {
      const { data: updated, error: updateError } = await supabaseAdmin
        .from("users")
        .update({
          first_name: data.firstName.trim(),
          last_name: data.lastName.trim(),
          phone: data.phone?.trim() || null,
          password_hash: passwordHash,
          role: "CUSTOMER",
          deleted_at: null,
          is_active: true,
        })
        .eq("id", existing.id)
        .select("id, first_name, last_name, email, phone, role")
        .single();

      if (updateError) throw updateError;
      inserted = updated;
    } else {
      const { data: created, error: insertError } = await supabaseAdmin
        .from("users")
        .insert({
          first_name: data.firstName.trim(),
          last_name: data.lastName.trim(),
          email,
          phone: data.phone?.trim() || null,
          password_hash: passwordHash,
          role: "CUSTOMER",
        })
        .select("id, first_name, last_name, email, phone, role")
        .single();

      if (insertError?.code === "23505") {
        throw new HttpError(409, registrationConflictMessage);
      }
      if (insertError) throw insertError;
      inserted = created;
    }

    const authUser: AuthUser = {
      id: inserted.id,
      email: inserted.email,
      role: inserted.role,
    };

    const token = signToken(authUser);
    setSessionCookie(res, token);

    res.status(201).json({
      token,
      user: {
        id: inserted.id,
        firstName: inserted.first_name,
        lastName: inserted.last_name,
        email: inserted.email,
        phone: inserted.phone ?? undefined,
        addresses: [],
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user!.id;

    const { data: user, error } = await supabaseAdmin
      .from("users")
      .select(
        "id, first_name, last_name, email, phone, avatar_url, deleted_at, is_active"
      )
      .eq("id", userId)
      .maybeSingle();

    if (error) throw error;
    if (!user || user.deleted_at || user.is_active === false) {
      throw new HttpError(401, "Account is disabled");
    }

    const { data: addresses, error: addrError } = await supabaseAdmin
      .from("addresses")
      .select(
        "id, full_name, phone, email, street, city, state, landmark, is_default"
      )
      .eq("user_id", userId)
      .order("is_default", { ascending: false });

    if (addrError) throw addrError;

    res.json({
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      phone: user.phone ?? undefined,
      avatarUrl: user.avatar_url ?? undefined,
      addresses: (addresses ?? []).map((a) => ({
        id: a.id,
        fullName: a.full_name,
        phone: a.phone,
        email: a.email,
        street: a.street,
        city: a.city,
        state: a.state,
        landmark: a.landmark ?? undefined,
        isDefault: a.is_default,
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;