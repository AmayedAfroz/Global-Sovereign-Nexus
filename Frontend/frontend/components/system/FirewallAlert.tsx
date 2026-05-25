"use client";

import { Button } from "@/components/ui/Button";
import { TriangleAlertIcon } from "@/components/icons";
import { useSystemStore } from "@/store/useSystemStore";

export function FirewallAlert() {
  const firewallAlert = useSystemStore((s) => s.firewallAlert);
  const dismissFirewall = useSystemStore((s) => s.dismissFirewall);

  if (!firewallAlert) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="firewall-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-alert/15 backdrop-blur-sm"
    >
      {/* Pulse rings */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-1/2 h-[80vmin] w-[80vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border border-alert animate-alert-pulse-ring" />
        <div
          className="absolute left-1/2 top-1/2 h-[80vmin] w-[80vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border border-alert animate-alert-pulse-ring"
          style={{ animationDelay: "0.45s" }}
        />
      </div>

      {/* Static scanlines on top of everything */}
      <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(to_bottom,rgba(255,0,60,0.06)_0px,rgba(255,0,60,0.06)_2px,transparent_2px,transparent_4px)] mix-blend-screen" />

      <div className="hud-corners relative max-w-[780px] border border-alert/70 bg-void-deep/90 px-12 py-10 shadow-alert-glow">
        <div className="mb-4 flex items-center gap-3">
          <TriangleAlertIcon className="h-7 w-7 text-alert animate-alert-flash" />
          <span className="font-mono text-[10px] uppercase tracking-widestest text-alert/80">
            // ZERO-DAY FIREWALL // 403_INTERCEPT
          </span>
        </div>

        <h2
          id="firewall-title"
          className="font-display text-[34px] font-bold uppercase leading-[1.05] tracking-wider text-alert text-glow-alert animate-alert-flash"
        >
          ⚠ Rogue Transmission Detected
        </h2>
        <p className="mt-3 font-display text-[18px] uppercase tracking-wider text-ink-50">
          Anomalous RF signature.{" "}
          <span className="text-alert">Halting neural pipeline.</span>
        </p>

        <div className="mt-6 border border-alert/30 bg-alert/5 px-4 py-3 font-mono text-[11px] uppercase tracking-wider text-ink-200">
          <span className="text-alert">FIREWALL_RESPONSE&gt;</span>{" "}
          {firewallAlert}
        </div>

        <div className="mt-7 flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-widestest text-ink-400">
            Quarantine engaged · operator review required
          </span>
          <Button variant="danger" onClick={dismissFirewall}>
            Acknowledge & Reset
          </Button>
        </div>
      </div>
    </div>
  );
}
