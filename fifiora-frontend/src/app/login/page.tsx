"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { login } from "@/services/auth.service";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: (data) => {
      queryClient.setQueryData(["auth", "me"], data.user);
      // Read the redirect param at callback time (client-only).
      // This avoids useSearchParams() at render time, which breaks
      // static prerendering of /login.
      const params = new URLSearchParams(window.location.search);
      const redirectTo = params.get("redirect") || "/account";
      router.push(redirectTo);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate({
      identifier: identifier.trim(),
      password,
      rememberMe,
    });
  };

  return (
    <div className="relative min-h-screen bg-[#FCE4EF] lg:overflow-hidden">
      {/* Mobile layout */}
      <div className="lg:hidden">
        {/* Fixed top brand + image */}
        <div className="fixed inset-x-0 top-0 z-0 flex h-[44vh] flex-col items-center justify-center bg-[#FCE4EF] px-4 pt-4">
          <Link
            href="/"
            aria-label="Go to Fifiora home page"
            className="flex flex-col items-center"
          >
            <svg
              viewBox="0 0 64 64"
              className="h-12 w-12 sm:h-14 sm:w-14"
              aria-hidden="true"
            >
              <path
                d="M36 12c8 6 16 16 16 26 0 6-3 11-8 13-4-10-9-19-16-27 2-5 5-9 8-12z"
                fill="#F48FB1"
              />
              <path
                d="M22 22c5 4 9 9 12 15-4 1-9 1-13-2-4-3-6-8-6-13 2-1 5-1 7 0z"
                fill="#F48FB1"
                opacity="0.85"
              />
              <path
                d="M18 38c5-1 10-1 15 1-2 4-6 7-11 8-4 0-7-2-9-5 1-2 3-3 5-4z"
                fill="#E8A9BF"
                opacity="0.9"
              />
            </svg>

            <span className="mt-1.5 font-heading text-2xl font-bold tracking-tight text-primary">
              Fifiora
            </span>
            <span className="text-[10px] font-medium text-primary/80">
              Shop Smart. Live Stylish.
            </span>
          </Link>

          <img
            src="/images/banners/login-hero.png"
            alt="Fifiora fashion shopper"
            className="mt-2 h-[29vh] w-auto max-w-full object-contain object-bottom"
          />
        </div>

        {/* Scrollable form overlaying bottom */}
        <div className="relative z-10 mt-[40vh] min-h-[60vh] rounded-t-[28px] bg-[#FCE4EF] px-4 pb-10 pt-4 shadow-[0_-12px_30px_rgba(109,23,61,0.08)]">
          <div className="mx-auto w-full max-w-[420px] rounded-2xl bg-white p-4 shadow-sm sm:p-6">
            <div className="flex items-center justify-end text-[11px] text-muted sm:text-xs">
              <span>New to Fifiora?</span>
              <Link
                href="/register"
                className="ml-1 font-semibold text-primary hover:underline"
              >
                Create Account
              </Link>
            </div>

            <div className="mt-3 space-y-0.5">
              <h2 className="font-heading text-xl font-bold text-primary sm:text-2xl">
                Login to Your Account
              </h2>
              <p className="text-[11px] text-text/75 sm:text-xs">
                Enter your details to access your account.
              </p>
            </div>

            {loginMutation.isError && (
              <div className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700">
                Invalid credentials or server unreachable. Please try again.
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-primary"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Email Address or Phone Number"
                  className="h-10 w-full rounded-xl border border-[#F3D6E2] bg-[#FDF7FA] pl-9 pr-3 text-xs text-text placeholder:text-muted focus:border-primary focus:outline-none"
                />
              </div>

              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-primary"
                  aria-hidden="true"
                />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="h-10 w-full rounded-xl border border-[#F3D6E2] bg-[#FDF7FA] pl-9 pr-9 text-xs text-text placeholder:text-muted focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-primary/70 hover:text-primary"
                >
                  {showPassword ? (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-text">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-[#6D173D] accent-[#6D173D]"
                  />
                  <span>Remember Me</span>
                </label>

                <Link
                  href="/forgot-password"
                  className="font-medium text-primary hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>

              <Button
                type="submit"
                size="sm"
                className="h-10 w-full rounded-xl text-xs"
                disabled={loginMutation.isPending}
              >
                <span>
                  {loginMutation.isPending ? "Logging in..." : "Log In"}
                </span>
              </Button>
            </form>

            <div className="my-4 flex items-center gap-2">
              <span className="h-px flex-1 bg-[#F3D6E2]" />
              <span className="text-[10px] text-muted">or continue with</span>
              <span className="h-px flex-1 bg-[#F3D6E2]" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href="/api/auth/oauth/google"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#F3D6E2] bg-white text-[11px] font-medium text-text hover:bg-[#FDF2F6]"
              >
                <Image
                  src="/images/icons/google.png"
                  alt=""
                  width={18}
                  height={18}
                  aria-hidden="true"
                />
                <span>Google</span>
              </a>
              <a
                href="/api/auth/oauth/apple"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#F3D6E2] bg-white text-[11px] font-medium text-text hover:bg-[#FDF2F6]"
              >
                <Image
                  src="/images/icons/apple.png"
                  alt=""
                  width={18}
                  height={18}
                  aria-hidden="true"
                />
                <span>Apple</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop layout */}
      <div className="relative hidden min-h-screen lg:block">
        <div className="pointer-events-none absolute inset-y-0 left-[23%] flex w-[42%] items-end justify-center overflow-hidden">
          <img
            src="/images/banners/login-hero.png"
            alt="Fifiora fashion shopper"
            className="h-[102%] w-auto max-w-none translate-y-2 object-contain object-bottom"
          />
        </div>

        <div className="relative z-10 mx-auto grid min-h-screen max-w-[1440px] grid-cols-12">
          <div className="relative z-20 col-span-4 flex flex-col justify-between px-12 py-10">
            <Link
              href="/"
              aria-label="Go to Fifiora home page"
              className="flex flex-col items-start"
            >
              <svg
                viewBox="0 0 64 64"
                className="h-14 w-14"
                aria-hidden="true"
              >
                <path
                  d="M36 12c8 6 16 16 16 26 0 6-3 11-8 13-4-10-9-19-16-27 2-5 5-9 8-12z"
                  fill="#F48FB1"
                />
                <path
                  d="M22 22c5 4 9 9 12 15-4 1-9 1-13-2-4-3-6-8-6-13 2-1 5-1 7 0z"
                  fill="#F48FB1"
                  opacity="0.85"
                />
                <path
                  d="M18 38c5-1 10-1 15 1-2 4-6 7-11 8-4 0-7-2-9-5 1-2 3-3 5-4z"
                  fill="#E8A9BF"
                  opacity="0.9"
                />
              </svg>

              <span className="mt-2 font-heading text-4xl font-bold leading-none tracking-tight text-primary">
                Fifiora
              </span>
              <span className="mt-1 text-xs font-medium text-primary/80">
                Shop Smart. Live Stylish.
              </span>
            </Link>

            <div className="max-w-[230px] space-y-4 pb-6">
              <h1 className="font-heading text-5xl font-bold leading-[1.02] text-primary">
                Welcome
                <br />
                Back!
              </h1>

              <p className="text-sm text-text/80">
                Log in to continue your shopping journey with Fifiora.
              </p>

              <p className="pt-2 font-heading text-2xl italic leading-tight text-primary">
                Shop Better.
                <br />
                Live Smarter.
              </p>
            </div>
          </div>

          <div className="relative z-20 col-span-5 col-start-8 flex items-center justify-center px-6 py-10">
            <div className="w-full max-w-[470px] rounded-[28px] bg-white p-8 shadow-[0_20px_60px_rgba(109,23,61,0.12)]">
              <div className="flex items-center justify-end text-sm text-muted">
                <span>New to Fifiora?</span>
                <Link
                  href="/register"
                  className="ml-1.5 font-semibold text-primary hover:underline"
                >
                  Create Account
                </Link>
              </div>

              <div className="mt-4 space-y-1">
                <h2 className="font-heading text-3xl font-bold text-primary">
                  Login to Your Account
                </h2>
                <p className="text-sm text-text/75">
                  Enter your details to access your account.
                </p>
              </div>

              {loginMutation.isError && (
                <div className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  Invalid credentials or server unreachable. Please try again.
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-primary"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Email Address or Phone Number"
                    className="h-12 w-full rounded-xl border border-[#F3D6E2] bg-[#FDF7FA] pl-11 pr-3 text-sm text-text placeholder:text-muted focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-primary"
                    aria-hidden="true"
                  />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="h-12 w-full rounded-xl border border-[#F3D6E2] bg-[#FDF7FA] pl-11 pr-11 text-sm text-text placeholder:text-muted focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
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

                <div className="flex items-center justify-between text-sm">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-text">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-[#6D173D] accent-[#6D173D]"
                    />
                    <span>Remember Me</span>
                  </label>

                  <Link
                    href="/forgot-password"
                    className="font-medium text-primary hover:underline"
                  >
                    Forgot Password?
                  </Link>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="h-12 w-full rounded-xl"
                  disabled={loginMutation.isPending}
                >
                  <span>
                    {loginMutation.isPending ? "Logging in..." : "Log In"}
                  </span>
                </Button>
              </form>

              <div className="my-5 flex items-center gap-3">
                <span className="h-px flex-1 bg-[#F3D6E2]" />
                <span className="text-[11px] text-muted">or continue with</span>
                <span className="h-px flex-1 bg-[#F3D6E2]" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <a
                  href="/api/auth/oauth/google"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#F3D6E2] bg-white text-xs font-medium text-text hover:bg-[#FDF2F6]"
                >
                  <Image
                    src="/images/icons/google.png"
                    alt=""
                    width={20}
                    height={20}
                    aria-hidden="true"
                  />
                  <span>Google</span>
                </a>
                <a
                  href="/api/auth/oauth/apple"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#F3D6E2] bg-white text-xs font-medium text-text hover:bg-[#FDF2F6]"
                >
                  <Image
                    src="/images/icons/apple.png"
                    alt=""
                    width={20}
                    height={20}
                    aria-hidden="true"
                  />
                  <span>Apple</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}