"use client";

import clsx from "clsx";

interface SliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (next: number) => void;
  label?: string;
  unit?: string;
  ticks?: number[];
}

export function Slider({
  value,
  min,
  max,
  step = 1,
  onChange,
  label,
  unit = "",
  ticks,
}: SliderProps) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="space-y-2">
      {label && (
        <div className="flex items-baseline justify-between">
          <span className="font-display text-[11px] font-semibold uppercase tracking-widestest text-ink-300">
            {label}
          </span>
          <span className="font-mono text-[14px] font-medium text-pulse text-tabular text-glow-pulse">
            {value > 0 ? "+" : ""}
            {value}
            {unit && <span className="ml-1 text-[10px] text-ink-300">{unit}</span>}
          </span>
        </div>
      )}
      <div className="relative h-6">
        {/* track */}
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] bg-void-edge" />
        {/* fill */}
        <div
          className="absolute top-1/2 -translate-y-1/2 h-[2px] bg-gradient-to-r from-pulse-deep via-pulse-dim to-pulse"
          style={{ left: 0, width: `${pct}%` }}
        />
        {/* knob */}
        <div
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3 w-3 rotate-45 border border-pulse bg-void-deep shadow-[0_0_12px_rgba(0,242,254,0.6)]"
          style={{ left: `${pct}%` }}
        />
        {/* native input */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent opacity-0 focus-visible:opacity-0"
        />
      </div>
      {ticks && (
        <div className="flex justify-between font-mono text-[9px] uppercase tracking-wider text-ink-400">
          {ticks.map((t) => (
            <span
              key={t}
              className={clsx(
                "tabular-nums",
                t === value && "text-pulse text-glow-pulse",
              )}
            >
              {t > 0 ? "+" : ""}
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
