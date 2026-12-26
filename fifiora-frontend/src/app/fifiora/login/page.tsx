"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { login } from "@/services/auth.service";
import { ApiError } from "@/lib/api-client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await login({
        identifier: identifier.trim(),
        password,
        rememberMe: true,
      });

      if (!res.token) {
        throw new Error("No token returned");
      }

      const payload = JSON.parse(atob(res.token.split(".")[1]));
      if (payload.role !== "OWNER") {
        throw new Error("Not an owner account");
      }

      window.localStorage.setItem("fifiora_admin_token", res.token);
      router.replace("/fifiora");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else if (err instanceof Error) {
        setError(
          err.message === "Not an owner account"
            ? "This account does not have administrator access."
            : err.message === "Invalid credentials"
              ? "The email or password is incorrect."
              : "Unable to sign in. Please try again."
        );
      } else {
        setError("Unable to sign in. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FCE4EF] px-4">
      <div className="w-full max-w-[420px] rounded-3xl bg-white p-6 shadow-[0_20px_60px_rgba(109,23,61,0.12)] sm:p-8">
        <div className="text-center">
          <h1 className="font-heading text-2xl font-bold text-primary">
            Fifiora Admin
          </h1>
          <p className="mt-1 text-xs text-muted">
            Owner login to manage categories, collections and products.
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" aria-hidden="true" />
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Owner Email"
              className="h-12 w-full rounded-xl border border-[#F3D6E2] bg-[#FDF7FA] pl-11 pr-3 text-sm text-text placeholder:text-muted focus:border-primary focus:outline-none"
            />
          </div>

          <div className="relative">
            <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" aria-hidden="true" />
            <input
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="h-12 w-full rounded-xl border border-[#F3D6E2] bg-[#FDF7FA] pl-11 pr-11 text-sm text-text placeholder:text-muted focus:border-primary focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-primary/70 hover:text-primary"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
          >
            <span>{loading ? "Signing in..." : "Sign In"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}