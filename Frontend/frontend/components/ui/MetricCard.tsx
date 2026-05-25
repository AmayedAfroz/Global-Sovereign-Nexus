import clsx from "clsx";
import { ReactNode } from "react";

type MetricStatus = "online" | "pulse" | "warn" | "alert" | "neutral";

interface MetricCardProps {
  label: string;
  value: string;
  hint?: string;
  status?: MetricStatus;
  statusLabel?: string;
  className?: string;
  trailing?: ReactNode;
}

const STATUS_DOT: Record<MetricStatus, string> = {
  online: "bg-online",
  pulse: "bg-pulse",
  warn: "bg-warn",
  alert: "bg-alert",
  neutral: "bg-ink-400",
};

const STATUS_TEXT: Record<MetricStatus, string> = {
  online: "text-online",
  pulse: "text-pulse",
  warn: "text-warn",
  alert: "text-alert",
  neutral: "text-ink-300",
};

/**
 * Tactical metric tile. Uniform p-6, 1px void.edge border, mono typography.
 * Label (top) and hint (bottom) sit at ink-400. Value is bright (ink-50).
 * The status dot is the only chromatic accent.
 */
export function MetricCard({
  label,
  value,
  hint,
  status = "neutral",
  statusLabel,
  className,
  trailing,
}: MetricCardProps) {
  return (
    <div
      className={clsx(
        "liquid-glass relative flex flex-col gap-4 p-6",
        className,
      )}
    >
      <div className="relative z-[1] flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-widestest text-ink-400">
          {label}
        </span>
        {trailing ?? (
          <span
            className={clsx(
              "flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest",
              STATUS_TEXT[status],
            )}
          >
            <span
              className={clsx(
                "h-1.5 w-1.5 rounded-full",
                STATUS_DOT[status],
              )}
            />
            {statusLabel ?? status.toUpperCase()}
          </span>
        )}
      </div>

      <div className="relative z-[1] font-mono text-[22px] font-medium uppercase tracking-wider text-ink-50 tabular-nums">
        {value}
      </div>

      {hint && (
        <div className="relative z-[1] font-mono text-[10px] uppercase tracking-widest text-ink-400">
          {hint}
        </div>
      )}
    </div>
  );
}
