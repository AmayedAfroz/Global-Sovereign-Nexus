// Strict TypeScript contracts for the FastAPI backend (api.py).
// Sources of truth: api.py Pydantic models + mock_api_payloads.md.

export type SignalChannel = number[];

// [2, 128] matrix — I and Q channels, 128 timesteps.
// Tuple ensures exactly 2 channels at the type level.
export type SignalMatrix = [SignalChannel, SignalChannel];

export interface AuthRequest {
  username?: string;
  password?: string;
}

export interface AuthResponse {
  status: "authenticated";
}

export interface SystemHealth {
  status: string;
  hardware: string;
  data_vault: string;
}

export interface UploadInterceptResponse {
  signal_matrix: SignalMatrix;
}

export interface AcquireSignalResponse {
  modulation: string;
  snr: number;
  signal_matrix: SignalMatrix;
}

export interface InferenceRequest {
  signal_matrix: SignalMatrix;
  apply_jammer: boolean;
  use_onnx: boolean;
}

export interface ModelInferenceResult {
  prediction: string;
  confidence: number;
  latency_ms: number;
  engine_used: string;
  confidence_matrix: Record<string, number>;
  heatmap?: number[] | null;
}

export interface MultiModelResponse {
  status: "SUCCESS";
  true_modulation?: string | null;
  audio_base64?: string | null;
  baseline_cnn: ModelInferenceResult;
  advanced_resnet: ModelInferenceResult;
  apex_hybrid: ModelInferenceResult;
}

export class FirewallError extends Error {
  readonly kind = "FIREWALL_403" as const;
  constructor(public detail: string = "ROGUE TRANSMISSION DETECTED") {
    super(detail);
    this.name = "FirewallError";
  }
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public detail: string,
  ) {
    super(`API ${status}: ${detail}`);
    this.name = "ApiError";
  }
}
