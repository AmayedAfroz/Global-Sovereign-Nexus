"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { Panel } from "@/components/ui/Panel";
import { Pill } from "@/components/ui/Pill";
import { Toggle } from "@/components/ui/Toggle";
import { Button } from "@/components/ui/Button";
import { useSystemStore } from "@/store/useSystemStore";
import { RadarPlot2D } from "@/components/plots/RadarPlot2D";
import { RadarPlot3D } from "@/components/plots/RadarPlot3D";

const SWEEP_INTERVAL_MS = 3500;

export function LiveIntercept() {
  const continuousSweep = useSystemStore((s) => s.continuousSweep);
  const toggleContinuousSweep = useSystemStore((s) => s.toggleContinuousSweep);
  const acquireSignal = useSystemStore((s) => s.acquireSignal);
  const executeInference = useSystemStore((s) => s.executeInference);
  const isInferring = useSystemStore((s) => s.isInferring);
  const lastInference = useSystemStore((s) => s.lastInference);
  const currentSignal = useSystemStore((s) => s.currentSignal);
  const currentModulation = useSystemStore((s) => s.currentModulation);
  const firewallAlert = useSystemStore((s) => s.firewallAlert);

  const [tickCount, setTickCount] = useState(0);

  useEffect(() => {
    if (!continuousSweep || firewallAlert) return;
    let isActive = true;
    let timeoutId: number;

    const tick = async () => {
      if (!isActive) return;
      const randomSnr = Math.floor(Math.random() * 39) - 20;
      await acquireSignal(randomSnr);
      if (!isActive) return;
      await executeInference();
      if (!isActive) return;
      setTickCount((c) => c + 1);
      timeoutId = window.setTimeout(tick, SWEEP_INTERVAL_MS);
    };

    void tick();

    return () => {
      isActive = false;
      window.clearTimeout(timeoutId);
    };
  }, [continuousSweep, firewallAlert, acquireSignal, executeInference]);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-widestest text-ink-400">
            Section 04 / Intercept
          </div>
          <h1 className="mt-1 font-display text-[32px] font-semibold uppercase tracking-wider text-ink-50">
            Live Intercept
          </h1>
        </div>
        <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400">
          {continuousSweep ? "AUTO SWEEP RUNNING" : "MANUAL"}
        </div>
      </div>

      <div className="grid grid-cols-[1.5fr_1fr] gap-6">
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <Panel title="// 2D LIVE I/Q RADAR" className="w-full relative hover:scale-[1.01] hover:border-pulse/30 transition-all duration-300" flush>
              <div className="relative w-full h-[300px] overflow-hidden">
                {currentSignal ? (
                  <RadarPlot2D signal={currentSignal} />
                ) : (
                  <SkeletonPlaceholder />
                )}
              </div>
            </Panel>
            <Panel title="// 3D PHASE HOLOGRAM" className="w-full relative hover:scale-[1.01] hover:border-pulse/30 transition-all duration-300" flush>
              <div className="relative w-full h-[300px] overflow-hidden">
                {currentSignal ? (
                  <RadarPlot3D signal={currentSignal} />
                ) : (
                  <SkeletonPlaceholder />
                )}
              </div>
            </Panel>
          </div>
          <Panel title="// RESNET XAI SALIENCY MAP" className="w-full relative hover:scale-[1.01] hover:border-pulse/30 transition-all duration-300" flush>
            <div className="relative w-full h-[250px] overflow-hidden">
              {currentSignal && lastInference?.advanced_resnet?.heatmap ? (
                <RadarPlot2D signal={currentSignal} heatmap={lastInference.advanced_resnet.heatmap} />
              ) : (
                <SkeletonPlaceholder />
              )}
            </div>
          </Panel>
        </div>

        <Panel
          title="// CONTINUOUS SWEEP"
          trailing={
            <Pill tone={continuousSweep ? "pulse" : "neutral"}>
              {continuousSweep ? "RUNNING" : "OFFLINE"}
            </Pill>
          }
        >
          <div className="space-y-4">
            <Toggle
              checked={continuousSweep}
              onChange={toggleContinuousSweep}
              tone="pulse"
              label="Auto Sweep Mode"
              hint="Random SNR · 3.5s cadence"
            />

            <div className="grid grid-cols-2 gap-3">
              <ReadOut
                label="Cycles"
                value={tickCount.toString().padStart(3, "0")}
              />
              <ReadOut
                label="Last Pred"
                value={lastInference?.advanced_resnet.prediction ?? "—"}
                tone="pulse"
              />
            </div>

            <SweepLog 
              active={continuousSweep} 
              count={tickCount} 
              inference={lastInference} 
              target={currentModulation} 
            />

            <Button
              variant="ghost"
              onClick={() => void executeInference()}
              disabled={isInferring || !currentSignal}
              className="w-full mt-4"
            >
              Manual Inference Burst →
            </Button>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function ReadOut({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "pulse";
}) {
  return (
    <div className="border border-void-edge bg-void-deep px-4 py-3">
      <div className="font-mono text-[9px] uppercase tracking-widestest text-ink-400">
        {label}
      </div>
      <div
        className={clsx(
          "mt-1 font-mono text-[16px] font-medium uppercase tracking-wider tabular-nums",
          tone === "pulse" ? "text-pulse" : "text-ink-100",
        )}
      >
        {value}
      </div>
    </div>
  );
}

function SweepLog({ active, count, inference, target }: { active: boolean; count: number; inference: any; target: string | null }) {
  const [logs, setLogs] = useState<{c: number, text: string, text2: string}[]>([]);

  useEffect(() => {
    if (count > 0 && inference && target) {
      const cnn = inference.baseline_cnn.prediction;
      const res = inference.advanced_resnet.prediction;
      const hyb = inference.apex_hybrid.prediction;
      
      const text = `TRUTH: [${target}]`;
      const text2 = `CNN: ${cnn} | RESNET: ${res} | HYBRID: ${hyb}`;
      
      setLogs((prev) => {
        if (prev.find(l => l.c === count)) return prev;
        const newLogs = [...prev, { c: count, text, text2 }];
        return newLogs.slice(-50);
      });
    }
  }, [count, inference, target]);

  return (
    <div className="overflow-y-auto h-[320px] flex flex-col-reverse border-t border-void-edge pt-3 font-mono text-[10px] uppercase tracking-widest text-ink-400 custom-scrollbar pr-2">
      {active ? (
        logs.length > 0 ? (
          [...logs].reverse().map((log) => (
            <div
              key={log.c}
              className="animate-data-tick mb-3 border-b border-void-edge/30 pb-3"
            >
              <div className="flex gap-2">
                <span className="text-pulse">
                  CYC{log.c.toString().padStart(3, "0")}
                </span>
                <span className="text-live">{log.text}</span>
              </div>
              <div className="text-ink-300 mt-1 flex flex-col gap-1">
                <span className={log.text2.includes(target!) ? "text-pulse/80" : ""}>
                  {log.text2}
                </span>
              </div>
            </div>
          ))
        ) : (
          <div>› AWAITING INFERENCE...</div>
        )
      ) : (
        <div>› channel idle. toggle to engage.</div>
      )}
    </div>
  );
}

function SkeletonPlaceholder() {
  return (
    <div className="absolute inset-0 grid place-items-center bg-void-edge/20 backdrop-blur-sm">
      <div className="font-mono text-[12px] font-medium uppercase tracking-widestest text-pulse animate-pulse-soft">
        [ AWAITING SIGNAL INTERCEPT ]
      </div>
    </div>
  );
}
