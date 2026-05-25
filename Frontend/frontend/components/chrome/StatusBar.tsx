"use client";

import { useEffect, useState } from "react";
import { useSystemStore } from "@/store/useSystemStore";
import { useViewStore } from "@/store/useViewStore";

const SECTION_CRUMB: Record<string, string> = {
  nexus:       "01 · COMMAND NEXUS",
  wargame:     "02 · WARGAME",
  neural:      "03 · NEURAL FACE-OFF",
  intercept:   "04 · INTERCEPT",
  dropzone:    "05 · FORENSICS DROPZONE",
  diagnostics: "06 · DIAGNOSTICS",
};

// ── PKT clock using Intl.DateTimeFormat — the ONLY correct approach ──────────
const PKT_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Karachi",
  hour:     "2-digit",
  minute:   "2-digit",
  second:   "2-digit",
  hour12:   false,
});

function getPKT(): { hms: string; pulse: boolean } {
  const parts = PKT_FORMATTER.formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  const hms = `${get("hour")}:${get("minute")}:${get("second")}`;
  const sec = parseInt(get("second"), 10);
  return { hms, pulse: sec % 2 === 0 };
}

export function StatusBar() {
  const { section } = useViewStore();
  const isSidebarOpen = useSystemStore((s) => s.isSidebarOpen);
  const toggleSidebar = useSystemStore((s) => s.toggleSidebar);

  const [clock, setClock] = useState(getPKT);

  useEffect(() => {
    const id = window.setInterval(() => setClock(getPKT()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <header
      className="liquid-glass-rail relative z-10 flex h-12 items-center justify-between border-b border-void-edge px-6"
      style={{
        boxShadow: "0 1px 0 0 rgba(0,242,254,0.12), 0 2px 20px 0 rgba(0,0,0,0.4)",
      }}
    >
      {/* Scanning bottom-glow gradient */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, #00f2fe 30%, #7df9c2 50%, #00f2fe 70%, transparent 100%)",
          backgroundSize: "200% 100%",
          animation: "headerScan 4s linear infinite",
          opacity: 0.35,
        }}
      />

      {/* ── Left: hamburger + tactical breadcrumb badge ── */}
      <div className="flex items-center gap-4">
        {/* Hamburger */}
        <button
          onClick={toggleSidebar}
          aria-label="Toggle sidebar"
          className="group flex h-6 w-6 flex-col items-center justify-center gap-[3px] opacity-60 hover:opacity-100 transition-opacity outline-none"
        >
          <div className={`h-[2px] w-4 bg-pulse transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${isSidebarOpen ? "translate-y-[5px] -rotate-45" : ""}`} />
          <div className={`h-[2px] w-4 bg-pulse transition-opacity duration-300 ${isSidebarOpen ? "opacity-0" : ""}`} />
          <div className={`h-[2px] w-4 bg-pulse transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${isSidebarOpen ? "-translate-y-[5px] rotate-45" : ""}`} />
        </button>

        {/* ── Tactical breadcrumb badge ── */}
        <div
          className="flex items-center gap-2 border border-pulse/20 px-3 py-1"
          style={{
            background: "rgba(0,242,254,0.04)",
            boxShadow: "0 0 12px rgba(0,242,254,0.06), inset 0 0 8px rgba(0,242,254,0.02)",
          }}
        >
          {/* Left accent bracket */}
          <span className="font-mono text-[10px] text-pulse/50 select-none">//</span>
          {/* Animated pulse dot */}
          <span
            className="h-1 w-1 rounded-full bg-pulse transition-opacity duration-300"
            style={{ opacity: clock.pulse ? 1 : 0.3 }}
          />
          {/* Section label */}
          <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-ink-200">
            {SECTION_CRUMB[section]}
          </span>
          {/* Right accent */}
          <span className="font-mono text-[10px] text-pulse/30 select-none">▸</span>
        </div>
      </div>

      {/* ── Right: PKT Chronometer ── */}
      <div className="flex items-center gap-3">
        <div
          className="flex items-center gap-2 border border-void-edge px-3 py-1 font-mono text-[10px] uppercase tracking-widest"
          style={{ background: "rgba(255,255,255,0.02)" }}
        >
          <span className="text-ink-400">PKT</span>
          <span
            className="h-1.5 w-1.5 rounded-full bg-live transition-opacity duration-500"
            style={{ opacity: clock.pulse ? 1 : 0.25 }}
          />
          <span
            className="tabular-nums text-ink-50"
            style={{
              textShadow: clock.pulse ? "0 0 10px rgba(125,249,194,0.7)" : "none",
              transition: "text-shadow 0.5s ease",
            }}
          >
            {clock.hms}
          </span>
        </div>
      </div>

      <style>{`
        @keyframes headerScan {
          0%   { background-position: 100% 0; }
          100% { background-position: -100% 0; }
        }
      `}</style>
    </header>
  );
}
