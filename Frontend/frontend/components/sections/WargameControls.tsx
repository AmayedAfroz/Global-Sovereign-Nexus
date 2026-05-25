"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { SignalMatrix } from "@/types/api";
import { Panel } from "@/components/ui/Panel";
import { Pill } from "@/components/ui/Pill";
import { Slider } from "@/components/ui/Slider";
import { Toggle } from "@/components/ui/Toggle";
import { Button } from "@/components/ui/Button";
import { RadarPlot2D } from "@/components/plots/RadarPlot2D";
import { RadarPlot3D } from "@/components/plots/RadarPlot3D";
import { AudioPlayer } from "@/components/plots/AudioPlayer";
import { useSystemStore } from "@/store/useSystemStore";
import { ScrambleText } from "@/components/ui/ScrambleText";

const SNR_TICKS = [-20, -10, 0, 10, 18];

const HOVER_CLASS = "hover:scale-[1.01] hover:shadow-[0_0_20px_rgba(0,242,254,0.1)] transition-all duration-300 hover:border-pulse/30";

export function WargameControls() {
  const [is3DExpanded, setIs3DExpanded] = useState(false);
  const currentSnr = useSystemStore((s) => s.currentSnr);
  const setSnr = useSystemStore((s) => s.setSnr);
  const applyJammer = useSystemStore((s) => s.applyJammer);
  const toggleJammer = useSystemStore((s) => s.toggleJammer);
  const useOnnx = useSystemStore((s) => s.useOnnx);
  const toggleOnnx = useSystemStore((s) => s.toggleOnnx);
  const acquireSignal = useSystemStore((s) => s.acquireSignal);
  const executeInference = useSystemStore((s) => s.executeInference);
  const isAcquiring = useSystemStore((s) => s.isAcquiring);
  const isInferring = useSystemStore((s) => s.isInferring);
  const currentSignal = useSystemStore((s) => s.currentSignal);
  const lastInference = useSystemStore((s) => s.lastInference);
  const currentModulation = useSystemStore((s) => s.currentModulation);

  // Status computation for Tier 1
  // If lastInference is present, inference has been run on the current signal
  // (because we now clear lastInference on acquire).
  const isDecrypted = !!lastInference;

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-widestest text-ink-400">
            02 / SIMULATION: WARGAME
          </div>
          <h1 className="mt-1 font-display text-[32px] font-semibold uppercase tracking-wider text-ink-50">
            Simulation: Wargame
          </h1>
        </div>
        <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400">
          {currentSignal ? "PAYLOAD READY" : "AWAITING SIGNAL"}
        </div>
      </div>

      {/* Tier 1: Environmental Controls */}
      <Panel title="// ENVIRONMENTAL CONTROLS" className={HOVER_CLASS} flush>
        <div className="grid grid-cols-[1.5fr_1fr] gap-8 p-6 items-center">
          <div className="space-y-8">
            <Slider
              value={currentSnr}
              min={-20}
              max={18}
              onChange={(v) => setSnr(v)}
              label="Environment Noise (SNR)"
              unit="dB"
              ticks={SNR_TICKS}
            />
            <div className="flex gap-6 border-t border-void-edge pt-4">
               <Toggle checked={applyJammer} onChange={toggleJammer} tone="warn" label="Hostile EW Jammer" />
               <Toggle checked={useOnnx} onChange={toggleOnnx} tone="pulse" label="C++ ONNX Engine" />
            </div>
            <Button
              variant="ghost"
              loading={isAcquiring}
              onClick={() => acquireSignal(currentSnr)}
              className="w-full text-[14px]"
            >
              Acquire Signal @ {currentSnr > 0 ? "+" : ""}{currentSnr} dB
            </Button>
          </div>
          <div className="flex flex-col justify-center items-center h-full border-l border-void-edge pl-8">
            <div className="font-mono text-[10px] uppercase tracking-widestest text-ink-400 mb-4">
              Target Status
            </div>
            {!currentSignal ? (
              <div className="text-ink-400 font-mono text-[14px] uppercase tracking-widest">
                NO SIGNAL ACQUIRED
              </div>
            ) : isDecrypted ? (
              <div className="text-live font-mono text-[16px] font-bold uppercase tracking-widest text-center animate-pulse-soft">
                DECRYPTION COMPLETE:<br/>TRUE TARGET IS {currentModulation}
              </div>
            ) : (
              <div className="text-alert font-mono text-[16px] font-bold uppercase tracking-widest text-center">
                TRUE TARGET: [ENCRYPTED] @ {currentSnr > 0 ? "+" : ""}{currentSnr}dB
              </div>
            )}
          </div>
        </div>
      </Panel>

      {/* Tier 2: The Sensory Array */}
      <div className="grid grid-cols-[1.6fr_1fr] gap-4">
        <div className="flex flex-col gap-4">
          <Panel
            title="// 2D LIVE I/Q RADAR"
            className={HOVER_CLASS}
            trailing={<Pill tone="neutral">128 timesteps</Pill>}
            flush
          >
            <div className="h-[360px] px-3 pb-3 pt-2">
              {currentSignal ? (
                <RadarPlot2D signal={currentSignal} />
              ) : (
                <NoSignalView />
              )}
            </div>
          </Panel>
          <Panel
            title="// RF SONIFICATION CHANNEL"
            className={HOVER_CLASS}
            trailing={
              lastInference?.audio_base64 ? (
                <Pill tone="online">Audio Encoded</Pill>
              ) : (
                <Pill tone="warn">No Audio</Pill>
              )
            }
            flush
          >
            <div className="h-[140px] p-6">
              <AudioPlayer audioBase64={lastInference?.audio_base64 ?? null} />
            </div>
          </Panel>
        </div>

        <div className="flex flex-col gap-4">
          <Panel
            title="// 3D PHASE HOLOGRAM"
            className={HOVER_CLASS}
            trailing={
              <div className="flex items-center gap-3">
                <Pill tone="neutral">T · I · Q</Pill>
                <button
                  onClick={() => setIs3DExpanded(true)}
                  className="text-ink-400 hover:text-pulse transition-colors group"
                  title="Expand 3D Hologram"
                >
                  <ExpandIcon className="w-4 h-4 group-hover:scale-110 transition-transform" />
                </button>
              </div>
            }
            flush
          >
            <div className="relative w-full h-[360px] overflow-hidden">
              {currentSignal ? (
                <RadarPlot3D signal={currentSignal} />
              ) : (
                <NoSignalView />
              )}
            </div>
          </Panel>
          <PhaseTelemetryMatrix signal={currentSignal} />
        </div>
      </div>

      {/* Tier 3: The Execution Engine */}
      <div className="py-6 border-y border-void-edge relative">
        {/* Cinematic glow effect */}
        <div className="absolute inset-0 bg-pulse/5 blur-xl pointer-events-none" />
        <Button
          loading={isInferring}
          onClick={() => executeInference()}
          disabled={!currentSignal || isDecrypted}
          className="w-full h-20 text-[18px] font-bold uppercase tracking-widest relative z-10 hover:shadow-[0_0_30px_rgba(0,242,254,0.3)] hover:scale-[1.01] transition-all duration-300"
        >
          {isDecrypted ? "INFERENCE COMPLETE" : "INITIATE THREE-WAY INFERENCE RACE"}
        </Button>
      </div>

      {/* Tier 4: The Neural Results Matrix & XAI */}
      {lastInference && (
        <div className="animate-fade-up">
          <div className="font-mono text-[10px] uppercase tracking-widestest text-ink-400 mb-4">
            // NEURAL RESULTS MATRIX & XAI
          </div>
          <div className="grid grid-cols-3 gap-4 items-start">
            <EngineResult 
              label="Baseline CNN"
              prediction={lastInference.baseline_cnn.prediction}
              confidence={lastInference.baseline_cnn.confidence}
              latency={lastInference.baseline_cnn.latency_ms}
              target={currentModulation}
              confidenceMatrix={lastInference.baseline_cnn.confidence_matrix}
            />
            <div className="flex flex-col gap-4">
              <EngineResult 
                label="Advanced ResNet"
                prediction={lastInference.advanced_resnet.prediction}
                confidence={lastInference.advanced_resnet.confidence}
                latency={lastInference.advanced_resnet.latency_ms}
                target={currentModulation}
                highlight
                confidenceMatrix={lastInference.advanced_resnet.confidence_matrix}
              />
              {/* XAI Grad-CAM Radar for ResNet */}
              {lastInference.advanced_resnet.heatmap && currentSignal && (
                <Panel title="// RESNET XAI SALIENCY" className={HOVER_CLASS} trailing={<Pill tone="alert">Grad-CAM</Pill>} flush>
                  <div className="h-[200px] px-3 pb-3 pt-2 bg-void relative">
                    {/* Add small annotation to clarify this is the XAI focus view */}
                    <div className="absolute top-2 left-4 z-10 text-[9px] font-mono uppercase text-alert/70 pointer-events-none">
                      Focus: Saliency
                    </div>
                    <RadarPlot2D signal={currentSignal} heatmap={lastInference.advanced_resnet.heatmap} />
                  </div>
                </Panel>
              )}
            </div>
            <EngineResult 
              label="Apex Hybrid"
              prediction={lastInference.apex_hybrid.prediction}
              confidence={lastInference.apex_hybrid.confidence}
              latency={lastInference.apex_hybrid.latency_ms}
              target={currentModulation}
              confidenceMatrix={lastInference.apex_hybrid.confidence_matrix}
            />
          </div>
        </div>
      )}

      {is3DExpanded && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#02050a]/95 backdrop-blur-xl p-8 animate-in fade-in duration-200">
          <div className="flex justify-between items-center mb-6">
            <h2 className="font-mono text-[16px] text-pulse uppercase tracking-widest flex items-center gap-3">
              <span className="w-2 h-2 bg-pulse rounded-full animate-pulse-soft" />
              3D PHASE HOLOGRAM [MAXIMIZED]
            </h2>
            <button
              onClick={() => setIs3DExpanded(false)}
              className="text-ink-400 hover:text-alert transition-colors flex items-center gap-2 px-3 py-1 border border-void-edge hover:border-alert rounded"
            >
              <span className="font-mono text-[10px] uppercase font-bold tracking-widest">Close</span>
              <MinimizeIcon className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 w-full relative border border-pulse/20 rounded-lg overflow-hidden shadow-[0_0_60px_rgba(0,242,254,0.05)] bg-[#040812]">
            {currentSignal ? (
              <RadarPlot3D signal={currentSignal} />
            ) : (
              <NoSignalView />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function NoSignalView() {
  return (
    <div className="flex h-full w-full items-center justify-center font-mono text-[10px] uppercase tracking-widest text-ink-400 text-center px-6">
      No signal acquired. <br/> Initialize via controls.
    </div>
  );
}

function EngineResult({
  label,
  prediction,
  confidence,
  latency,
  highlight,
  target,
  confidenceMatrix,
}: {
  label: string;
  prediction: string;
  confidence: number;
  latency?: number;
  highlight?: boolean;
  target?: string | null;
  confidenceMatrix: Record<string, number>;
}) {
  const isMatch = target && prediction === target;
  const isMismatch = target && prediction !== target;

  const borderColor = isMatch
    ? "var(--live)"
    : isMismatch
      ? "var(--alert)"
      : highlight
        ? "var(--pulse)"
        : "var(--void-edge)";

  const predColor = isMatch
    ? "text-live"
    : isMismatch
      ? "text-alert"
      : highlight
        ? "text-pulse"
        : "text-ink-100";

  return (
    <Panel className={`flex flex-col gap-3 p-4 border-l-4 ${HOVER_CLASS}`} style={{ borderColor }} flush>
      {/* Engine label */}
      <div className="font-mono text-[10px] uppercase tracking-widestest text-ink-400">
        {label}
      </div>

      {/* Prediction */}
      <div className={`font-mono text-[18px] font-bold uppercase tracking-wider ${predColor}`}>
        {prediction}
        {isMatch && <span className="ml-3 text-[11px] text-live">✓ MATCH</span>}
        {isMismatch && <span className="ml-3 text-[11px] text-alert">✗ MISMATCH</span>}
      </div>

      {/* Latency row */}
      {latency !== undefined && (
        <div className="flex items-center gap-4 mt-2">
          <div className="flex flex-col font-mono text-[9px] uppercase tracking-widest">
            <span className="text-ink-400">LATENCY</span>
            <span className="tabular-nums text-ink-200">{latency.toFixed(1)} ms</span>
          </div>
        </div>
      )}

      {/* Probability Distribution */}
      <div className="flex flex-col gap-2 mt-4 max-h-[160px] overflow-y-auto pr-2 custom-scrollbar">
        {Object.entries(confidenceMatrix)
          .sort(([, a], [, b]) => b - a)
          .map(([cls, prob]) => {
            const isTarget = target === cls;
            const isPred = prediction === cls;
            const barColor = isTarget && isPred ? "var(--live)" 
                           : isTarget ? "var(--live)"
                           : isPred ? "var(--alert)" 
                           : "var(--ink-400)";
            return (
              <div key={cls} className="flex flex-col gap-1">
                <div className="flex justify-between font-mono text-[9px] uppercase tracking-widest text-ink-300">
                  <span className={isTarget ? "text-live font-bold" : isPred ? "text-alert font-bold" : ""}>
                    {cls}
                  </span>
                  <span style={{ color: barColor }}>{(prob * 100).toFixed(1)}%</span>
                </div>
                <div className="h-[3px] w-full overflow-hidden rounded-full bg-void-edge">
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${prob * 100}%`,
                      background: barColor,
                      boxShadow: `0 0 4px ${barColor}`,
                    }}
                  />
                </div>
              </div>
            );
          })}
      </div>
    </Panel>
  );
}

const ExpandIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
  </svg>
);

const MinimizeIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25" />
  </svg>
);

function PhaseTelemetryMatrix({ signal }: { signal: SignalMatrix | null }) {
  if (!signal) {
    return (
      <Panel className={`${HOVER_CLASS} h-[135px]`} flush>
        <div className="h-full flex items-center justify-center p-4">
          <span className="font-mono text-[10px] text-ink-400 uppercase tracking-widest">Awaiting Matrix Data</span>
        </div>
      </Panel>
    );
  }

  const iChannel = signal[0];
  const qChannel = signal[1];

  const maxI = Math.max(...iChannel);
  const minI = Math.min(...iChannel);
  const maxQ = Math.max(...qChannel);
  const minQ = Math.min(...qChannel);
  const maxAmplitude = Math.max(Math.abs(maxI), Math.abs(minI), Math.abs(maxQ), Math.abs(minQ)).toFixed(3);
  
  let phaseSum = 0;
  let phaseSqSum = 0;
  let vectorDensityCount = 0;

  for (let i = 0; i < iChannel.length; i++) {
    const phase = Math.atan2(qChannel[i], iChannel[i]);
    phaseSum += phase;
    phaseSqSum += phase * phase;
    if (Math.sqrt(iChannel[i]**2 + qChannel[i]**2) > 0.5) {
      vectorDensityCount++;
    }
  }
  
  const meanPhase = phaseSum / iChannel.length;
  const phaseVariance = (phaseSqSum / iChannel.length) - (meanPhase * meanPhase);
  const vectorDensity = ((vectorDensityCount / iChannel.length) * 100).toFixed(1) + "%";

  return (
    <Panel className={`${HOVER_CLASS} h-[135px] flex flex-col`} flush>
      <div className="bg-[#050914] p-4 flex-1 border-t border-pulse/20">
        <div className="font-mono text-[10px] uppercase tracking-widest text-pulse mb-3 flex items-center gap-2">
          <span className="w-1.5 h-1.5 bg-pulse rounded-full animate-pulse-soft" />
          Phase Telemetry Matrix
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-[11px] font-mono mt-2">
          <div className="flex justify-between border-b border-void-edge pb-1">
            <span className="text-ink-400">MAX AMPLITUDE</span>
            <span className="text-ink-100">{maxAmplitude}</span>
          </div>
          <div className="flex justify-between border-b border-void-edge pb-1">
            <span className="text-ink-400">PHASE VAR</span>
            <span className="text-ink-100">{phaseVariance.toFixed(3)} rad²</span>
          </div>
          <div className="flex justify-between border-b border-void-edge pb-1">
            <span className="text-ink-400">VEC DENSITY</span>
            <span className="text-ink-100">{vectorDensity}</span>
          </div>
          <div className="flex justify-between border-b border-void-edge pb-1">
            <span className="text-ink-400">STATE VECTORS</span>
            <span className="text-ink-100">{iChannel.length}</span>
          </div>
        </div>
      </div>
    </Panel>
  );
}
