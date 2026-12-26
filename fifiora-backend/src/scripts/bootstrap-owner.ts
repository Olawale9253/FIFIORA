import "dotenv/config";
import bcrypt from "bcryptjs";
import { supabaseAdmin } from "../lib/supabase.js";

async function run() {
  const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const password = process.env.OWNER_PASSWORD;
  const firstName = process.env.OWNER_FIRST_NAME?.trim() || "Owner";
  const lastName = process.env.OWNER_LAST_NAME?.trim() || "Fifiora";

  if (!email || !password) {
    throw new Error("Missing OWNER_EMAIL or OWNER_PASSWORD in .env");
  }

  const { data: existing, error: selectError } = await supabaseAdmin
    .from("users")
    .select("id, role")
    .ilike("email", email)
    .maybeSingle();

  if (selectError) throw selectError;

  if (existing) {
    const passwordHash = await bcrypt.hash(password, 12);
    const { error } = await supabaseAdmin
      .from("users")
      .update({
        first_name: firstName,
        last_name: lastName,
        password_hash: passwordHash,
        role: "OWNER",
        deleted_at: null,
        is_active: true,
      })
      .eq("id", existing.id);
    if (error) throw error;
    console.log(`Owner credentials updated for ${email}.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const { error } = await supabaseAdmin.from("users").insert({
    first_name: firstName,
    last_name: lastName,
    email,
    password_hash: passwordHash,
    role: "OWNER",
  });

  if (error) throw error;

  console.log(`Owner account created for ${email}.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});