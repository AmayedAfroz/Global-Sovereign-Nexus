from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
import torch
import torch.nn.functional as F
import numpy as np
import pickle
import time
import base64
import io
import random
from typing import List, Dict, Optional

# --- NUCLEAR INTEGRATION IMPORTS ---
try:
    import onnxruntime as ort
    ONNX_AVAILABLE = True
except ImportError:
    ONNX_AVAILABLE = False

try:
    from xai_engine import SignalGradCAM
    XAI_AVAILABLE = True
except ImportError:
    XAI_AVAILABLE = False

from black_ops import TacticalToolkit
from your_models import RadioBrain, ResNetRadioBrain, ResNetTransformerBrain


# --- 1. THE API CONTRACTS ---
class SignalPayload(BaseModel):
    signal_matrix: List[List[float]] = Field(..., description="[2, 128] float array")
    apply_jammer: bool = Field(default=False)
    use_onnx: bool = Field(default=False, description="Trigger C++ Engine for Live Intercepts")

class ModelInferenceResult(BaseModel):
    prediction: str
    confidence: float
    latency_ms: float
    confidence_matrix: Dict[str, float]
    heatmap: Optional[List[float]] = None # For XAI Grad-CAM
    engine_used: str

class MultiModelResponse(BaseModel):
    status: str
    true_modulation: Optional[str] = None
    audio_base64: Optional[str] = None # For RF Sonification
    baseline_cnn: ModelInferenceResult
    advanced_resnet: ModelInferenceResult
    apex_hybrid: ModelInferenceResult

# --- 2. SERVER INITIALIZATION ---
app = FastAPI(title="DeepSense AI OS - Tactical API", version="3.2")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount the root directory so frontend can fetch confusion_matrix.png & snr_stress_test.png
app.mount("/static", StaticFiles(directory="."), name="static")

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
models_loaded = False

# --- 3. GLOBAL STATE ---
@app.on_event("startup")
async def load_neural_engines():
    global resnet, cnn, hybrid, ort_session, encoder, dataset, firewall, models_loaded
    try:
        resnet = ResNetRadioBrain().to(device)
        resnet.load_state_dict(torch.load("best_resnet_brain.pth", map_location=device))
        resnet.eval()

        cnn = RadioBrain().to(device)
        cnn.load_state_dict(torch.load("best_radio_brain.pth", map_location=device))
        cnn.eval()

        hybrid = ResNetTransformerBrain().to(device)
        hybrid.load_state_dict(torch.load("best_transformer_brain.pth", map_location=device))
        hybrid.eval()

        ort_session = ort.InferenceSession("resnet_engine.onnx") if ONNX_AVAILABLE else None

        with open("label_encoder.pkl", "rb") as f: encoder = pickle.load(f)
        with open("anomaly_firewall.pkl", "rb") as f: firewall = pickle.load(f)
        with open("data/RML2016.10a_dict.pkl", "rb") as f: dataset = pickle.load(f, encoding='latin1')

        models_loaded = True
        print(f"✅ SYSTEM BOOT: Neural Engines loaded on {device.type.upper()}")
    except Exception as e:
        print(f"❌ CRITICAL BOOT FAILURE: {e}")

# --- 4. ENDPOINTS ---
@app.post("/api/auth")
async def authenticate(key: dict):
    """Replicates the Streamlit login screen with dual input."""
    if (key.get("username") == "admin" and key.get("password") == "nexus") or \
       (key.get("username") == "Amayed" and key.get("password") == "GlobalSovereignNexus"): 
        return {"status": "authenticated"}
    raise HTTPException(status_code=401, detail="HANDSHAKE FAILED")

@app.get("/api/system-health")
async def system_health():
    if not models_loaded: raise HTTPException(status_code=503)
    status_str = "TRIPLE-CORE ONLINE" if ort_session else "PYTORCH ONLY"
    return {"status": status_str, "hardware": device.type.upper(), "data_vault": "SECURED"}

@app.post("/api/upload-intercept")
async def upload_intercept(file: UploadFile = File(...)):
    """Receives .npy files directly from the browser dropzone."""
    contents = await file.read()
    try:
        arr = np.load(io.BytesIO(contents))
        if arr.shape != (2, 128): raise ValueError
        return {"signal_matrix": arr.tolist()}
    except:
        raise HTTPException(status_code=400, detail="CORRUPT PAYLOAD OR INVALID GEOMETRY")

@app.get("/api/acquire-signal")
async def acquire_signal(snr: int):
    if not models_loaded: raise HTTPException(status_code=503)
    snr = max(-20, min(18, round(snr / 2.0) * 2))
    valid_keys = [k for k in dataset.keys() if k[1] == snr]
    target_key = random.choice(valid_keys)
    signals = dataset[target_key]
    target_signal = signals[random.randint(0, signals.shape[0]-1)]
    return {"modulation": target_key[0], "snr": target_key[1], "signal_matrix": target_signal.tolist()}

@app.post("/api/execute-inference", response_model=MultiModelResponse)
async def execute_inference(payload: SignalPayload):
    if not models_loaded: raise HTTPException(status_code=503)
    raw_signal = np.array(payload.signal_matrix, dtype=np.float32)
    
    # EW Jammer Override Logic
    active_signal = TacticalToolkit.apply_cw_jamming(raw_signal, intensity=2.0) if payload.apply_jammer else raw_signal
        
    # Firewall Logic
    if firewall is not None and not payload.apply_jammer:
        if firewall.predict(active_signal.reshape(1, -1))[0] == -1:
            raise HTTPException(status_code=403, detail="ROGUE TRANSMISSION DETECTED: Execution Halted.")

    sig_tensor = torch.tensor(active_signal).unsqueeze(0).to(device)
    results = {}

    # 1. Baseline CNN
    start = time.time()
    with torch.no_grad(): out_base = cnn(sig_tensor)
    prob_base = F.softmax(out_base[0], dim=0).cpu().numpy()
    pred_idx_base = torch.argmax(out_base).item()
    results["baseline_cnn"] = ModelInferenceResult(
        prediction=encoder.inverse_transform([pred_idx_base])[0],
        confidence=float(prob_base[pred_idx_base] * 100),
        latency_ms=round((time.time() - start) * 1000, 2),
        confidence_matrix={encoder.classes_[i]: float(prob_base[i]) for i in range(len(encoder.classes_))},
        engine_used="PyTorch VRAM"
    )

    # 2. Advanced ResNet (With ONNX & XAI support)
    start = time.time()
    heatmap_list = None
    if payload.use_onnx and ort_session is not None:
        ort_inputs = {ort_session.get_inputs()[0].name: sig_tensor.cpu().numpy()}
        out_res = torch.tensor(ort_session.run(None, ort_inputs)[0])
        engine = "ONNX C++ Engine"
    else:
        with torch.no_grad(): out_res = resnet(sig_tensor).cpu()
        engine = "PyTorch VRAM"
        
    prob_res = F.softmax(out_res[0], dim=0).numpy()
    pred_idx_res = torch.argmax(out_res).item()

    if XAI_AVAILABLE and engine == "PyTorch VRAM":
        cam = SignalGradCAM(resnet, resnet.res_block4.conv2)
        heatmap_list = cam.generate_heatmap(sig_tensor, pred_idx_res).tolist()

    results["advanced_resnet"] = ModelInferenceResult(
        prediction=encoder.inverse_transform([pred_idx_res])[0],
        confidence=float(prob_res[pred_idx_res] * 100),
        latency_ms=round((time.time() - start) * 1000, 2),
        confidence_matrix={encoder.classes_[i]: float(prob_res[i]) for i in range(len(encoder.classes_))},
        heatmap=heatmap_list,
        engine_used=engine
    )

    # 3. Apex Hybrid
    start = time.time()
    with torch.no_grad(): out_hybrid = hybrid(sig_tensor)
    prob_hybrid = F.softmax(out_hybrid[0], dim=0).cpu().numpy()
    pred_idx_hybrid = torch.argmax(out_hybrid).item()
    results["apex_hybrid"] = ModelInferenceResult(
        prediction=encoder.inverse_transform([pred_idx_hybrid])[0],
        confidence=float(prob_hybrid[pred_idx_hybrid] * 100),
        latency_ms=round((time.time() - start) * 1000, 2),
        confidence_matrix={encoder.classes_[i]: float(prob_hybrid[i]) for i in range(len(encoder.classes_))},
        engine_used="PyTorch VRAM (Self-Attention)"
    )

    # Base64 Encode Audio
    audio_bytes = TacticalToolkit.generate_rf_audio(active_signal)
    audio_b64 = base64.b64encode(audio_bytes.getvalue()).decode('utf-8')

    return MultiModelResponse(
        status="SUCCESS", audio_base64=audio_b64,
        baseline_cnn=results["baseline_cnn"],
        advanced_resnet=results["advanced_resnet"],
        apex_hybrid=results["apex_hybrid"]
    )