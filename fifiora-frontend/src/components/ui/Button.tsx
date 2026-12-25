import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "outline";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none",
          variant === "primary" &&
  "bg-primary text-white hover:bg-primary-dark",
variant === "secondary" &&
  "bg-soft-pink text-text hover:bg-accent/40",
variant === "outline" &&
  "border border-primary text-primary dark:text-accent-bright dark:border-accent-bright hover:bg-soft-pink",
variant === "ghost" && "text-text hover:bg-soft-pink",
          size === "sm" && "h-8 px-4 text-xs",
          size === "md" && "h-10 px-5 text-sm",
          size === "lg" && "h-12 px-6 text-base",
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";