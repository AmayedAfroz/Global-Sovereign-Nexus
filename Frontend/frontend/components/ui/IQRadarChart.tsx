"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { SignalMatrix } from "@/types/api";

// react-plotly.js must be dynamically imported (no SSR) — it manipulates the DOM directly
const Plot = dynamic(() => import("react-plotly.js"), { ssr: false });

interface Props {
  signal: SignalMatrix | null;
  isAcquiring?: boolean;
  className?: string;
}

const TIMESTEPS = Array.from({ length: 128 }, (_, i) => i); // x-axis: 0..127

const LAYOUT_BASE: Partial<Plotly.Layout> = {
  paper_bgcolor: "rgba(0,0,0,0)",
  plot_bgcolor: "rgba(0,0,0,0)",
  font: { family: "'JetBrains Mono', 'Courier New', monospace", size: 9, color: "#a8b8d2" },
  margin: { t: 12, r: 16, b: 36, l: 44 },
  showlegend: true,
  legend: {
    x: 0.01,
    y: 0.98,
    bgcolor: "rgba(0,0,0,0)",
    bordercolor: "rgba(0,242,254,0.15)",
    borderwidth: 1,
    font: { size: 9, color: "#a8b8d2" },
  },
  xaxis: {
    title: { text: "TIMESTEP", font: { size: 8, color: "#4a5a72" } },
    tickfont: { size: 8, color: "#4a5a72" },
    gridcolor: "rgba(0,242,254,0.05)",
    gridwidth: 1,
    zerolinecolor: "rgba(0,242,254,0.15)",
    zerolinewidth: 1,
    linecolor: "rgba(0,242,254,0.15)",
    range: [0, 127],
    fixedrange: true,
  },
  yaxis: {
    title: { text: "AMPLITUDE", font: { size: 8, color: "#4a5a72" } },
    tickfont: { size: 8, color: "#4a5a72" },
    gridcolor: "rgba(0,242,254,0.05)",
    gridwidth: 1,
    zerolinecolor: "rgba(0,242,254,0.2)",
    zerolinewidth: 1,
    linecolor: "rgba(0,242,254,0.15)",
    fixedrange: true,
  },
  hovermode: "x unified",
  hoverlabel: {
    bgcolor: "#03050a",
    bordercolor: "#00f2fe",
    font: { family: "'JetBrains Mono', monospace", size: 9, color: "#a8b8d2" },
  },
};

const CONFIG: Partial<Plotly.Config> = {
  displayModeBar: false,
  responsive: true,
  doubleClick: false,
  scrollZoom: false,
};

export function IQRadarChart({ signal, isAcquiring = false, className }: Props) {
  const traces = useMemo<Plotly.Data[]>(() => {
    if (!signal) {
      // Idle: flat zero lines so the axes are always visible and the chart isn't empty
      return [
        {
          x: TIMESTEPS,
          y: new Array(128).fill(0),
          type: "scatter",
          mode: "lines",
          name: "I-CHANNEL",
          line: { color: "rgba(0,242,254,0.2)", width: 1, dash: "dot" },
          hoverinfo: "skip",
        },
        {
          x: TIMESTEPS,
          y: new Array(128).fill(0),
          type: "scatter",
          mode: "lines",
          name: "Q-CHANNEL",
          line: { color: "rgba(255,0,85,0.2)", width: 1, dash: "dot" },
          hoverinfo: "skip",
        },
      ];
    }

    const I = signal[0]; // length 128
    const Q = signal[1]; // length 128

    return [
      {
        x: TIMESTEPS,
        y: I,
        type: "scatter",
        mode: "lines",
        name: "I-CHANNEL",
        line: { color: "#00f2fe", width: 1.5, shape: "spline", smoothing: 0.3 },
        hovertemplate: "I: %{y:.4f}<extra></extra>",
        fill: "tozeroy",
        fillcolor: "rgba(0,242,254,0.04)",
      },
      {
        x: TIMESTEPS,
        y: Q,
        type: "scatter",
        mode: "lines",
        name: "Q-CHANNEL",
        line: { color: "#ff0055", width: 1.5, shape: "spline", smoothing: 0.3 },
        hovertemplate: "Q: %{y:.4f}<extra></extra>",
        fill: "tozeroy",
        fillcolor: "rgba(255,0,85,0.04)",
      },
    ];
  }, [signal]);

  // Tighten Y range to signal amplitude when data is present
  const layout = useMemo<Partial<Plotly.Layout>>(() => {
    if (!signal) return LAYOUT_BASE;
    const allVals = [...signal[0], ...signal[1]];
    const min = Math.min(...allVals);
    const max = Math.max(...allVals);
    const pad = (max - min) * 0.15 || 0.1;
    return {
      ...LAYOUT_BASE,
      yaxis: {
        ...LAYOUT_BASE.yaxis,
        range: [min - pad, max + pad],
      },
    };
  }, [signal]);

  return (
    <div className={`relative flex h-full w-full flex-col ${className ?? ""}`}>
      {/* Header */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 flex flex-col gap-0.5 font-mono text-[9px] uppercase tracking-widestest">
        <span className="text-pulse">▣ LIVE I/Q RADAR</span>
        {isAcquiring && (
          <span className="text-alert animate-pulse-soft">◉ DECODING SIGNAL…</span>
        )}
      </div>

      {/* Legend hints */}
      <div className="pointer-events-none absolute right-4 top-4 z-10 flex items-center gap-4 font-mono text-[9px] uppercase tracking-widestest">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-px w-4" style={{ background: "#00f2fe", boxShadow: "0 0 4px #00f2fe" }} />
          I-CH
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-px w-4" style={{ background: "#ff0055", boxShadow: "0 0 4px #ff0055" }} />
          Q-CH
        </span>
      </div>

      {/* Idle overlay */}
      {!signal && !isAcquiring && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="flex flex-col items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-ink-400">
            <div className="h-px w-24 bg-pulse/30" />
            <span>WAITING FOR SIGNAL INTERCEPT</span>
            <div className="h-px w-24 bg-pulse/30" />
          </div>
        </div>
      )}

      {/* Plotly chart — fills the container */}
      <div className="h-full w-full">
        <Plot
          data={traces}
          layout={layout}
          config={CONFIG}
          style={{ width: "100%", height: "100%" }}
          useResizeHandler
        />
      </div>
    </div>
  );
}
