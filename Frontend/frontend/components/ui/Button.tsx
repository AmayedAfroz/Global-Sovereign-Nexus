"use client";

import clsx from "clsx";
import { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "ghost" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  leading?: ReactNode;
}

const variantMap: Record<Variant, string> = {
  primary: "liquid-glass-btn-primary text-pulse",
  ghost: "liquid-glass-btn text-ink-200 hover:text-ink-50",
  danger: "liquid-glass-btn-danger text-alert",
};

export function Button({
  children,
  variant = "primary",
  loading = false,
  leading,
  className,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={clsx(
        "group relative inline-flex items-center justify-center gap-2 px-4 py-2",
        "font-mono text-[11px] font-medium uppercase tracking-widest",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-pulse/50",
        "disabled:cursor-not-allowed disabled:opacity-40",
        "transition-all duration-200 hover:scale-[1.02] hover:bg-pulse/10 active:scale-[0.98]",
        variantMap[variant],
        className,
      )}
    >
      {loading ? (
        <span className="h-3 w-3 animate-sweep-orbit border border-current border-r-transparent rounded-full" />
      ) : (
        leading
      )}
      <span className="relative z-[1]">{children}</span>
    </button>
  );
}
