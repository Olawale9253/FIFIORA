"use client";

import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

const SLIDES = [
  {
    eyebrow: "New Collection",
    titleLine1: "Elevate Your",
    titleLine2: "Style",
    subtitle: "Trendy. Affordable. For Everyone.",
    ctaLabel: "Shop Collection",
    ctaHref: ROUTES.products,
    image: "/images/banners/hero.png",
  },
  {
    eyebrow: "Footwear & Watches",
    titleLine1: "Step Into",
    titleLine2: "Confidence",
    subtitle: "Sneakers, clogs, smartwatches and everyday essentials.",
    ctaLabel: "Shop Footwear",
    ctaHref: ROUTES.products,
    image: "/images/banners/hero-2.png",
  },
  {
    eyebrow: "Bags & Accessories",
    titleLine1: "Define Your",
    titleLine2: "Look",
    subtitle: "Handbags, caps, sunglasses and finishing touches.",
    ctaLabel: "Shop Accessories",
    ctaHref: ROUTES.products,
    image: "/images/banners/hero-3.png",
  },
];

export function HeroBanner() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const prev = () =>
    setIndex((i) => (i - 1 + SLIDES.length) % SLIDES.length);
  const next = () => setIndex((i) => (i + 1) % SLIDES.length);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % SLIDES.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [paused]);

  return (
    <section
      aria-label="Featured collection"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#F7C6D9] via-[#F9DCE8] to-[#F3B6CE]"
    >
      <div
        className="flex transition-transform duration-700 ease-in-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {SLIDES.map((slide, i) => (
          <div
            key={i}
            className="w-full shrink-0 px-4 pt-5 pb-10 sm:px-10 sm:pt-10"
            aria-hidden={i !== index}
          >
            <div className="grid grid-cols-2 items-center gap-3 sm:gap-6">
              <div className="space-y-1.5 sm:space-y-2.5">
                <span className="inline-flex rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-medium text-primary sm:px-3 sm:py-1 sm:text-xs">
                  {slide.eyebrow}
                </span>
                <h1 className="font-heading text-xl font-bold leading-tight text-text sm:text-4xl lg:text-5xl">
                  {slide.titleLine1}{" "}
                  <span className="block italic text-primary">
                    {slide.titleLine2}
                  </span>
                </h1>
                <p className="text-[11px] leading-snug text-text/80 sm:text-sm lg:text-base">
                  {slide.subtitle}
                </p>
                <div className="pt-1.5">
                  <Link
  href={slide.ctaHref}
  className="inline-flex items-center rounded-full bg-primary px-3.5 py-2 text-[11px] font-medium text-white hover:bg-primary-dark sm:px-6 sm:py-3 sm:text-sm"
>
  <span>{slide.ctaLabel}</span>
</Link>
                </div>
              </div>

              {slide.image && (
                <div className="relative flex h-32 w-full items-center justify-center sm:h-56 lg:h-72">
                  <Image
                    src={slide.image}
                    alt={`${slide.titleLine1} ${slide.titleLine2}`}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 600px"
                    priority={i === 0}
                    className="max-h-full w-auto max-w-full object-contain object-center"
                  />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={prev}
        aria-label="Previous slide"
        className="absolute left-2 top-1/2 z-20 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-primary shadow sm:flex sm:h-9 sm:w-9"
      >
        <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={next}
        aria-label="Next slide"
        className="absolute right-2 top-1/2 z-20 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-primary shadow sm:flex sm:h-9 sm:w-9"
      >
        <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
      </button>

      <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 sm:bottom-4">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Go to slide ${i + 1}`}
            className={cn(
              "h-1.5 rounded-full transition-all",
              i === index ? "w-5 bg-primary" : "w-1.5 bg-primary/30"
            )}
          />
        ))}
      </div>
    </section>
  );
}