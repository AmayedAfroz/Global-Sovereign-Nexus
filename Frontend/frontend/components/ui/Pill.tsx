import clsx from "clsx";
import { ReactNode } from "react";

type Tone = "pulse" | "alert" | "warn" | "online" | "neutral";

const toneMap: Record<Tone, string> = {
  pulse:
    "border-pulse/30 text-pulse [--dot:theme(colors.pulse.DEFAULT)]",
  alert:
    "border-alert/40 text-alert [--dot:theme(colors.alert.DEFAULT)]",
  warn: "border-warn/40 text-warn [--dot:theme(colors.warn.DEFAULT)]",
  online:
    "border-online/30 text-online [--dot:theme(colors.online.DEFAULT)]",
  neutral:
    "border-void-edge text-ink-300 [--dot:theme(colors.ink.400)]",
};

interface PillProps {
  tone?: Tone;
  dot?: boolean;
  pulse?: boolean;
  children: ReactNode;
  className?: string;
}

export function Pill({
  tone = "neutral",
  dot = true,
  pulse = false,
  children,
  className,
}: PillProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 border bg-transparent px-2 py-0.5",
        "font-mono text-[10px] uppercase tracking-widest",
        toneMap[tone],
        className,
      )}
    >
      {dot && (
        <span
          className={clsx(
            "h-1 w-1 rounded-full bg-[var(--dot)]",
            pulse && "animate-pulse-soft",
          )}
        />
      )}
      {children}
    </span>
  );
}
