"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { register } from "@/services/auth.service";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api-client";

export default function RegisterPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const registerMutation = useMutation({
    mutationFn: register,
    onSuccess: (data) => {
      queryClient.setQueryData(["auth", "me"], data.user);
      // Read the redirect param at callback time (client-only).
      // This avoids useSearchParams() at render time, which breaks
      // static prerendering of /register.
      const params = new URLSearchParams(window.location.search);
      const redirectTo = params.get("redirect") || "/account";
      router.push(redirectTo);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (password !== confirmPassword) {
      setLocalError("Passwords do not match.");
      return;
    }

    registerMutation.mutate({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      password,
    });
  };

  const registerErrorMessage =
    localError ??
    (registerMutation.error instanceof ApiError
      ? registerMutation.error.message
      : registerMutation.isError
        ? "Could not connect to the registration service. Please try again."
        : null);

  return (
    <div className="relative min-h-screen bg-[#FCE4EF] lg:overflow-hidden">
      {/* Mobile layout */}
      <div className="lg:hidden">
        {/* Fixed top brand + image */}
        <div className="fixed inset-x-0 top-0 z-0 flex h-[40vh] flex-col items-center justify-center bg-[#FCE4EF] px-4 pt-4">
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
            className="mt-2 h-[24vh] w-auto max-w-full object-contain object-bottom"
          />
        </div>

        {/* Scrollable form */}
        <div className="relative z-10 mt-[36vh] min-h-[64vh] rounded-t-[28px] bg-[#FCE4EF] px-4 pb-10 pt-4 shadow-[0_-12px_30px_rgba(109,23,61,0.08)]">
          <div className="mx-auto w-full max-w-[420px] rounded-2xl bg-white p-4 shadow-sm sm:p-6">
            <div className="flex items-center justify-end text-[11px] text-muted sm:text-xs">
              <span>Already have an account?</span>
              <Link
                href="/login"
                className="ml-1 inline-flex items-center gap-1 font-semibold text-primary hover:underline"
              >
                <span>Log In</span>
              </Link>
            </div>

            <div className="mt-3 space-y-0.5">
              <h2 className="font-heading text-xl font-bold text-primary sm:text-2xl">
                Create Your Account
              </h2>
              <p className="text-[11px] text-text/75 sm:text-xs">
                Join Fifiora to shop faster and track your orders.
              </p>
            </div>

            {(localError || registerMutation.isError) && (
              <div className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700">
                {registerErrorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-primary"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First Name"
                    className="h-10 w-full rounded-xl border border-[#F3D6E2] bg-[#FDF7FA] pl-9 pr-2 text-xs text-text placeholder:text-muted focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-primary"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Last Name"
                    className="h-10 w-full rounded-xl border border-[#F3D6E2] bg-[#FDF7FA] pl-9 pr-2 text-xs text-text placeholder:text-muted focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-primary"
                  aria-hidden="true"
                />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="h-10 w-full rounded-xl border border-[#F3D6E2] bg-[#FDF7FA] pl-9 pr-3 text-xs text-text placeholder:text-muted focus:border-primary focus:outline-none"
                />
              </div>

              <div className="relative">
                <Phone
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-primary"
                  aria-hidden="true"
                />
                <input
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone Number (optional)"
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
                  autoComplete="new-password"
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

              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-primary"
                  aria-hidden="true"
                />
                <input
                  type={showConfirm ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm Password"
                  className="h-10 w-full rounded-xl border border-[#F3D6E2] bg-[#FDF7FA] pl-9 pr-9 text-xs text-text placeholder:text-muted focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={
                    showConfirm ? "Hide password" : "Show password"
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-primary/70 hover:text-primary"
                >
                  {showConfirm ? (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              <Button
                type="submit"
                size="sm"
                className="h-10 w-full rounded-xl text-xs"
                disabled={registerMutation.isPending}
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {registerMutation.isPending
                    ? "Creating account..."
                    : "Create Account"}
                </span>
              </Button>
            </form>

            <div className="my-4 flex items-center gap-2">
              <span className="h-px flex-1 bg-[#F3D6E2]" />
              <span className="text-[10px] text-muted">or sign up with</span>
              <span className="h-px flex-1 bg-[#F3D6E2]" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href="/api/auth/oauth/google"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#F3D6E2] bg-white text-[11px] font-medium text-text hover:bg-[#FDF2F6]"
              >
                <Image src="/images/icons/google.png" alt="" width={18} height={18} aria-hidden="true" />
                <span>Google</span>
              </a>
              <a
                href="/api/auth/oauth/apple"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#F3D6E2] bg-white text-[11px] font-medium text-text hover:bg-[#FDF2F6]"
              >
                <Image src="/images/icons/apple.png" alt="" width={18} height={18} aria-hidden="true" />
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
                Join
                <br />
                Fifiora!
              </h1>

              <p className="text-sm text-text/80">
                Create an account to enjoy faster checkout, order tracking and
                exclusive deals.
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
                <span>Already have an account?</span>
                <Link
                  href="/login"
                  className="ml-1.5 inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  <span>Log In</span>
                </Link>
              </div>

              <div className="mt-4 space-y-1">
                <h2 className="font-heading text-3xl font-bold text-primary">
                  Create Your Account
                </h2>
                <p className="text-sm text-text/75">
                  Enter your details to start shopping with Fifiora.
                </p>
              </div>

              {(localError || registerMutation.isError) && (
                <div className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {registerErrorMessage}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="relative">
                    <User
                      className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-primary"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="First Name"
                      className="h-12 w-full rounded-xl border border-[#F3D6E2] bg-[#FDF7FA] pl-11 pr-3 text-sm text-text placeholder:text-muted focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div className="relative">
                    <User
                      className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-primary"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Last Name"
                      className="h-12 w-full rounded-xl border border-[#F3D6E2] bg-[#FDF7FA] pl-11 pr-3 text-sm text-text placeholder:text-muted focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-primary"
                    aria-hidden="true"
                  />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address"
                    className="h-12 w-full rounded-xl border border-[#F3D6E2] bg-[#FDF7FA] pl-11 pr-3 text-sm text-text placeholder:text-muted focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="relative">
                  <Phone
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-primary"
                    aria-hidden="true"
                  />
                  <input
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone Number (optional)"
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
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="h-12 w-full rounded-xl border border-[#F3D6E2] bg-[#FDF7FA] pl-11 pr-11 text-sm text-text placeholder:text-muted focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-primary/70 hover:text-primary"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-primary"
                    aria-hidden="true"
                  />
                  <input
                    type={showConfirm ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm Password"
                    className="h-12 w-full rounded-xl border border-[#F3D6E2] bg-[#FDF7FA] pl-11 pr-11 text-sm text-text placeholder:text-muted focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={
                      showConfirm ? "Hide password" : "Show password"
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-primary/70 hover:text-primary"
                  >
                    {showConfirm ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="h-12 w-full rounded-xl"
                  disabled={registerMutation.isPending}
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {registerMutation.isPending
                      ? "Creating account..."
                      : "Create Account"}
                  </span>
                </Button>
              </form>

              <div className="my-5 flex items-center gap-3">
                <span className="h-px flex-1 bg-[#F3D6E2]" />
                <span className="text-[11px] text-muted">or sign up with</span>
                <span className="h-px flex-1 bg-[#F3D6E2]" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <a
                  href="/api/auth/oauth/google"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#F3D6E2] bg-white text-xs font-medium text-text hover:bg-[#FDF2F6]"
                >
                  <Image src="/images/icons/google.png" alt="" width={20} height={20} aria-hidden="true" />
                  <span>Google</span>
                </a>
                <a
                  href="/api/auth/oauth/apple"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#F3D6E2] bg-white text-xs font-medium text-text hover:bg-[#FDF2F6]"
                >
                  <Image src="/images/icons/apple.png" alt="" width={20} height={20} aria-hidden="true" />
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