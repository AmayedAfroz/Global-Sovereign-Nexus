"use client";

import { useMemo } from "react";
import Plot from "./Plot";
import { SignalMatrix } from "@/types/api";

interface RadarPlot2DProps {
  signal: SignalMatrix;
  heatmap?: number[] | null;
}

const TIMESTEPS = 128;

export function RadarPlot2D({ signal, heatmap }: RadarPlot2DProps) {
  const { traces, layout } = useMemo(() => {
    const x = Array.from({ length: TIMESTEPS }, (_, i) => i);

    const iTrace = {
      type: "scatter",
      mode: "lines",
      name: "I",
      x,
      y: signal[0],
      fill: "tozeroy",
      fillcolor: "rgba(0, 242, 254, 0.1)",
      line: { color: "#00f2fe", width: 1.2, shape: "spline", smoothing: 0.4 },
      hovertemplate: "T=%{x}<br>I=%{y:.3f}<extra></extra>",
    };
    const qTrace = {
      type: "scatter",
      mode: "lines",
      name: "Q",
      x,
      y: signal[1],
      fill: "tozeroy",
      fillcolor: "rgba(255, 0, 85, 0.1)",
      line: { color: "#ff0055", width: 1.2, shape: "spline", smoothing: 0.4 },
      hovertemplate: "T=%{x}<br>Q=%{y:.3f}<extra></extra>",
    };

    const data: unknown[] = [];

    // XAI heatmap underlay (drawn first so lines sit on top)
    if (heatmap && heatmap.length > 0) {
      data.push({
        type: "heatmap",
        z: [heatmap, heatmap], // 2 rows so the band is visible
        x,
        y: [0, 1],
        colorscale: "Reds",
        opacity: 0.5,
        showscale: false,
        zsmooth: "best",
        hoverinfo: "skip",
        yaxis: "y2",
      });
    }

    data.push(iTrace, qTrace);

    const layout = {
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
      margin: { l: 48, r: 12, t: 8, b: 32 },
      showlegend: true,
      legend: {
        font: { color: "#6b87b3", family: "JetBrains Mono", size: 9 },
        bgcolor: "rgba(0,0,0,0)",
        orientation: "h",
        y: -0.18,
        x: 0,
      },
      xaxis: {
        title: { text: "TIMESTEP", font: { size: 9, color: "#4a608a" } },
        gridcolor: "rgba(159,179,212,0.06)",
        zerolinecolor: "rgba(159,179,212,0.12)",
        linecolor: "rgba(159,179,212,0.15)",
        tickfont: { color: "#4a608a", family: "JetBrains Mono", size: 9 },
        showspikes: false,
        range: [0, TIMESTEPS - 1],
      },
      yaxis: {
        title: { text: "AMPLITUDE", font: { size: 9, color: "#4a608a" } },
        gridcolor: "rgba(159,179,212,0.05)",
        zerolinecolor: "rgba(159,179,212,0.12)",
        linecolor: "rgba(159,179,212,0.15)",
        tickfont: { color: "#4a608a", family: "JetBrains Mono", size: 9 },
      },
      yaxis2: {
        overlaying: "y",
        showgrid: false,
        showticklabels: false,
        zeroline: false,
        range: [0, 1],
      },
      hoverlabel: {
        bgcolor: "#070b14",
        bordercolor: "#111e2e",
        font: { family: "JetBrains Mono", color: "#e8f4f8", size: 11 },
      },
      font: { family: "JetBrains Mono" },
      annotations: [],
    } as any;

    const maxI = Math.max(...signal[0]);
    const maxIdx = signal[0].indexOf(maxI);
    
    layout.annotations.push({
      x: maxIdx,
      y: maxI,
      text: `PEAK: ${maxI.toFixed(2)}`,
      showarrow: true,
      arrowhead: 2,
      arrowcolor: "#00f2fe",
      ax: 0,
      ay: -30,
      font: { family: "JetBrains Mono", size: 9, color: "#00f2fe" },
      bgcolor: "rgba(0,0,0,0.5)",
      bordercolor: "#00f2fe",
      borderwidth: 1,
      borderpad: 3,
    });

    return { traces: data, layout };
  }, [signal, heatmap]);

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
