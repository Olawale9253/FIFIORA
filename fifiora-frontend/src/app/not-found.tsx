"use client";

import Link from "next/link";
import { Home, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ROUTES } from "@/constants/routes";

export default function NotFoundPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#FCE4EF] px-5 py-12">
      {/* Decorative background shapes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#F48FB1]/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-24 h-80 w-80 rounded-full bg-[#6D173D]/10 blur-3xl"
      />

      <div className="relative z-10 mx-auto w-full max-w-[560px] rounded-[28px] bg-white p-8 text-center shadow-[0_20px_60px_rgba(109,23,61,0.12)] sm:p-12">
        {/* Brand mark */}
        <div className="mx-auto flex flex-col items-center">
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

          <span className="mt-2 font-heading text-3xl font-bold tracking-tight text-primary">
            Fifiora
          </span>
          <span className="mt-0.5 text-[11px] font-medium text-primary/80">
            Shop Smart. Live Stylish.
          </span>
        </div>

        {/* 404 number */}
        <p className="mt-8 font-heading text-7xl font-bold leading-none text-primary sm:text-8xl">
          404
        </p>

        <h1 className="mt-4 font-heading text-2xl font-bold text-text sm:text-3xl">
          Page Not Found
        </h1>

        <p className="mx-auto mt-2 max-w-sm text-xs text-muted sm:text-sm">
          The page you are looking for does not exist, was moved, or is
          temporarily unavailable.
        </p>

        {/* Actions */}
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href={ROUTES.home}>
            <Button size="lg" className="w-full sm:w-auto">
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>Back to Discover</span>
            </Button>
          </Link>

          <Link href={ROUTES.products}>
            <Button
              variant="outline"
              size="lg"
              className="w-full sm:w-auto"
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              <span>Browse Products</span>
            </Button>
          </Link>
        </div>

        <div className="mt-6">
          <Link
            href={ROUTES.support}
            className="text-xs font-medium text-primary hover:underline"
          >
            Need help? Contact Support
          </Link>
        </div>
      </div>
    </div>
  );
}