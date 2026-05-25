"use client";

// Client-only Plotly factory. We import plotly.js-dist-min once and feed it
// into react-plotly.js so the dist-min bundle is the single source of truth
// for plotly's internals.
//
// `react-plotly.js/factory` and `plotly.js-dist-min` ship without bundled
// types, so we shim them here.

import createPlotlyComponent from "react-plotly.js/factory";
import Plotly from "plotly.js-dist-min";

const PlotlyComponent = createPlotlyComponent(Plotly) as React.ComponentType<{
  data: unknown[];
  layout?: Record<string, unknown>;
  config?: Record<string, unknown>;
  style?: React.CSSProperties;
  className?: string;
  useResizeHandler?: boolean;
}>;

export default PlotlyComponent;
