"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, CheckCircle2, AlertCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { requestPasswordReset } from "@/services/auth.service";
import { useMutation } from "@tanstack/react-query";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const resetMutation = useMutation({
    mutationFn: requestPasswordReset,
    onSuccess: () => {
      setSent(true);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    resetMutation.mutate(email.trim());
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#FCE4EF] px-4 py-10">
      {/* Decorative shapes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#F48FB1]/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-24 h-80 w-80 rounded-full bg-[#6D173D]/10 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-[460px] rounded-[28px] bg-white p-6 shadow-[0_20px_60px_rgba(109,23,61,0.12)] sm:p-9">
        {/* Brand mark */}
        <div className="flex flex-col items-center text-center">
          <svg
            viewBox="0 0 64 64"
            className="h-12 w-12"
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

          <span className="mt-2 font-heading text-2xl font-bold tracking-tight text-primary">
            Fifiora
          </span>
          <span className="mt-0.5 text-[11px] font-medium text-primary/80">
            Shop Smart. Live Stylish.
          </span>
        </div>

        {/* Heading */}
        <div className="mt-7 text-center">
          <h1 className="font-heading text-2xl font-bold text-primary sm:text-3xl">
            Forgot Password?
          </h1>
          <p className="mt-1.5 text-xs text-text/75 sm:text-sm">
            Enter the email address linked to your Fifiora account and we will
            send you instructions to reset your password.
          </p>
        </div>

        {/* Success State */}
        {sent && !resetMutation.isError ? (
          <div className="mt-6 space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-soft-pink text-primary">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-text">
                Reset link sent
              </p>
              <p className="text-xs text-muted">
                If an account exists for{" "}
                <span className="font-medium text-primary">{email}</span>, you
                will receive an email with password reset instructions.
              </p>
            </div>

            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-white hover:bg-primary-dark"
            >
              {/* <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> */}
              <span>Back to Log In</span>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {resetMutation.isError && (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Could not send reset instructions. Check the email and try
                  again.
                </span>
              </div>
            )}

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

            <Button
              type="submit"
              size="lg"
              className="h-12 w-full rounded-xl"
              disabled={resetMutation.isPending}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>
                {resetMutation.isPending
                  ? "Sending instructions..."
                  : "Send Reset Instructions"}
              </span>
            </Button>

            <div className="flex items-center justify-center pt-1">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                {/* <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> */}
                <span>Back to Log In</span>
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}