"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useRef } from "react";
import { getSystemHealth } from "@/lib/api";
import { SystemHealth, SignalMatrix } from "@/types/api";
import { Panel } from "@/components/ui/Panel";
import { MetricCard } from "@/components/ui/MetricCard";
import { Button } from "@/components/ui/Button";
import { useSystemStore } from "@/store/useSystemStore";
import { useViewStore } from "@/store/useViewStore";

const TacticalGlobe3D = dynamic(
  () =>
    import("@/components/three/TacticalGlobe3D").then(
      (m) => m.TacticalGlobe3D,
    ),
  { ssr: false, loading: () => <CanvasFallback /> },
);

import { IQRadarChart } from "@/components/ui/IQRadarChart";

const NeuralPhaseConstellation3D = dynamic(
  () =>
    import("@/components/three/NeuralPhaseConstellation3D").then(
      (m) => m.NeuralPhaseConstellation3D,
    ),
  { ssr: false, loading: () => <CanvasFallback /> },
);

import { ScrambleText } from "@/components/ui/ScrambleText";

type Status = "online" | "pulse" | "warn" | "alert" | "neutral";

export function CommandNexus() {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [processCount, setProcessCount] = useState(0);

  const acquireSignal = useSystemStore((s) => s.acquireSignal);
  const executeInference = useSystemStore((s) => s.executeInference);
  const currentSnr = useSystemStore((s) => s.currentSnr);
  const isAcquiring = useSystemStore((s) => s.isAcquiring);
  const isInferring = useSystemStore((s) => s.isInferring);
  const lastInference = useSystemStore((s) => s.lastInference);
  const engagementCount = useSystemStore((s) => s.engagementCount);
  const engagementHistory = useSystemStore((s) => s.engagementHistory);
  const currentSignal = useSystemStore((s) => s.currentSignal);
  const currentModulation = useSystemStore((s) => s.currentModulation);
  const signalSource = useSystemStore((s) => s.signalSource);
  const applyJammer = useSystemStore((s) => s.applyJammer);
  const firewallAlert = useSystemStore((s) => s.firewallAlert);
  const setSection = useViewStore((s) => s.setSection);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getSystemHealth()
      .then((h) => !cancelled && setHealth(h))
      .catch((e) =>
        !cancelled && setError(e instanceof Error ? e.message : "OFFLINE"),
      )
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (isInferring || isAcquiring) {
      setProcessCount((p) => p + 1);
    }
  }, [isInferring, isAcquiring]);

  const statusFor = (key: "engines" | "hw" | "vault"): Status => {
    if (error) return "alert";
    if (loading) return "neutral";
    if (key === "hw") return health?.hardware === "CUDA" ? "online" : "warn";
    return "online";
  };

  const statusLabelFor = (): string => {
    if (error) return "OFFLINE";
    if (loading) return "PROBE";
    return "ONLINE";
  };

  const cards = [
    {
      label: "Neural Engines",
      key: "engines" as const,
      value: "RESNET vs CNN vs HYBRID",
      hint: health ? "TRIPLE-CORE READY" : "AWAITING UPLINK",
    },
    {
      label: "Compute Hardware",
      key: "hw" as const,
      value: "GPU: CUDA | MEMORY: ALLOCATED",
      hint: health?.hardware === "CUDA" ? "VRAM ACCELERATED" : "CPU FALLBACK",
    },
    {
      label: "Data Vault",
      key: "vault" as const,
      value: "VECTORS: 220,000",
      hint: "RML2016.10A LOADED",
    },
  ];

  const topPrediction = lastInference?.advanced_resnet.prediction ?? null;
  const topConfidence = lastInference?.advanced_resnet.confidence ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-widestest text-ink-400">
            Section 01 / Command Nexus
          </div>
          <h1 className="mt-1 font-display text-[32px] font-semibold uppercase tracking-wider text-ink-50">
            System Overview
          </h1>
        </div>
        <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400 flex items-center gap-4">
          <span className="text-pulse">ACTIVE SCANS: {processCount.toString().padStart(4, "0")}</span>
          <span>{error ? "UPLINK LOST" : loading ? "PROBING" : "ALL CORES NOMINAL"}</span>
        </div>
      </div>

      {/* Split Hero Viewport — Macro Left, Micro Right */}
      <div className="grid grid-cols-2 gap-6">
        <Panel
          title="Macro: Geospatial Source"
          trailing={
            <span className="tabular-nums">
              SNR {currentSnr > 0 ? "+" : ""}
              {currentSnr} dB
            </span>
          }
          flush
        >
          <div className="relative h-[420px] w-full overflow-hidden">
            <TacticalGlobe3D
              signal={currentSignal}
              confidence={topConfidence}
              jammer={applyJammer}
              firewall={Boolean(firewallAlert)}
              inferring={isInferring}
              isAcquiring={isAcquiring}
              prediction={topPrediction}
            />

            {/* Action overlay — bottom right */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-end gap-2 p-5">
              <div className="pointer-events-auto flex gap-2">
                <Button
                  loading={isAcquiring}
                  onClick={async () => {
                    const RML_SNR_VALUES = [-20, -18, -16, -14, -12, -10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18];
                    const randomSnr = RML_SNR_VALUES[Math.floor(Math.random() * RML_SNR_VALUES.length)];

                    // Explicit async chain fixes the Zustand race condition
                    await acquireSignal(randomSnr);
                    await new Promise(resolve => setTimeout(resolve, 500)); // 500ms safety buffer
                    await executeInference();
                  }}
                  className={isAcquiring ? "ring-1 ring-pulse animate-pulse-soft" : ""}
                >
                  Initiate Sweep
                </Button>
              </div>
            </div>
          </div>
        </Panel>

        <Panel title="Micro: Live I/Q Radar" flush>
          <div className="relative h-[420px] w-full overflow-hidden">
            <MicroPanel
              signal={currentSignal}
              isAcquiring={isAcquiring}
              isInferring={isInferring}
            />
          </div>
        </Panel>
      </div>

      {/* Active Intercept Telemetry HUD */}
      <div className="flex items-center gap-8 border border-pulse/30 bg-pulse/5 px-6 py-4 font-mono text-[10px] uppercase tracking-widest backdrop-blur-md shadow-[0_0_15px_rgba(0,242,254,0.1)]">
        <div className="flex items-center gap-3 border-r border-void-edge pr-8">
          <span className="text-pulse animate-pulse-soft">▰</span>
          <span className="text-pulse font-bold tracking-widestest">TELEMETRY LOCK</span>
        </div>
        <div className="flex items-center gap-12">
          <div className="flex items-baseline gap-2">
            <span className="text-ink-400">MOD</span>
            <span className={currentModulation ? "text-live font-bold" : "text-ink-400"}>
              <ScrambleText text={currentModulation ?? "—"} scrambling={isAcquiring} scrambleDuration={5000} />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-ink-400">SNR</span>
            <span className="tabular-nums text-ink-50 font-bold">
              <ScrambleText text={currentSignal ? `${currentSnr > 0 ? "+" : ""}${currentSnr} dB` : "—"} scrambling={isAcquiring} scrambleDuration={5000} />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-ink-400">SRC</span>
            <span className="text-ink-50 font-bold">
              <ScrambleText text={currentSignal ? signalSource.toUpperCase() : "STANDBY"} scrambling={isAcquiring} scrambleDuration={5000} />
            </span>
          </div>
          <div className="flex items-baseline gap-2 border-l border-void-edge pl-8">
            <span className="text-ink-400">ENGINE</span>
            <span className="text-pulse font-bold">
              <ScrambleText text="ADVANCED RESNET" scrambling={isAcquiring} scrambleDuration={5000} />
            </span>
          </div>
        </div>
      </div>

      {/* Status metrics */}
      <div className="grid grid-cols-3 gap-4">
        {cards.map((c, i) => (
          <KineticCard
            key={c.key}
            label={c.label}
            value={loading ? "LINKING…" : c.value}
            hint={c.hint}
            status={statusFor(c.key)}
            statusLabel={statusLabelFor()}
            delay={i * 60}
          >
            {c.key === "hw" && !loading && !error && <HardwareLoad />}
          </KineticCard>
        ))}
      </div>

      {/* Last engagement summary */}
      <Panel
        title={
          lastInference
            ? `Last Engagement — #${String(engagementCount).padStart(3, "0")}`
            : "Last Engagement"
        }
      >
        <div className="space-y-5">
          {engagementHistory && engagementHistory.length > 0 ? (
            <div className="flex flex-col gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {engagementHistory.map((entry, idx) => {
                const engNum = engagementCount - idx;
                const truth = entry.true_modulation || "UNKNOWN";
                return (
                  <div key={idx} className="font-mono text-[12px] uppercase tracking-wider text-ink-300 bg-pulse/5 p-4 border border-pulse/30">
                    <div className="text-pulse font-bold mb-2">[ ENGAGEMENT #{String(engNum).padStart(3, "0")} ]</div>
                    <div className="grid grid-cols-[140px_1fr] gap-2">
                      <span className="text-ink-400">› GROUND TRUTH :</span>
                      <span className="text-ink-50">
                        [ {truth.padEnd(8)} ]
                      </span>
                      
                      <span className="text-ink-400">› CNN ENGINE   :</span>
                      <span className="text-ink-50">
                        [ {entry.baseline_cnn.prediction.padEnd(8)} ] 
                        {entry.baseline_cnn.prediction === truth ? (
                          <span className="text-pulse ml-2 font-bold">✓ MATCH</span>
                        ) : (
                          <span className="text-alert ml-2 font-bold">✗ MISMATCH</span>
                        )}
                      </span>
                      
                      <span className="text-ink-400">› RESNET ENGINE:</span>
                      <span className="text-ink-50">
                        [ {entry.advanced_resnet.prediction.padEnd(8)} ] 
                        {entry.advanced_resnet.prediction === truth ? (
                          <span className="text-pulse ml-2 font-bold">✓ MATCH</span>
                        ) : (
                          <span className="text-alert ml-2 font-bold">✗ MISMATCH</span>
                        )}
                      </span>
                      
                      <span className="text-ink-400">› HYBRID ENGINE:</span>
                      <span className="text-ink-50">
                        [ {entry.apex_hybrid.prediction.padEnd(8)} ] 
                        {entry.apex_hybrid.prediction === truth ? (
                          <span className="text-pulse ml-2 font-bold">✓ MATCH</span>
                        ) : (
                          <span className="text-alert ml-2 font-bold">✗ MISMATCH</span>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-start gap-2 py-4">
              <div className="font-mono text-[10px] uppercase tracking-widestest text-ink-400">
                No engagement on record
              </div>
              <p className="max-w-[480px] font-mono text-[12px] uppercase tracking-wider text-ink-300">
                Initiate a sweep — inference runs automatically and populates
                this matrix.
              </p>
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}



function KineticCard({
  label,
  value,
  hint,
  status,
  statusLabel,
  delay,
  children,
}: {
  label: string;
  value: string;
  hint?: string;
  status: Status;
  statusLabel: string;
  delay: number;
  children?: React.ReactNode;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [spotlight, setSpotlight] = useState({ x: 0, y: 0 });

  const STATUS_DOT: Record<Status, string> = {
    online: "bg-online", pulse: "bg-pulse", warn: "bg-warn", alert: "bg-alert", neutral: "bg-ink-400",
  };
  const STATUS_TEXT: Record<Status, string> = {
    online: "text-online", pulse: "text-pulse", warn: "text-warn", alert: "text-alert", neutral: "text-ink-300",
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    // Tilt: max ±12 degrees
    const rotY = ((e.clientX - cx) / (rect.width / 2)) * 12;
    const rotX = -((e.clientY - cy) / (rect.height / 2)) * 10;
    setTilt({ x: rotX, y: rotY });
    setSpotlight({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setTilt({ x: 0, y: 0 });
  };

  return (
    <div
      className="animate-fade-up"
      style={{
        animationDelay: `${delay}ms`,
        perspective: "800px",
      }}
    >
      <div
        ref={cardRef}
        className="group relative overflow-hidden rounded-[1px] liquid-glass p-6 cursor-default"
        style={{
          transform: isHovering
            ? `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale(1.03)`
            : "rotateX(0deg) rotateY(0deg) scale(1)",
          transition: isHovering
            ? "transform 0.1s ease-out, box-shadow 0.3s ease, border-color 0.3s ease"
            : "transform 0.5s cubic-bezier(0.16,1,0.3,1), box-shadow 0.4s ease, border-color 0.4s ease",
          boxShadow: isHovering
            ? "0 0 0 1px #00f2fe, 0 0 30px rgba(0,242,254,0.4), 0 20px 40px rgba(0,0,0,0.5)"
            : "0 0 20px rgba(0,242,254,0.06)",
          // Ambient breathing — CSS animation via style
          animation: `breathe ${3 + delay * 0.002}s ease-in-out infinite`,
        }}
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={handleMouseLeave}
      >
        {/* Cursor spotlight */}
        <div
          className="pointer-events-none absolute -inset-px z-0 transition-opacity duration-300"
          style={{
            opacity: isHovering ? 1 : 0,
            background: `radial-gradient(180px circle at ${spotlight.x}px ${spotlight.y}px, rgba(0,242,254,0.18), transparent 100%)`,
          }}
        />
        {/* Shine edge — top highlight */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px z-0 transition-opacity duration-300"
          style={{
            opacity: isHovering ? 1 : 0.2,
            background: "linear-gradient(90deg, transparent, rgba(0,242,254,0.6), transparent)",
          }}
        />

        <div className="relative z-10 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-widestest text-ink-400">{label}</span>
            <span className={`flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest ${STATUS_TEXT[status]}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status]}`} />
              {statusLabel}
            </span>
          </div>
          <div className="font-mono text-[16px] font-bold uppercase tracking-wider text-ink-50 tabular-nums">
            {value}
          </div>
          {hint && (
            <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400 group-hover:text-pulse transition-colors">
              {hint}
            </div>
          )}
        </div>
        {children}
      </div>
      <style>{`
        @keyframes breathe {
          0%, 100% { box-shadow: 0 0 12px rgba(0,242,254,0.04); }
          50%       { box-shadow: 0 0 24px rgba(0,242,254,0.12); }
        }
      `}</style>
    </div>
  );
}

// ─── MicroPanel: Cinematic Waveform ⟺ Plotly I/Q Radar ──────────────────────
// Both layers are always mounted (keeps WebGL context alive, Plotly ready).
// Visibility is toggled via opacity + pointer-events for smooth crossfading.
function MicroPanel({
  signal,
  isAcquiring,
  isInferring,
}: {
  signal: SignalMatrix | null;
  isAcquiring: boolean;
  isInferring: boolean;
}) {
  const showWaveform = isAcquiring || isInferring;

  return (
    <div className="relative h-full w-full">
      {/* ── Cinematic Waveform — visible during sweep ── */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: showWaveform ? 1 : 0,
          pointerEvents: showWaveform ? "auto" : "none",
        }}
      >
        <NeuralPhaseConstellation3D
          signal={signal}
          isAcquiring={isAcquiring}
          inferring={isInferring}
        />
      </div>

      {/* ── Plotly I/Q Radar — visible when idle or resolved ── */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: showWaveform ? 0 : 1,
          pointerEvents: showWaveform ? "none" : "auto",
        }}
      >
        <IQRadarChart
          signal={signal}
          isAcquiring={isAcquiring}
        />
      </div>
    </div>
  );
}

function CanvasFallback() {

  return (
    <div className="grid h-full w-full place-items-center font-mono text-[10px] uppercase tracking-widestest text-ink-400">
      <span className="animate-pulse-soft">▰ INITIALIZING WEBGL VIEWPORT</span>
    </div>
  );
}

function HardwareLoad() {
  const [load, setLoad] = useState(45);
  useEffect(() => {
    const id = setInterval(() => {
      setLoad(40 + Math.floor(Math.random() * 20));
    }, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="absolute bottom-0 left-0 right-0 h-1 bg-void-edge z-10">
      <div
        className="h-full bg-pulse transition-all duration-500 ease-out"
        style={{ width: `${load}%` }}
      />
    </div>
  );
}
