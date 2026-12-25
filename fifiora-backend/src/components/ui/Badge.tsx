import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "primary" | "accent" | "soft" | "danger";
}

export function Badge({
  className,
  variant = "primary",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none",
        variant === "primary" && "bg-primary text-white",
variant === "accent" && "bg-accent text-primary",
variant === "soft" && "bg-soft-pink text-text",
variant === "danger" && "bg-primary text-white",
        className
      )}
      {...props}
    />
  );
}