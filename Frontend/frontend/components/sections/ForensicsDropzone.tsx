"use client";

import { ChangeEvent, DragEvent, useRef, useState } from "react";
import clsx from "clsx";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { UploadIcon } from "@/components/icons";
import { RadarPlot2D } from "@/components/plots/RadarPlot2D";
import { AudioPlayer } from "@/components/plots/AudioPlayer";
import { Pill } from "@/components/ui/Pill";
import * as api from "@/lib/api";
import { SignalMatrix, MultiModelResponse } from "@/types/api";
import { RadarPlot3D } from "@/components/plots/RadarPlot3D";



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

const HOVER_CLASS = "hover:scale-[1.01] hover:shadow-[0_0_20px_rgba(0,242,254,0.1)] transition-all duration-300 hover:border-pulse/30";

export function ForensicsDropzone() {
  const [is3DExpanded, setIs3DExpanded] = useState(false);
  const [forensicsSignal, setForensicsSignal] = useState<SignalMatrix | null>(null);
  const [forensicsInference, setForensicsInference] = useState<MultiModelResponse | null>(null);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'accepted' | 'rejected' | 'processing'>('idle');
  const [activeFile, setActiveFile] = useState<File | null>(null);

  const [dragOver, setDragOver] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (file.name.endsWith('.npy')) {
      setActiveFile(file);
      setUploadStatus('accepted');
    } else {
      setActiveFile(null);
      setUploadStatus('rejected');
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  }

  function onChange(e: ChangeEvent<HTMLInputElement>) {
    handleFiles(e.target.files);
    if (fileInput.current) fileInput.current.value = "";
  }

  const handleInference = async () => {
    if (!activeFile) return;
    setUploadStatus('processing');
    try {
      const uploadResp = await api.uploadIntercept(activeFile);
      setForensicsSignal(uploadResp.signal_matrix);
      const infResp = await api.executeInference({
         signal_matrix: uploadResp.signal_matrix,
         apply_jammer: false,
         use_onnx: true
      });
      setForensicsInference(infResp);
      setUploadStatus('idle'); 
    } catch (e) {
      setUploadStatus('rejected');
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-end justify-between">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-widestest text-ink-400">
            Section 05 / Dropzone
          </div>
          <h1 className="mt-1 font-display text-[32px] font-semibold uppercase tracking-wider text-ink-50">
            Forensics Vault
          </h1>
        </div>
        <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400">
          MANUAL DECRYPTION ZONE
        </div>
      </div>

      <div className="grid grid-cols-[1.2fr_2fr] gap-6">
        <Panel title="// TACTICAL INTERCEPT DROPZONE" className={HOVER_CLASS} flush>
          <div className="p-4 space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              className={clsx(
                "relative flex flex-col h-[280px] items-center justify-center border border-dashed transition-colors duration-150 rounded-lg",
                dragOver
                  ? "border-pulse bg-pulse/5"
                  : "border-void-edge bg-void-deep",
              )}
            >
              <div className="flex flex-col items-center gap-4 text-center px-4 w-full">
                <UploadIcon
                  className={clsx(
                    "h-10 w-10 transition-colors duration-300",
                    dragOver ? "text-pulse animate-pulse-soft" : "text-ink-400",
                    uploadStatus === 'accepted' ? "text-live" : "",
                    uploadStatus === 'rejected' ? "text-alert" : ""
                  )}
                />
                <div className="font-mono text-[14px] font-medium uppercase tracking-wider w-full">
                  {uploadStatus === 'accepted' ? (
                    <span className="text-live block whitespace-normal break-words text-center w-full max-w-[250px] mx-auto">[ FILE ACCEPTED: {activeFile?.name} ]</span>
                  ) : uploadStatus === 'rejected' ? (
                    <span className="text-alert">[ REJECTED: INVALID FORMAT ]</span>
                  ) : (
                    <span className="text-ink-100">Drop Intercept File</span>
                  )}
                </div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400 max-w-[200px]">
                  Accepts .npy format · shape [2, 128] · I/Q float32
                </div>
                
                {uploadStatus === 'accepted' ? (
                  <Button
                    onClick={handleInference}
                    loading={uploadStatus === 'processing'}
                    className="mt-4 w-full h-12 bg-transparent text-cyan-400 border border-cyan-500/50 hover:bg-cyan-900/40 hover:shadow-[0_0_15px_rgba(0,242,254,0.5)] font-bold animate-fade-up transition-all"
                  >
                    INITIATE FORENSIC INFERENCE
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    onClick={() => fileInput.current?.click()}
                    loading={uploadStatus === 'processing'}
                    className="mt-2"
                  >
                    Browse System
                  </Button>
                )}
                <input
                  ref={fileInput}
                  type="file"
                  accept=".npy"
                  hidden
                  onChange={onChange}
                />
              </div>
            </div>
            
            <div className="bg-void-edge/20 p-4 rounded text-ink-300 font-mono text-[10px] leading-relaxed uppercase tracking-widest">
              <span className="text-pulse font-bold block mb-2">Notice:</span>
              Ground truth is unknown for external intercepts. Analysis relies purely on the Tri-Core Neural Inference engine matrix.
            </div>
          </div>
        </Panel>

        <div className="grid grid-cols-2 gap-4">
            <Panel title="// 2D SIGNAL RADAR" className="h-[300px] w-full relative overflow-hidden" flush>
              {forensicsSignal ? (
                <RadarPlot2D signal={forensicsSignal} />
              ) : (
                <SkeletonPlaceholder />
              )}
            </Panel>
            <Panel 
              title="// 3D PHASE HOLOGRAM" 
              className="w-full relative" 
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
              <div className="relative w-full h-[300px] overflow-hidden">
                {forensicsSignal ? (
                  <RadarPlot3D signal={forensicsSignal} />
                ) : (
                  <SkeletonPlaceholder />
                )}
              </div>
            </Panel>
            <Panel title="// RESNET XAI SALIENCY" className="h-[300px] w-full relative overflow-hidden" flush>
              {forensicsSignal && forensicsInference?.advanced_resnet?.heatmap ? (
                <RadarPlot2D signal={forensicsSignal} heatmap={forensicsInference.advanced_resnet.heatmap} />
              ) : (
                <SkeletonPlaceholder />
              )}
            </Panel>
            <Panel title="// RF SONIFICATION CHANNEL" className="h-[300px] w-full relative overflow-hidden" flush>
              {forensicsInference?.audio_base64 ? (
                <div className="h-full w-full p-6">
                  <AudioPlayer audioBase64={forensicsInference.audio_base64} />
                </div>
              ) : (
                <SkeletonPlaceholder />
              )}
            </Panel>
        </div>
      </div>

      {forensicsInference && (
        <div className="animate-fade-up mt-8">
          <div className="font-mono text-[10px] uppercase tracking-widestest text-ink-400 mb-4">
            // NEURAL FORENSICS MATRIX
          </div>
          <div className="grid grid-cols-3 gap-4 items-start">
            <ForensicsEngineResult 
              label="Baseline CNN"
              prediction={forensicsInference.baseline_cnn.prediction}
              confidence={forensicsInference.baseline_cnn.confidence}
              latency={forensicsInference.baseline_cnn.latency_ms}
              confidenceMatrix={forensicsInference.baseline_cnn.confidence_matrix}
            />
            <div className="flex flex-col gap-4">
              <ForensicsEngineResult 
                label="Advanced ResNet"
                prediction={forensicsInference.advanced_resnet.prediction}
                confidence={forensicsInference.advanced_resnet.confidence}
                latency={forensicsInference.advanced_resnet.latency_ms}
                highlight
                confidenceMatrix={forensicsInference.advanced_resnet.confidence_matrix}
              />
            </div>
            <ForensicsEngineResult 
              label="Apex Hybrid"
              prediction={forensicsInference.apex_hybrid.prediction}
              confidence={forensicsInference.apex_hybrid.confidence}
              latency={forensicsInference.apex_hybrid.latency_ms}
              confidenceMatrix={forensicsInference.apex_hybrid.confidence_matrix}
            />
          </div>
        </div>
      )}

      {is3DExpanded && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#02050a]/95 backdrop-blur-xl p-8 animate-in fade-in duration-200">
          <div className="flex justify-between items-center mb-6">
            <h2 className="font-mono text-[14px] uppercase tracking-widest text-ink-200">
              // 3D PHASE HOLOGRAM: FULLSCREEN ANALYSIS
            </h2>
            <button
              onClick={() => setIs3DExpanded(false)}
              className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-ink-400 hover:text-pulse transition-colors"
            >
              <MinimizeIcon className="w-4 h-4" />
              <span>MINIMIZE</span>
            </button>
          </div>
          <div className="flex-1 w-full h-full relative overflow-hidden rounded-lg border border-pulse/20 shadow-[0_0_50px_rgba(0,242,254,0.1)]">
            {forensicsSignal ? (
              <RadarPlot3D signal={forensicsSignal} />
            ) : (
              <SkeletonPlaceholder />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ForensicsEngineResult({
  label,
  prediction,
  confidence,
  latency,
  highlight,
  confidenceMatrix,
}: {
  label: string;
  prediction: string;
  confidence: number;
  latency?: number;
  highlight?: boolean;
  confidenceMatrix: Record<string, number>;
}) {
  const borderColor = highlight ? "var(--pulse)" : "var(--void-edge)";
  const predColor = highlight ? "text-pulse" : "text-ink-50";

  return (
    <Panel className={`flex flex-col gap-3 p-4 border-l-4 ${HOVER_CLASS}`} style={{ borderColor }} flush>
      <div className="flex justify-between items-start">
        <div className="font-mono text-[10px] uppercase tracking-widestest text-ink-400">
          {label}
        </div>
        {highlight && (
          <Pill tone="pulse">PRIMARY CLASSIFICATION</Pill>
        )}
      </div>

      <div className={`font-mono text-[22px] font-bold uppercase tracking-wider ${predColor} mt-2`}>
        {prediction}
        <span className="ml-3 text-[12px] text-ink-400 font-normal">
          {(confidence * 100).toFixed(1)}% CONF
        </span>
      </div>

      {latency !== undefined && (
        <div className="flex items-center gap-4 mt-1">
          <div className="flex flex-col font-mono text-[9px] uppercase tracking-widest">
            <span className="text-ink-400">LATENCY</span>
            <span className="tabular-nums text-ink-200">{latency.toFixed(1)} ms</span>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2 mt-4 max-h-[160px] overflow-y-auto pr-2 custom-scrollbar">
        {Object.entries(confidenceMatrix)
          .sort(([, a], [, b]) => b - a)
          .map(([cls, prob]) => {
            const isPred = prediction === cls;
            const barColor = highlight && isPred ? "var(--pulse)" 
                           : isPred ? "var(--ink-100)" 
                           : "var(--ink-400)";
            return (
              <div key={cls} className="flex flex-col gap-1">
                <div className="flex justify-between font-mono text-[9px] uppercase tracking-widest text-ink-300">
                  <span className={isPred ? "text-ink-50 font-bold" : ""}>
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
                      boxShadow: highlight && isPred ? `0 0 4px ${barColor}` : "none",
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

function SkeletonPlaceholder() {
  return (
    <div className="absolute inset-0 grid place-items-center bg-void-edge/20 backdrop-blur-sm">
      <div className="font-mono text-[12px] font-medium uppercase tracking-widestest text-pulse animate-pulse-soft">
        [ AWAITING SIGNAL INTERCEPT ]
      </div>
    </div>
  );
}
