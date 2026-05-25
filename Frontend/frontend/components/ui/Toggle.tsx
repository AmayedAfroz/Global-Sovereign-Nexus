"use client";

import clsx from "clsx";

interface ToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint?: string;
  tone?: "pulse" | "alert" | "warn";
  disabled?: boolean;
}

const toneRing: Record<NonNullable<ToggleProps["tone"]>, string> = {
  pulse: "data-[on=true]:bg-pulse/30 data-[on=true]:border-pulse/70",
  alert: "data-[on=true]:bg-alert/30 data-[on=true]:border-alert/70",
  warn: "data-[on=true]:bg-warn/30 data-[on=true]:border-warn/70",
};

const toneKnob: Record<NonNullable<ToggleProps["tone"]>, string> = {
  pulse:
    "data-[on=true]:bg-pulse data-[on=true]:shadow-[0_0_12px_2px_rgba(0,242,254,0.6)]",
  alert:
    "data-[on=true]:bg-alert data-[on=true]:shadow-[0_0_12px_2px_rgba(255,0,60,0.6)]",
  warn:
    "data-[on=true]:bg-warn data-[on=true]:shadow-[0_0_12px_2px_rgba(255,174,0,0.55)]",
};

export function Toggle({
  checked,
  onChange,
  label,
  hint,
  tone = "pulse",
  disabled = false,
}: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      data-on={checked}
      className={clsx(
        "group flex w-full items-center justify-between gap-4 border border-void-edge bg-void-shell/60 px-3.5 py-3 text-left",
        "transition-[background-color,border-color] duration-200 ease-out",
        "hover:border-pulse/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pulse/40",
        "active:translate-y-[1px]",
        "disabled:cursor-not-allowed disabled:opacity-50",
      )}
    >
      <div className="flex flex-col gap-0.5">
        <span className="font-display text-[12px] font-semibold uppercase tracking-widest text-ink-100">
          {label}
        </span>
        {hint && (
          <span className="font-mono text-[10px] uppercase tracking-wider text-ink-300">
            {hint}
          </span>
        )}
      </div>
      <span
        data-on={checked}
        className={clsx(
          "relative flex h-5 w-10 shrink-0 items-center border border-void-edge bg-void-deep transition-colors duration-200",
          toneRing[tone],
        )}
      >
        <span
          data-on={checked}
          className={clsx(
            "absolute left-0.5 h-3.5 w-3.5 bg-ink-400 transition-transform duration-200 ease-out",
            "data-[on=true]:translate-x-[18px]",
            toneKnob[tone],
          )}
        />
      </span>
    </button>
  );
}
