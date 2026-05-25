"use client";

import { useMemo, useEffect, useState } from "react";
import Plot from "./Plot";
import { SignalMatrix } from "@/types/api";

interface RadarPlot3DProps {
  signal: SignalMatrix;
}

export function RadarPlot3D({ signal }: RadarPlot3DProps) {

  const { traces, layout } = useMemo(() => {
    const t = Array.from({ length: signal[0].length }, (_, i) => i);
    const I = signal[0];
    const Q = signal[1];

    const line = {
      type: "scatter3d",
      mode: "lines+markers",
      x: t,
      y: I,
      z: Q,
      line: {
        color: t,
        colorscale: [
          [0, "#1a2740"],
          [0.5, "#00b8c4"],
          [1, "#00f2fe"],
        ],
        width: 3,
      },
      marker: {
        size: 2,
        color: "#00f2fe",
        opacity: 0.5,
      },
      hoverinfo: "x+y+z",
      hovertemplate: "Time: %{x}<br>I-Chan: %{y:.3f}<br>Q-Chan: %{z:.3f}<extra></extra>",
      name: "Phase Trajectory",
    };

    const layout = {
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
      margin: { l: 0, r: 0, t: 0, b: 0 },
      scene: {
        bgcolor: "rgba(0,0,0,0)",
        xaxis: {
          title: { text: "T", font: { size: 10, color: "#4a608a" } },
          gridcolor: "rgba(159,179,212,0.08)",
          zerolinecolor: "rgba(159,179,212,0.15)",
          showbackground: false,
          tickfont: { color: "#4a608a", family: "JetBrains Mono", size: 9 },
        },
        yaxis: {
          title: { text: "I", font: { size: 10, color: "#4a608a" } },
          gridcolor: "rgba(159,179,212,0.08)",
          zerolinecolor: "rgba(159,179,212,0.15)",
          showbackground: false,
          tickfont: { color: "#4a608a", family: "JetBrains Mono", size: 9 },
        },
        zaxis: {
          title: { text: "Q", font: { size: 10, color: "#4a608a" } },
          gridcolor: "rgba(159,179,212,0.08)",
          zerolinecolor: "rgba(159,179,212,0.15)",
          showbackground: false,
          tickfont: { color: "#4a608a", family: "JetBrains Mono", size: 9 },
        },
        camera: {
          eye: { 
            x: 1.8, 
            y: 1.8, 
            z: 1.0 
          },
        },
      },
      showlegend: false,
      hovermode: "closest",
      hoverlabel: {
        bgcolor: "#070b14",
        bordercolor: "#111e2e",
        font: { family: "JetBrains Mono", color: "#e8f4f8", size: 11 },
      },
    } as const;

    return { traces: [line], layout };
  }, [signal]);

  return (
    <Plot
      data={traces}
      layout={layout as unknown as Record<string, unknown>}
      config={{ displayModeBar: false, responsive: true }}
      useResizeHandler
      style={{ width: "100%", height: "100%" }}
    />
  );
}
