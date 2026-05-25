// Ambient type shims for packages without bundled .d.ts files.

declare module "plotly.js-dist-min" {
  // The dist-min bundle re-exports plotly.js. Typed as a generic object
  // because it is only consumed by the react-plotly.js factory.
  const Plotly: object;
  export default Plotly;
}
