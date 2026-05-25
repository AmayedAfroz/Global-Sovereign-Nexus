import {
  AcquireSignalResponse,
  ApiError,
  AuthResponse,
  FirewallError,
  InferenceRequest,
  MultiModelResponse,
  SystemHealth,
  UploadInterceptResponse,
} from "@/types/api";
import {
  buildAcquire,
  buildInference,
  buildUploadResponse,
  HEALTH_FIXTURE,
  shouldFireFirewall,
} from "@/lib/mockData";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

// When the FastAPI backend (api.py) isn't reachable, set
// NEXT_PUBLIC_USE_MOCK=true in .env.local to drive the UI from local
// fixtures defined in mock_api_payloads.md. When the backend lands, flip
// this off (or unset it) and the same fetchers go straight to /api/* with
// no other code changes required.
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

const MOCK_LATENCY_MS = 280;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function parseDetail(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { detail?: string };
    return body.detail ?? res.statusText;
  } catch {
    return res.statusText;
  }
}

export async function authenticate(username?: string, password?: string): Promise<AuthResponse> {
  if (USE_MOCK) {
    await sleep(MOCK_LATENCY_MS);
    if (username !== "admin" || password !== "nexus") throw new ApiError(401, "HANDSHAKE FAILED");
    return { status: "authenticated" };
  }
  const res = await fetch(`${API_BASE}/api/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) throw new ApiError(res.status, await parseDetail(res));
  return (await res.json()) as AuthResponse;
}

export async function getSystemHealth(): Promise<SystemHealth> {
  if (USE_MOCK) {
    await sleep(MOCK_LATENCY_MS);
    return HEALTH_FIXTURE;
  }
  const res = await fetch(`${API_BASE}/api/system-health`, { cache: "no-store" });
  if (!res.ok) throw new ApiError(res.status, await parseDetail(res));
  return (await res.json()) as SystemHealth;
}

export async function acquireSignal(snr: number): Promise<AcquireSignalResponse> {
  if (USE_MOCK) {
    await sleep(180);
    return buildAcquire(snr);
  }
  const res = await fetch(`${API_BASE}/api/acquire-signal?snr=${snr}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new ApiError(res.status, await parseDetail(res));
  return (await res.json()) as AcquireSignalResponse;
}

export async function uploadIntercept(file: File): Promise<UploadInterceptResponse> {
  if (USE_MOCK) {
    await sleep(MOCK_LATENCY_MS);
    return buildUploadResponse(file);
  }
  const form = new FormData();
  form.append("file", file); // exact field name required by api.py
  const res = await fetch(`${API_BASE}/api/upload-intercept`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw new ApiError(res.status, await parseDetail(res));
  return (await res.json()) as UploadInterceptResponse;
}

export async function executeInference(
  payload: InferenceRequest,
): Promise<MultiModelResponse> {
  if (USE_MOCK) {
    await sleep(420);
    if (shouldFireFirewall(payload.apply_jammer)) {
      throw new FirewallError("ROGUE TRANSMISSION DETECTED: Execution Halted.");
    }
    return buildInference(
      payload.signal_matrix,
      payload.apply_jammer,
      payload.use_onnx,
    );
  }
  const res = await fetch(`${API_BASE}/api/execute-inference`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (res.status === 403) {
    throw new FirewallError(await parseDetail(res));
  }
  if (!res.ok) throw new ApiError(res.status, await parseDetail(res));
  return (await res.json()) as MultiModelResponse;
}

export function staticAssetUrl(filename: string): string {
  return `${API_BASE}/static/${filename}`;
}
