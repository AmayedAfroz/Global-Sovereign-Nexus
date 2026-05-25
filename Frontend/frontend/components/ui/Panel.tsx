import clsx from "clsx";
import { ReactNode } from "react";

interface PanelProps {
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  title?: string;
  trailing?: ReactNode;
  /** When true, panel renders without internal body padding — useful for charts. */
  flush?: boolean;
  /** Highlight panel as the active/selected target — adds a single cyan inner rim. */
  active?: boolean;
}

/**
 * Liquid-glass tactical surface. Translucent, blurred, with an inner top sheen.
 * Header (when present) uses JetBrains Mono uppercase. Body uses uniform p-6
 * unless `flush` is set.
 */
export function Panel({
  children,
  className,
  bodyClassName,
  title,
  trailing,
  flush = false,
  active = false,
}: PanelProps) {
  return (
    <div
      className={clsx(
        "liquid-glass relative",
        active && "shadow-pulse-rim",
        className,
      )}
    >
      {(title || trailing) && (
        <div className="relative z-[1] flex items-center justify-between border-b border-white/5 px-6 py-3">
          {title && (
            <h3 className="font-mono text-[10px] font-medium uppercase tracking-widestest text-ink-300">
              {title}
            </h3>
          )}
          {trailing && (
            <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400">
              {trailing}
            </div>
          )}
        </div>
      )}
      <div className={clsx("relative z-[1]", !flush && "p-6", bodyClassName)}>
        {children}
      </div>
    </div>
  );
}
