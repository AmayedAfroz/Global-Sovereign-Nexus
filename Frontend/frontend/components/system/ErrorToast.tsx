"use client";

import { useEffect } from "react";
import { useSystemStore } from "@/store/useSystemStore";

export function ErrorToast() {
  const errorMessage = useSystemStore((s) => s.errorMessage);
  const dismissError = useSystemStore((s) => s.dismissError);

  useEffect(() => {
    if (!errorMessage) return;
    const id = window.setTimeout(dismissError, 5000);
    return () => window.clearTimeout(id);
  }, [errorMessage, dismissError]);

  if (!errorMessage) return null;

  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-40 max-w-sm">
      <div
        role="status"
        className="hud-corners pointer-events-auto border border-warn/60 bg-void-shell/95 px-4 py-3 shadow-[0_0_24px_-6px_rgba(255,174,0,0.45)] animate-fade-up"
      >
        <div className="font-mono text-[9px] uppercase tracking-widestest text-warn">
          // SYSTEM ANOMALY
        </div>
        <p className="mt-1 font-display text-[13px] uppercase tracking-wider text-ink-50">
          {errorMessage}
        </p>
        <button
          type="button"
          onClick={dismissError}
          className="mt-2 font-mono text-[10px] uppercase tracking-widest text-ink-300 hover:text-pulse focus-visible:outline-none focus-visible:text-pulse"
        >
          dismiss →
        </button>
      </div>
    </div>
  );
}
