"use client";

import clsx from "clsx";
import { Pill } from "@/components/ui/Pill";
import { ModelInferenceResult } from "@/types/api";

interface InferenceCardProps {
  title: string;
  codename: string;
  result: ModelInferenceResult;
  rank?: 1 | 2 | 3;
  isWinner?: boolean;
}

export function InferenceCard({
  title,
  codename,
  result,
  rank,
  isWinner,
}: InferenceCardProps) {
  const sorted = Object.entries(result.confidence_matrix)
    .map(([cls, raw]) => ({
      cls,
      pct: raw <= 1 ? raw * 100 : raw,
    }))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 6);

  const max = sorted[0]?.pct ?? 1;

  return (
    <div
      className={clsx(
        "relative flex h-full flex-col border bg-void-panel",
        isWinner ? "border-pulse/40" : "border-void-edge",
      )}
    >
      {isWinner && (
        <div className="absolute -top-2 left-6 bg-void px-2 font-mono text-[9px] uppercase tracking-widestest text-pulse">
          Top Confidence
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between border-b border-void-edge px-6 py-4">
        <div>
          <div className="font-mono text-[9px] uppercase tracking-widestest text-ink-400">
            {codename} · #{rank ?? "?"}
          </div>
          <div className="mt-1 font-mono text-[12px] font-medium uppercase tracking-wider text-ink-100">
            {title}
          </div>
        </div>
        <Pill tone={result.engine_used.includes("ONNX") ? "pulse" : "neutral"}>
          {result.engine_used.includes("ONNX") ? "ONNX" : "PYTORCH"}
        </Pill>
      </div>

      {/* Hero prediction */}
      <div className="space-y-4 px-6 py-6">
        <div>
          <div className="font-mono text-[9px] uppercase tracking-widestest text-ink-400">
            Predicted Modulation
          </div>
          <div
            className={clsx(
              "mt-2 font-mono text-[36px] font-semibold uppercase leading-none tracking-wider tabular-nums",
              isWinner ? "text-pulse" : "text-ink-100",
            )}
          >
            {result.prediction}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 border-t border-void-edge pt-4">
          <Stat
            label="Confidence"
            value={`${result.confidence.toFixed(1)}%`}
            tone={isWinner ? "pulse" : undefined}
          />
          <Stat
            label="Latency"
            value={`${result.latency_ms.toFixed(1)} ms`}
          />
        </div>

        <div className="font-mono text-[9px] uppercase tracking-widest text-ink-400">
          Engine · {result.engine_used}
        </div>
      </div>

      {/* Confidence matrix */}
      <div className="border-t border-void-edge px-6 py-6">
        <div className="mb-3 flex items-center justify-between font-mono text-[9px] uppercase tracking-widestest text-ink-400">
          <span>Confidence Matrix</span>
          <span>Top {sorted.length}</span>
        </div>
        <div className="space-y-1.5">
          {sorted.map((row, i) => (
            <BarRow
              key={row.cls}
              label={row.cls}
              value={row.pct}
              max={max}
              isTop={i === 0 && !!isWinner}
            />
          ))}
        </div>
      </div>

      {result.heatmap && (
        <div className="border-t border-void-edge px-6 py-4">
          <div className="font-mono text-[9px] uppercase tracking-widestest text-alert">
            XAI Grad-CAM Attached
          </div>
          <div className="mt-1 font-mono text-[9px] uppercase tracking-widest text-ink-400">
            {result.heatmap.length} saliency points routed to 2D radar
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "pulse" | "online";
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="font-mono text-[9px] uppercase tracking-widestest text-ink-400">
        {label}
      </div>
      <div
        className={clsx(
          "font-mono text-[16px] font-medium tabular-nums",
          tone === "pulse" && "text-pulse",
          tone === "online" && "text-online",
          !tone && "text-ink-100",
        )}
      >
        {value}
      </div>
    </div>
  );
}

function BarRow({
  label,
  value,
  max,
  isTop,
}: {
  label: string;
  value: number;
  max: number;
  isTop: boolean;
}) {
  const pct = Math.max(2, (value / max) * 100);
  return (
    <div className="grid grid-cols-[64px_1fr_44px] items-center gap-3">
      <span className="truncate font-mono text-[10px] uppercase tracking-wider text-ink-300">
        {label}
      </span>
      <div className="relative h-1.5 bg-void-deep">
        <div
          className={clsx(
            "absolute inset-y-0 left-0",
            isTop ? "bg-pulse" : "bg-ink-500",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-right font-mono text-[10px] tabular-nums text-ink-300">
        {value.toFixed(1)}%
      </span>
    </div>
  );
}
