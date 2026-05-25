// Local development fixtures — used when NEXT_PUBLIC_USE_MOCK === "true".
// All shapes follow mock_api_payloads.md exactly. Once the real backend
// (api.py) is online, set NEXT_PUBLIC_USE_MOCK=false (or unset) and the
// fetchers in lib/api.ts route to the live FastAPI server instead.

import {
  AcquireSignalResponse,
  ModelInferenceResult,
  MultiModelResponse,
  SignalMatrix,
  SystemHealth,
  UploadInterceptResponse,
} from "@/types/api";

// 11-class label set from the RML2016.10A dataset (api.py.encoder.classes_).
export const MODULATIONS = [
  "8PSK",
  "AM-DSB",
  "AM-SSB",
  "BPSK",
  "CPFSK",
  "GFSK",
  "PAM4",
  "QAM16",
  "QAM64",
  "QPSK",
  "WBFM",
] as const;
export type Modulation = (typeof MODULATIONS)[number];

const TIMESTEPS = 128;

// Mulberry32 — deterministic PRNG so the same SNR/modulation produce stable plots.
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rng: () => number) {
  // Box-Muller
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// Generate a [2, 128] I/Q matrix shaped like the requested modulation.
// SNR controls the noise floor (higher SNR = cleaner trace).
export function generateSignal(mod: Modulation, snr: number): SignalMatrix {
  const seed = (mod.charCodeAt(0) * 131 + Math.round(snr * 7) + 9001) >>> 0;
  const rng = mulberry32(seed);
  const noiseStd = Math.pow(10, -snr / 20) * 0.35; // dB → linear noise scale

  const I = new Array<number>(TIMESTEPS);
  const Q = new Array<number>(TIMESTEPS);

  // Symbol period — bursts of 8 samples per symbol is standard in RML2016.
  const sps = 8;

  for (let n = 0; n < TIMESTEPS; n++) {
    const symIdx = Math.floor(n / sps);
    const phaseInSym = (n % sps) / sps;
    let i = 0;
    let q = 0;

    switch (mod) {
      case "BPSK": {
        const bit = symBit(symIdx, seed);
        i = bit ? 1 : -1;
        q = 0;
        break;
      }
      case "QPSK": {
        const s = symBit(symIdx, seed) * 2 + symBit(symIdx + 7, seed);
        const [a, b] = [
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, -1],
        ][s];
        i = a / Math.SQRT2;
        q = b / Math.SQRT2;
        break;
      }
      case "8PSK": {
        const s = (symIdx * 53 + seed) % 8;
        const phi = (s * Math.PI) / 4;
        i = Math.cos(phi);
        q = Math.sin(phi);
        break;
      }
      case "QAM16": {
        const s = (symIdx * 17 + seed) % 16;
        const ax = ((s & 0b11) * 2 - 3) / 3;
        const bx = (((s >> 2) & 0b11) * 2 - 3) / 3;
        i = ax;
        q = bx;
        break;
      }
      case "QAM64": {
        const s = (symIdx * 23 + seed) % 64;
        const ax = ((s & 0b111) * 2 - 7) / 7;
        const bx = (((s >> 3) & 0b111) * 2 - 7) / 7;
        i = ax;
        q = bx;
        break;
      }
      case "PAM4": {
        const s = (symIdx * 11 + seed) % 4;
        i = (s * 2 - 3) / 3;
        q = 0;
        break;
      }
      case "AM-DSB": {
        const carrier = Math.cos((2 * Math.PI * n) / 16);
        const env = 0.5 + 0.5 * Math.sin((2 * Math.PI * n) / 64);
        i = env * carrier;
        q = 0;
        break;
      }
      case "AM-SSB": {
        const carrier = Math.cos((2 * Math.PI * n) / 16);
        const env = 0.5 + 0.5 * Math.sin((2 * Math.PI * n) / 64);
        i = env * carrier;
        q = env * Math.sin((2 * Math.PI * n) / 16); // Hilbert pair
        break;
      }
      case "WBFM": {
        const phi =
          0.6 * Math.sin((2 * Math.PI * n) / 32) +
          0.3 * Math.sin((2 * Math.PI * n) / 11);
        i = Math.cos(phi);
        q = Math.sin(phi);
        break;
      }
      case "GFSK": {
        const bit = symBit(symIdx, seed) ? 1 : -1;
        const phi = (bit * Math.PI * phaseInSym) / 2;
        i = Math.cos(phi + n * 0.05);
        q = Math.sin(phi + n * 0.05);
        break;
      }
      case "CPFSK": {
        const bit = symBit(symIdx, seed) ? 1 : -1;
        const phi = bit * Math.PI * (n / 16);
        i = Math.cos(phi);
        q = Math.sin(phi);
        break;
      }
    }

    I[n] = i * 0.7 + gaussian(rng) * noiseStd;
    Q[n] = q * 0.7 + gaussian(rng) * noiseStd;
  }

  return [I, Q];
}

function symBit(idx: number, seed: number): 0 | 1 {
  return ((idx * 1103515245 + seed) >>> 16) & 1 ? 1 : 0;
}

// Produce a softmax-shaped confidence matrix peaked at `winner`.
// Returns fractional probabilities (0..1) per the api.py contract.
function makeConfidenceMatrix(
  winner: Modulation,
  peakConfidence: number,
  rng: () => number,
): Record<string, number> {
  const result: Record<string, number> = {};
  let leftover = 1 - peakConfidence;
  const others = MODULATIONS.filter((m) => m !== winner);
  const weights = others.map(() => rng() + 0.05);
  const sum = weights.reduce((a, b) => a + b, 0);
  others.forEach((m, i) => {
    result[m] = (weights[i] / sum) * leftover;
  });
  result[winner] = peakConfidence;
  return result;
}

// Deterministic SystemHealth response.
export const HEALTH_FIXTURE: SystemHealth = {
  status: "TRIPLE-CORE ONLINE",
  hardware: "CUDA",
  data_vault: "SECURED",
};

// Pick a modulation given an SNR ladder. Higher SNR → more likely to be
// a high-order modulation; lower SNR → simpler one. Stable per snr value.
function pickModulation(snr: number): Modulation {
  const rng = mulberry32((snr + 200) * 17);
  const buckets: Modulation[] =
    snr >= 6
      ? ["QAM16", "QAM64", "8PSK", "QPSK", "WBFM"]
      : snr >= -4
        ? ["QPSK", "8PSK", "BPSK", "GFSK", "AM-DSB", "PAM4"]
        : ["BPSK", "AM-SSB", "AM-DSB", "GFSK", "CPFSK"];
  return buckets[Math.floor(rng() * buckets.length)];
}

export function buildAcquire(snr: number): AcquireSignalResponse {
  const modulation = pickModulation(snr);
  return {
    modulation,
    snr,
    signal_matrix: generateSignal(modulation, snr),
  };
}

// Treat an uploaded file as a pseudo-tactical intercept. We can't read .npy
// from the browser easily; we emit a deterministic-from-filename signal so
// the operator sees consistent results across re-uploads of the same file.
export function buildUploadResponse(file: File): UploadInterceptResponse {
  let seed = 0;
  for (let i = 0; i < file.name.length; i++) seed = (seed * 31 + file.name.charCodeAt(i)) >>> 0;
  // Force a modulation deterministically from filename.
  const mod = MODULATIONS[seed % MODULATIONS.length];
  return { signal_matrix: generateSignal(mod, 12) };
}

// Should we trigger the firewall? Mirrors api.py rules:
//   if firewall is not None and not payload.apply_jammer:
//     if firewall.predict(...) == -1: 403
// We approximate "anomalous signal" via a small random probability when
// the jammer is OFF. Tunable via NEXT_PUBLIC_MOCK_FIREWALL_RATE (0..1).
export function shouldFireFirewall(applyJammer: boolean): boolean {
  if (applyJammer) return false;
  const rate = Number(process.env.NEXT_PUBLIC_MOCK_FIREWALL_RATE ?? "0.06");
  return Math.random() < rate;
}

export function buildInference(
  signal: SignalMatrix,
  applyJammer: boolean,
  useOnnx: boolean,
): MultiModelResponse {
  // Identify a "ground truth" by inspecting the signal energy + Q channel.
  // The three engines mostly agree but differ in confidence and latency.
  const features = featurize(signal);
  const truth = features.guess;
  const rng = mulberry32(features.seed);

  const cnnConf = clamp(0.55 + rng() * 0.15 - (applyJammer ? 0.18 : 0), 0.18, 0.93);
  const resnetConf = clamp(0.85 + rng() * 0.13 - (applyJammer ? 0.1 : 0), 0.4, 0.99);
  const hybridConf = clamp(0.78 + rng() * 0.16 - (applyJammer ? 0.08 : 0), 0.4, 0.98);

  // CNN is more easily fooled — small chance it picks a confusable class.
  const cnnPick: Modulation =
    rng() < 0.25 ? confusableOf(truth, rng) : truth;
  const resnetPick: Modulation = truth;
  const hybridPick: Modulation = rng() < 0.1 ? confusableOf(truth, rng) : truth;

  const baseline_cnn: ModelInferenceResult = {
    prediction: cnnPick,
    confidence: cnnConf * 100,
    latency_ms: round(4.5 + rng() * 3.5, 2),
    engine_used: "PyTorch VRAM",
    confidence_matrix: makeConfidenceMatrix(cnnPick, cnnConf, rng),
  };
  const advanced_resnet: ModelInferenceResult = {
    prediction: resnetPick,
    confidence: resnetConf * 100,
    latency_ms: useOnnx ? round(0.8 + rng() * 1.2, 2) : round(3.5 + rng() * 2.5, 2),
    engine_used: useOnnx ? "ONNX C++ Engine" : "PyTorch VRAM",
    confidence_matrix: makeConfidenceMatrix(resnetPick, resnetConf, rng),
    heatmap: useOnnx ? null : buildHeatmap(features.peakIdx),
  };
  const apex_hybrid: ModelInferenceResult = {
    prediction: hybridPick,
    confidence: hybridConf * 100,
    latency_ms: round(11 + rng() * 6, 2),
    engine_used: "PyTorch VRAM (Self-Attention)",
    confidence_matrix: makeConfidenceMatrix(hybridPick, hybridConf, rng),
  };

  return {
    status: "SUCCESS",
    audio_base64: encodeWavFromSignal(signal),
    baseline_cnn,
    advanced_resnet,
    apex_hybrid,
  };
}

function confusableOf(m: Modulation, rng: () => number): Modulation {
  const groups: Modulation[][] = [
    ["BPSK", "QPSK", "8PSK"],
    ["QAM16", "QAM64", "8PSK"],
    ["AM-DSB", "AM-SSB", "WBFM"],
    ["GFSK", "CPFSK", "PAM4"],
  ];
  const g = groups.find((gr) => gr.includes(m)) ?? groups[0];
  const others = g.filter((x) => x !== m);
  return others[Math.floor(rng() * others.length)] ?? m;
}

function featurize(signal: SignalMatrix) {
  // Crude classifier — looks at I-channel autocorrelation and Q-channel energy.
  const I = signal[0];
  const Q = signal[1];
  let qEnergy = 0;
  for (let i = 0; i < I.length; i++) qEnergy += Q[i] * Q[i];
  qEnergy /= I.length;

  let peakIdx = 0;
  let peakVal = 0;
  for (let i = 0; i < I.length; i++) {
    const v = Math.abs(I[i]) + Math.abs(Q[i]);
    if (v > peakVal) {
      peakVal = v;
      peakIdx = i;
    }
  }

  // Seed from signal stats so re-running is stable for the same input.
  const seed =
    Math.round(qEnergy * 1e6) * 7 + Math.round(peakVal * 1e3) * 13 + peakIdx;

  let guess: Modulation;
  if (qEnergy < 0.05) guess = "BPSK";
  else if (qEnergy < 0.15) guess = "PAM4";
  else if (peakVal > 1.4) guess = "QAM64";
  else if (peakVal > 1.1) guess = "QAM16";
  else guess = "QPSK";

  return { qEnergy, peakIdx, peakVal, guess, seed: seed >>> 0 };
}

function buildHeatmap(peakIdx: number): number[] {
  const out = new Array<number>(TIMESTEPS);
  for (let i = 0; i < TIMESTEPS; i++) {
    const d = (i - peakIdx) / 24;
    out[i] = Math.exp(-d * d) * 0.95 + 0.05 * Math.random();
  }
  return out;
}

function clamp(x: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, x));
}
function round(x: number, p: number) {
  const m = Math.pow(10, p);
  return Math.round(x * m) / m;
}

// Encode the I-channel of the signal as a 16-bit PCM mono WAV, base64-encoded.
// This produces a real, browser-playable data URL for the AudioPlayer.
function encodeWavFromSignal(signal: SignalMatrix): string {
  const sampleRate = 8000;
  // Up-sample 128 floats into a longer buffer so playback is audible.
  const repeats = 32; // ~0.5s of audio
  const totalSamples = signal[0].length * repeats;
  const buffer = new ArrayBuffer(44 + totalSamples * 2);
  const view = new DataView(buffer);

  // RIFF header
  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + totalSamples * 2, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, "data");
  view.setUint32(40, totalSamples * 2, true);

  // Mix I and Q so it sounds modulation-distinct. Clip to int16 range.
  let off = 44;
  for (let r = 0; r < repeats; r++) {
    for (let n = 0; n < signal[0].length; n++) {
      const sample = signal[0][n] * 0.6 + signal[1][n] * 0.3;
      const s = Math.max(-1, Math.min(1, sample));
      view.setInt16(off, s * 32760, true);
      off += 2;
    }
  }

  // Base64 encode
  const bytes = new Uint8Array(buffer);
  let bin = "";
  for (let i = 0; i < bytes.byteLength; i++) bin += String.fromCharCode(bytes[i]);
  return typeof btoa !== "undefined" ? btoa(bin) : Buffer.from(bin, "binary").toString("base64");
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
}
