import streamlit as st
import torch
import torch.nn as nn
import torch.nn.functional as F
import pickle
import numpy as np
import plotly.graph_objects as go
import random
import time
from black_ops import TacticalToolkit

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

# --- 1. CYBERPUNK PAGE CONFIG & MASSIVE CSS INJECTION ---
st.set_page_config(page_title="DeepSense AI OS", layout="wide", page_icon="🌐", initial_sidebar_state="expanded")

st.markdown("""
    <style>
    @import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap');
    .stApp { 
        background-color: #03050a; color: #00f2fe; font-family: 'Share Tech Mono', monospace; cursor: crosshair;
        background-image: linear-gradient(rgba(0, 242, 254, 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 242, 254, 0.05) 1px, transparent 1px);
        background-size: 30px 30px;
    }
    header {background: transparent !important;}
    [data-testid="collapsedControl"] {color: #00f2fe !important;}
    footer {visibility: hidden;}
    [data-testid="stSidebar"] {
        background-color: rgba(5, 8, 15, 0.95); border-right: 2px solid #00f2fe; box-shadow: 5px 0 20px rgba(0, 242, 254, 0.15);
    }
    .stButton>button {
        background: rgba(0, 242, 254, 0.05); color: #00f2fe; border: 1px solid #00f2fe; border-radius: 0px;
        font-family: 'Share Tech Mono', monospace; font-size: 16px; letter-spacing: 2px; transition: all 0.2s ease-in-out; text-transform: uppercase; width: 100%; box-shadow: inset 0 0 10px rgba(0, 242, 254, 0.1);
    }
    .stButton>button:hover {
        background: rgba(0, 242, 254, 0.2); box-shadow: inset 0 0 20px rgba(0, 242, 254, 0.5), 0 0 15px rgba(0, 242, 254, 0.4); transform: scale(1.02); color: white; border-color: white;
    }
    .metric-card {
        background: rgba(10, 15, 25, 0.8); padding: 20px; border: 1px solid #1f2937; border-left: 5px solid #00f2fe; margin-bottom: 15px; transition: all 0.3s ease;
    }
    .metric-card:hover {
        border-color: #00f2fe; box-shadow: 0 0 20px rgba(0, 242, 254, 0.3), inset 0 0 10px rgba(0, 242, 254, 0.1); transform: translateY(-5px);
    }
    @keyframes blink { 0% {opacity: 1;} 50% {opacity: 0.2;} 100% {opacity: 1;} }
    .status-node {
        display: inline-block; width: 12px; height: 12px; background-color: #00ff41; border-radius: 50%; box-shadow: 0 0 10px #00ff41; animation: blink 1.5s infinite; margin-right: 10px;
    }
    .status-node-red { background-color: #ff003c; box-shadow: 0 0 10px #ff003c; }
    .auth-box {
        background: rgba(5, 10, 20, 0.9); border: 2px solid #00f2fe; padding: 50px; box-shadow: 0 0 30px rgba(0, 242, 254, 0.2), inset 0 0 20px rgba(0, 242, 254, 0.1); text-align: center; max-width: 500px; margin: 10vh auto;
    }
    .neon-text { color: #00f2fe; text-shadow: 0 0 8px #00f2fe; }
    .cyber-title { font-size: 2.5em; text-transform: uppercase; letter-spacing: 3px; color: #fff; text-shadow: 0 0 10px #00f2fe, 0 0 20px #00f2fe; }
    .rogue-alert { background: rgba(255, 0, 60, 0.2); border: 2px solid #ff003c; padding: 20px; color: white; text-align: center; animation: blink 1s infinite; font-size: 1.5em; font-weight: bold; margin-bottom: 15px;}
    </style>
""", unsafe_allow_html=True)

# --- 2. THE ARCHITECTURES ---
class RadioBrain(nn.Module):
    def __init__(self):
        super(RadioBrain, self).__init__()
        self.conv1 = nn.Conv1d(in_channels=2, out_channels=64, kernel_size=3, padding=1)
        self.pool1 = nn.MaxPool1d(kernel_size=2)
        self.conv2 = nn.Conv1d(in_channels=64, out_channels=128, kernel_size=3, padding=1)
        self.pool2 = nn.MaxPool1d(kernel_size=2)
        self.flatten = nn.Flatten()
        self.fc1 = nn.Linear(128 * 32, 256)
        self.dropout = nn.Dropout(0.5)
        self.fc2 = nn.Linear(256, 11)

    def forward(self, x):
        x = self.pool1(torch.relu(self.conv1(x)))
        x = self.pool2(torch.relu(self.conv2(x)))
        x = self.flatten(x)
        x = torch.relu(self.fc1(x))
        x = self.dropout(x)
        x = self.fc2(x)
        return x

class ResidualBlock(nn.Module):
    def __init__(self, channels):
        super(ResidualBlock, self).__init__()
        self.conv1 = nn.Conv1d(channels, channels, kernel_size=3, padding=1)
        self.bn1 = nn.BatchNorm1d(channels)
        self.relu = nn.ReLU()
        self.conv2 = nn.Conv1d(channels, channels, kernel_size=3, padding=1)
        self.bn2 = nn.BatchNorm1d(channels)
    def forward(self, x):
        residual = x 
        out = self.relu(self.bn1(self.conv1(x)))
        out = self.bn2(self.conv2(out))
        out += residual 
        out = self.relu(out)
        return out

class ResNetRadioBrain(nn.Module):
    def __init__(self):
        super(ResNetRadioBrain, self).__init__()
        self.input_layer = nn.Sequential(nn.Conv1d(2, 64, kernel_size=3, padding=1), nn.BatchNorm1d(64), nn.ReLU(), nn.MaxPool1d(2))
        self.res_block1 = ResidualBlock(64)
        self.res_block2 = ResidualBlock(64)
        self.middle_layer = nn.Sequential(nn.Conv1d(64, 128, kernel_size=3, padding=1), nn.BatchNorm1d(128), nn.ReLU(), nn.MaxPool1d(2))
        self.res_block3 = ResidualBlock(128)
        self.res_block4 = ResidualBlock(128)
        self.flatten = nn.Flatten()
        self.fc1 = nn.Linear(128 * 32, 256)
        self.bn_fc = nn.BatchNorm1d(256)
        self.dropout = nn.Dropout(0.5)
        self.fc2 = nn.Linear(256, 11)
    def forward(self, x):
        x = self.input_layer(x)
        x = self.res_block1(x)
        x = self.res_block2(x)
        x = self.middle_layer(x)
        x = self.res_block3(x)
        x = self.res_block4(x)
        x = self.flatten(x)
        x = torch.relu(self.bn_fc(self.fc1(x)))
        x = self.dropout(x)
        return self.fc2(x)

class ResNetTransformerBrain(nn.Module):
    def __init__(self):
        super(ResNetTransformerBrain, self).__init__()
        self.input_layer = nn.Sequential(nn.Conv1d(2, 64, kernel_size=3, padding=1), nn.BatchNorm1d(64), nn.ReLU(), nn.MaxPool1d(2))
        self.res_block1 = ResidualBlock(64)
        self.res_block2 = ResidualBlock(64)
        self.middle_layer = nn.Sequential(nn.Conv1d(64, 128, kernel_size=3, padding=1), nn.BatchNorm1d(128), nn.ReLU(), nn.MaxPool1d(2))
        self.res_block3 = ResidualBlock(128)
        self.res_block4 = ResidualBlock(128)
        
        encoder_layer = nn.TransformerEncoderLayer(d_model=128, nhead=8, dim_feedforward=256, batch_first=True, dropout=0.3)
        self.transformer = nn.TransformerEncoder(encoder_layer, num_layers=2)
        
        self.flatten = nn.Flatten()
        self.fc1 = nn.Linear(128 * 32, 256)
        self.bn_fc = nn.BatchNorm1d(256)
        self.dropout = nn.Dropout(0.5)
        self.fc2 = nn.Linear(256, 11)

    def forward(self, x):
        x = self.input_layer(x)
        x = self.res_block1(x)
        x = self.res_block2(x)
        x = self.middle_layer(x)
        x = self.res_block3(x)
        x = self.res_block4(x)
        
        x = x.permute(0, 2, 1) # Correct Axis Shift for Transformers
        x = self.transformer(x)
        x = x.permute(0, 2, 1) 
        
        x = self.flatten(x)
        x = torch.relu(self.bn_fc(self.fc1(x)))
        x = self.dropout(x)
        return self.fc2(x)

# --- 3. SECURE ASSET LOADING ---
@st.cache_resource(show_spinner=False)
def load_engine():
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    resnet_model = ResNetRadioBrain().to(device)
    baseline_model = RadioBrain().to(device)
    hybrid_model = ResNetTransformerBrain().to(device)
    ort_session = None
    
    try:
        resnet_model.load_state_dict(torch.load("best_resnet_brain.pth", map_location=device))
        baseline_model.load_state_dict(torch.load("best_radio_brain.pth", map_location=device))
        hybrid_model.load_state_dict(torch.load("best_transformer_brain.pth", map_location=device))
        
        resnet_model.eval()
        baseline_model.eval()
        hybrid_model.eval()
        
        if ONNX_AVAILABLE:
            try: ort_session = ort.InferenceSession("resnet_engine.onnx")
            except: pass
            
        return resnet_model, baseline_model, hybrid_model, ort_session, device, "TRIPLE-CORE ONLINE"
    except Exception as e:
        return resnet_model, baseline_model, hybrid_model, ort_session, device, "OFFLINE"

@st.cache_resource(show_spinner=False)
def load_firewall():
    try:
        with open("anomaly_firewall.pkl", "rb") as f:
            return pickle.load(f)
    except:
        return None

@st.cache_data(show_spinner=False)
def load_data():
    try:
        with open("data/RML2016.10a_dict.pkl", 'rb') as file:
            dataset = pickle.load(file, encoding='latin1')
        with open("label_encoder.pkl", "rb") as f:
            encoder = pickle.load(f)
        return dataset, encoder, "SECURED"
    except:
        return None, None, "CORRUPTED"

resnet_model, baseline_model, hybrid_model, ort_session, device, engine_status = load_engine()
firewall = load_firewall()
dataset, encoder, data_status = load_data()

# Session State Initialization
if 'authenticated' not in st.session_state: st.session_state.authenticated = False
if 'current_page' not in st.session_state: st.session_state.current_page = "login"
if 'current_signal' not in st.session_state: st.session_state.current_signal = None
if 'true_mod' not in st.session_state: st.session_state.true_mod = None
if 'true_snr' not in st.session_state: st.session_state.true_snr = None

# --- HELPER FUNCTIONS ---
def plot_confidence_matrix(probabilities, classes):
    fig = go.Figure(go.Bar(
        x=probabilities * 100, y=classes, orientation='h',
        marker=dict(color=probabilities, colorscale='teal', showscale=False)
    ))
    fig.update_layout(
        paper_bgcolor='rgba(0,0,0,0)', plot_bgcolor='rgba(0,0,0,0)',
        xaxis=dict(range=[0, 100], visible=False), yaxis=dict(autorange="reversed"),
        margin=dict(l=0, r=0, t=0, b=0), height=300, font=dict(family="Share Tech Mono", color="#e0e6ed")
    )
    return fig

def plot_radar(signal_data):
    x_axis = np.arange(128)
    fig = go.Figure()
    fig.add_trace(go.Scatter(x=x_axis, y=signal_data[0], mode='lines', name='I-CHAN', line=dict(color='#00f2fe', width=2)))
    fig.add_trace(go.Scatter(x=x_axis, y=signal_data[1], mode='lines', name='Q-CHAN', line=dict(color='#ff003c', width=2)))
    fig.update_layout(
        paper_bgcolor='rgba(0,0,0,0)', plot_bgcolor='rgba(10,15,25,0.8)',
        xaxis=dict(showgrid=True, gridcolor='#1f2937'), yaxis=dict(showgrid=True, gridcolor='#1f2937'),
        hovermode="x unified", margin=dict(l=0, r=0, t=10, b=0), height=300, font=dict(family="Share Tech Mono", color="#e0e6ed")
    )
    return fig

def plot_xai_radar(signal_data, heatmap):
    x_axis = np.arange(128)
    fig = go.Figure()
    fig.add_trace(go.Heatmap(z=[heatmap], x=x_axis, colorscale='Reds', showscale=False, opacity=0.5, hoverinfo='skip'))
    fig.add_trace(go.Scatter(x=x_axis, y=signal_data[0], mode='lines', name='I-CHAN', line=dict(color='#00f2fe', width=2)))
    fig.add_trace(go.Scatter(x=x_axis, y=signal_data[1], mode='lines', name='Q-CHAN', line=dict(color='#ff003c', width=2)))
    fig.update_layout(
        paper_bgcolor='rgba(0,0,0,0)', plot_bgcolor='rgba(10,15,25,0.8)',
        xaxis=dict(showgrid=True, gridcolor='#1f2937'), yaxis=dict(showgrid=True, gridcolor='#1f2937'),
        hovermode="x unified", margin=dict(l=0, r=0, t=10, b=0), height=300, font=dict(family="Share Tech Mono", color="#e0e6ed")
    )
    return fig

def plot_hologram(signal_data):
    x_axis = np.arange(128)
    hologram_fig = go.Figure(go.Scatter3d(
        x=x_axis, y=signal_data[0], z=signal_data[1],
        mode='lines', line=dict(color=x_axis, colorscale='viridis', width=5)
    ))
    hologram_fig.update_layout(
        scene=dict(
            xaxis_title='TIME', yaxis_title='I', zaxis_title='Q', bgcolor='rgba(0,0,0,0)',
            xaxis=dict(gridcolor='#1f2937', backgroundcolor='rgba(0,0,0,0)'),
            yaxis=dict(gridcolor='#1f2937', backgroundcolor='rgba(0,0,0,0)'),
            zaxis=dict(gridcolor='#1f2937', backgroundcolor='rgba(0,0,0,0)')
        ),
        paper_bgcolor='rgba(0,0,0,0)', margin=dict(l=0, r=0, t=0, b=0), height=300
    )
    return hologram_fig

# --- 4. PAGE LOGIC ---
def login_page():
    st.markdown("""
        <div class='auth-box'>
            <h1 class='cyber-title' style='margin-bottom: 0;'>DEEPSENSE OS</h1>
            <p style='color:#00f2fe; letter-spacing: 2px;'>TACTICAL SIGINT FRAMEWORK v3.1</p><br>
            <div style="display:flex; justify-content:center; align-items:center; margin-bottom: 20px;">
                <div class="status-node" style="background-color: #ff003c; box-shadow: 0 0 10px #ff003c;"></div>
                <span style="color: #ff003c; font-weight: bold; letter-spacing: 1px;">SYSTEM LOCKED</span>
            </div>
        </div>
    """, unsafe_allow_html=True)
    col1, col2, col3 = st.columns([1.5, 1, 1.5])
    with col2:
        auth_code = st.text_input("DECRYPTION KEY:", type="password")
        if st.button("INITIATE HANDSHAKE"):
            if auth_code == "admin": 
                st.session_state.authenticated = True
                st.session_state.current_page = "hub"
                st.rerun()
            else: st.error("HANDSHAKE FAILED: INVALID KEY")

def command_hub_page():
    st.markdown("<h1 class='cyber-title'>COMMAND NEXUS</h1><hr style='border-color:#00f2fe; opacity:0.3;'>", unsafe_allow_html=True)
    col1, col2, col3 = st.columns(3)
    with col1:
        st.markdown(f"<div class='metric-card'><h3 class='neon-text'>HARDWARE LINK</h3><hr style='border-color:#1f2937;'><div style='display:flex; align-items:center;'><div class='status-node'></div> <b>GPU:</b> {device.type.upper()}</div><br><div style='display:flex; align-items:center;'><div class='status-node'></div> <b>MEMORY:</b> ALLOCATED</div></div>", unsafe_allow_html=True)
    with col2:
        status_color = "#00ff41" if engine_status == "TRIPLE-CORE ONLINE" else "#ff003c"
        st.markdown(f"<div class='metric-card'><h3 class='neon-text'>NEURAL ENGINE</h3><hr style='border-color:#1f2937;'><div style='display:flex; align-items:center;'><div class='status-node' style='background-color:{status_color}; box-shadow: 0 0 10px {status_color};'></div> <b>STATUS:</b> {engine_status}</div><br><p><b>MODELS:</b> RESNET vs CNN vs HYBRID</p></div>", unsafe_allow_html=True)
    with col3:
        st.markdown(f"<div class='metric-card'><h3 class='neon-text'>DATA VAULT</h3><hr style='border-color:#1f2937;'><div style='display:flex; align-items:center;'><div class='status-node'></div> <b>STATE:</b> {data_status}</div><br><p><b>VECTORS:</b> 220,000</p></div>", unsafe_allow_html=True)

def simulation_page():
    st.markdown("<h1 class='cyber-title'>⚔️ SIMULATION: WARGAME</h1><hr style='border-color:#00f2fe; opacity:0.3;'>", unsafe_allow_html=True)
    if st.session_state.current_signal is None:
        st.warning(">> NO SIGNAL ACQUIRED. INITIATE INTERCEPT VIA SIDEBAR CONTROLS.")
        return

    st.markdown("<br>", unsafe_allow_html=True)
    jamming_active = st.toggle("⚠️ ACTIVATE HOSTILE EW JAMMER", key="jam_sim")
    
    if jamming_active:
        active_signal = TacticalToolkit.apply_cw_jamming(st.session_state.current_signal, intensity=2.0)
        st.markdown("<div class='rogue-alert'>🚨 EW JAMMER ACTIVE. CRITICAL SIGNAL DEGRADATION DETECTED. 🚨</div>", unsafe_allow_html=True)
    else:
        active_signal = st.session_state.current_signal

    col_rad1, col_rad2 = st.columns(2)
    with col_rad1:
        st.markdown("<h3 class='neon-text' style='text-align:center;'>LIVE RADAR</h3>", unsafe_allow_html=True)
        st.plotly_chart(plot_radar(active_signal), use_container_width=True)
        
        st.markdown("<h4 class='neon-text' style='text-align:center; margin-top:15px;'>🔊 INTERCEPT AUDIO</h4>", unsafe_allow_html=True)
        st.audio(TacticalToolkit.generate_rf_audio(active_signal), format="audio/wav")

    with col_rad2:
        st.markdown("<h3 class='neon-text' style='text-align:center;'>3D PHASE HOLOGRAM</h3>", unsafe_allow_html=True)
        st.plotly_chart(plot_hologram(active_signal), use_container_width=True)

    st.markdown(f"### TRUE TARGET: <span style='color:#ff003c;'>[ENCRYPTED]</span> @ {st.session_state.true_snr}dB", unsafe_allow_html=True)
    
    if st.button("🏁 INITIATE THREE-WAY INFERENCE RACE", use_container_width=True):
        st.success(f"**DECRYPTION COMPLETE: TRUE TARGET IS {st.session_state.true_mod}**")
        sig_tensor = torch.tensor(active_signal, dtype=torch.float32).unsqueeze(0).to(device)
        
        col1, col2, col3 = st.columns(3)
        
        with col1:
            st.markdown("<div class='metric-card'><h3>🧠 BASELINE CNN</h3><hr>", unsafe_allow_html=True)
            start_time = time.time()
            with torch.no_grad(): out_base = baseline_model(sig_tensor)
            base_time = (time.time() - start_time) * 1000
            prob_base = F.softmax(out_base[0], dim=0).cpu().numpy()
            pred_base_idx = torch.argmax(out_base).item()
            pred_base_mod = encoder.inverse_transform([pred_base_idx])[0]
            
            color = "#00ff41" if pred_base_mod == st.session_state.true_mod else "#ff003c"
            st.markdown(f"<h2 style='color:{color};'>{pred_base_mod} ({prob_base[pred_base_idx]*100:.1f}%)</h2>", unsafe_allow_html=True)
            st.caption(f"Latency: {base_time:.2f} ms")
            st.plotly_chart(plot_confidence_matrix(prob_base, encoder.classes_), use_container_width=True)
            st.markdown("</div>", unsafe_allow_html=True)

        with col2:
            st.markdown("<div class='metric-card' style='border-left: 5px solid #00ff41; box-shadow: 0 0 15px rgba(0, 255, 65, 0.2);'><h3>🚀 ADVANCED RESNET (CHAMPION)</h3><hr>", unsafe_allow_html=True)
            start_time = time.time()
            with torch.no_grad(): out_res = resnet_model(sig_tensor)
            res_time = (time.time() - start_time) * 1000
            prob_res = F.softmax(out_res[0], dim=0).cpu().numpy()
            pred_res_idx = torch.argmax(out_res).item()
            pred_res_mod = encoder.inverse_transform([pred_res_idx])[0]
            
            color = "#00ff41" if pred_res_mod == st.session_state.true_mod else "#ff003c"
            st.markdown(f"<h2 style='color:{color};'>{pred_res_mod} ({prob_res[pred_res_idx]*100:.1f}%)</h2>", unsafe_allow_html=True)
            st.caption(f"Latency: {res_time:.2f} ms (PyTorch VRAM)")
            st.plotly_chart(plot_confidence_matrix(prob_res, encoder.classes_), use_container_width=True)
            
            if XAI_AVAILABLE:
                st.markdown("<br><h5 class='neon-text' style='text-align:center;'>XAI GRAD-CAM</h5>", unsafe_allow_html=True)
                cam_engine = SignalGradCAM(resnet_model, resnet_model.res_block4.conv2)
                heatmap = cam_engine.generate_heatmap(sig_tensor, pred_res_idx)
                st.plotly_chart(plot_xai_radar(active_signal, heatmap), use_container_width=True)
            st.markdown("</div>", unsafe_allow_html=True)

        with col3:
            st.markdown("<div class='metric-card'><h3>👑 APEX HYBRID</h3><hr>", unsafe_allow_html=True)
            start_time = time.time()
            with torch.no_grad(): out_hybrid = hybrid_model(sig_tensor)
            hybrid_time = (time.time() - start_time) * 1000
            prob_hybrid = F.softmax(out_hybrid[0], dim=0).cpu().numpy()
            pred_hybrid_idx = torch.argmax(out_hybrid).item()
            pred_hybrid_mod = encoder.inverse_transform([pred_hybrid_idx])[0]
            
            color = "#00ff41" if pred_hybrid_mod == st.session_state.true_mod else "#ff003c"
            st.markdown(f"<h2 style='color:{color};'>{pred_hybrid_mod} ({prob_hybrid[pred_hybrid_idx]*100:.1f}%)</h2>", unsafe_allow_html=True)
            st.caption(f"Latency: {hybrid_time:.2f} ms (Self-Attention)")
            st.plotly_chart(plot_confidence_matrix(prob_hybrid, encoder.classes_), use_container_width=True)
            st.markdown("</div>", unsafe_allow_html=True)

def live_field_page():
    st.markdown("<h1 class='cyber-title'>📡 LIVE FIELD INTERCEPT</h1><hr style='border-color:#00f2fe; opacity:0.3;'>", unsafe_allow_html=True)
    
    col_up, col_sim = st.columns(2)
    with col_up:
        uploaded_file = st.file_uploader("DROP RAW INTERCEPT FILE (.npy)", type=['npy'])
    with col_sim:
        st.markdown("<br>", unsafe_allow_html=True)
        sweep_active = st.toggle("📡 INITIATE CONTINUOUS AIRWAVE SWEEP")
    
    jamming_active = st.toggle("⚠️ ACTIVATE HOSTILE EW JAMMER", key="jam_live")

    # Determine Active Signal Logic
    active_raw_sig = None

    if sweep_active and dataset is not None:
        keys = list(dataset.keys())
        rand_k = random.choice(keys)
        active_raw_sig = dataset[rand_k][random.randint(0, dataset[rand_k].shape[0]-1)]
    elif uploaded_file is not None:
        try:
            temp_sig = np.load(uploaded_file)
            if temp_sig.shape == (2, 128):
                active_raw_sig = temp_sig
            else:
                st.error("INCOMPATIBLE GEOMETRY: Array must be (2, 128)")
        except:
            st.error("CORRUPT PAYLOAD: Unable to parse .npy file")
        
    if active_raw_sig is not None:
        processed_sig = active_raw_sig
        
        if jamming_active:
            processed_sig = TacticalToolkit.apply_cw_jamming(active_raw_sig, intensity=2.0)
            st.markdown("<div class='rogue-alert'>🚨 EW JAMMER ACTIVE. FIREWALL OVERRIDDEN. CRITICAL SIGNAL DEGRADATION. 🚨</div>", unsafe_allow_html=True)

        if firewall is not None and not jamming_active:
            flat_sig = processed_sig.reshape(1, -1)
            is_anomaly = firewall.predict(flat_sig)[0] == -1
            if is_anomaly:
                st.markdown("<div class='rogue-alert'>⚠️ ROGUE TRANSMISSION DETECTED: ANOMALOUS RF SIGNATURE.<br>HALTING NEURAL PIPELINE.</div>", unsafe_allow_html=True)
                st.stop()
            else:
                st.success("✅ Firewall Check Passed: Standard Protocol Confirmed.")

        col_rad1, col_rad2 = st.columns(2)
        with col_rad1:
            st.markdown("<h3 class='neon-text' style='text-align:center;'>LIVE RADAR</h3>", unsafe_allow_html=True)
            st.plotly_chart(plot_radar(processed_sig), use_container_width=True)
            
            st.markdown("<h4 class='neon-text' style='text-align:center; margin-top:15px;'>🔊 INTERCEPT AUDIO</h4>", unsafe_allow_html=True)
            st.audio(TacticalToolkit.generate_rf_audio(processed_sig), format="audio/wav")
            
        with col_rad2:
            st.markdown("<h3 class='neon-text' style='text-align:center;'>3D PHASE HOLOGRAM</h3>", unsafe_allow_html=True)
            st.plotly_chart(plot_hologram(processed_sig), use_container_width=True)
        
        if st.button("⚡ EXECUTE BLIND NEURAL SCAN", use_container_width=True) or sweep_active:
            sig_tensor = torch.tensor(processed_sig, dtype=torch.float32).unsqueeze(0)
            
            col1, col2, col3 = st.columns(3)
            
            with col1:
                st.markdown("<div class='metric-card'><h3>🧠 BASELINE CNN</h3><hr>", unsafe_allow_html=True)
                start_time = time.time()
                with torch.no_grad(): out_base = baseline_model(sig_tensor.to(device))
                base_time = (time.time() - start_time) * 1000
                prob_base = F.softmax(out_base[0], dim=0).cpu().numpy()
                pred_base_idx = torch.argmax(out_base).item()
                pred_base_mod = encoder.inverse_transform([pred_base_idx])[0]
                
                st.markdown(f"<h2 style='color:#00f2fe;'>{pred_base_mod} ({prob_base[pred_base_idx]*100:.1f}%)</h2>", unsafe_allow_html=True)
                st.caption(f"Latency: {base_time:.2f} ms")
                st.plotly_chart(plot_confidence_matrix(prob_base, encoder.classes_), use_container_width=True)
                st.markdown("</div>", unsafe_allow_html=True)

            with col2:
                st.markdown("<div class='metric-card' style='border-left: 5px solid #00ff41; box-shadow: 0 0 15px rgba(0, 255, 65, 0.2);'><h3>🚀 ADVANCED RESNET</h3><hr>", unsafe_allow_html=True)
                start_time = time.time()
                
                if ort_session is not None:
                    ort_inputs = {ort_session.get_inputs()[0].name: sig_tensor.numpy()}
                    out_res_numpy = ort_session.run(None, ort_inputs)[0]
                    out_res = torch.tensor(out_res_numpy)
                    engine_used = "ONNX C++ Engine"
                else:
                    with torch.no_grad(): out_res = resnet_model(sig_tensor.to(device)).cpu()
                    engine_used = "PyTorch VRAM"
                    
                res_time = (time.time() - start_time) * 1000
                prob_res = F.softmax(out_res[0], dim=0).numpy()
                pred_res_idx = torch.argmax(out_res).item()
                pred_res_mod = encoder.inverse_transform([pred_res_idx])[0]
                
                st.markdown(f"<h2 style='color:#00f2fe;'>{pred_res_mod} ({prob_res[pred_res_idx]*100:.1f}%)</h2>", unsafe_allow_html=True)
                st.caption(f"Latency: {res_time:.2f} ms ({engine_used})")
                st.plotly_chart(plot_confidence_matrix(prob_res, encoder.classes_), use_container_width=True)
                
                if XAI_AVAILABLE:
                    st.markdown("<br><h5 class='neon-text' style='text-align:center;'>XAI GRAD-CAM</h5>", unsafe_allow_html=True)
                    cam_engine = SignalGradCAM(resnet_model, resnet_model.res_block4.conv2)
                    heatmap = cam_engine.generate_heatmap(sig_tensor.to(device), pred_res_idx)
                    st.plotly_chart(plot_xai_radar(processed_sig, heatmap), use_container_width=True)
                st.markdown("</div>", unsafe_allow_html=True)

            with col3:
                st.markdown("<div class='metric-card'><h3>👑 APEX HYBRID</h3><hr>", unsafe_allow_html=True)
                start_time = time.time()
                with torch.no_grad(): out_hybrid = hybrid_model(sig_tensor.to(device))
                hybrid_time = (time.time() - start_time) * 1000
                prob_hybrid = F.softmax(out_hybrid[0], dim=0).cpu().numpy()
                pred_hybrid_idx = torch.argmax(out_hybrid).item()
                pred_hybrid_mod = encoder.inverse_transform([pred_hybrid_idx])[0]
                
                st.markdown(f"<h2 style='color:#00f2fe;'>{pred_hybrid_mod} ({prob_hybrid[pred_hybrid_idx]*100:.1f}%)</h2>", unsafe_allow_html=True)
                st.caption(f"Latency: {hybrid_time:.2f} ms (PyTorch VRAM)")
                st.plotly_chart(plot_confidence_matrix(prob_hybrid, encoder.classes_), use_container_width=True)
                st.markdown("</div>", unsafe_allow_html=True)

        if sweep_active:
            time.sleep(2.0)
            st.rerun()

def analytics_page():
    st.markdown("<h1 class='cyber-title'>DIAGNOSTICS & TELEMETRY</h1><hr style='border-color:#00f2fe; opacity:0.3;'>", unsafe_allow_html=True)
    st.markdown("<p style='font-size:1.1em; color:#e0e6ed;'>This intelligence report validates the Advanced ResNet as the optimal edge-deployment architecture. Below is the empirical proof comparing it against baseline CNNs.</p><br>", unsafe_allow_html=True)
    
    col1, col2 = st.columns(2)
    with col1:
        st.markdown("<div class='metric-card'><h3 class='neon-text'>BLIND-SPOT MATRIX</h3><hr style='border-color:#1f2937;'><p>Evaluates precision across all 11 modulations. Identifies physical overlapping ambiguities (e.g., WBFM vs AM-DSB).</p></div>", unsafe_allow_html=True)
        try: st.image("confusion_matrix.png", use_container_width=True)
        except: st.warning("Matrix offline. File 'confusion_matrix.png' not found.")
    with col2:
        st.markdown("<div class='metric-card'><h3 class='neon-text'>STRESS DEGRADATION (S-CURVE)</h3><hr style='border-color:#1f2937;'><p>Proves ResNet's inductive bias superiority. At low SNR (-10dB), baseline CNNs fail, while ResNet retains structural lock.</p></div>", unsafe_allow_html=True)
        try: st.image("snr_stress_test.png", use_container_width=True)
        except: st.warning("S-Curve offline. File 'snr_stress_test.png' not found.")

# --- 5. MAIN ROUTING & INTERACTIVE SIDEBAR ---
if not st.session_state.authenticated:
    login_page()
else:
    with st.sidebar:
        st.markdown("<div style='display:flex; align-items:center; margin-bottom: 20px;'><div class='status-node'></div><span class='neon-text' style='font-size: 1.2em; font-weight: bold;'>UPLINK SECURE</span></div>", unsafe_allow_html=True)
        st.markdown("<h3 style='color:#888;'>SYSTEM DIRECTORY</h3>", unsafe_allow_html=True)
        
        if st.button("🌐 COMMAND NEXUS"): st.session_state.current_page = "hub"; st.rerun()
        if st.button("⚔️ SIMULATION: WARGAME"): st.session_state.current_page = "simulation"; st.rerun()
        if st.button("📡 LIVE: FIELD INTERCEPT"): st.session_state.current_page = "live_field"; st.rerun()
        if st.button("📊 DIAGNOSTICS"): st.session_state.current_page = "analytics"; st.rerun()
        
        st.markdown("<hr style='border-color:#1f2937;'>", unsafe_allow_html=True)
        
        if st.session_state.current_page == "simulation":
            with st.expander("⚙️ RADAR CONTROLS", expanded=True):
                if dataset is not None:
                    all_keys = list(dataset.keys())
                    unique_snrs = sorted(list(set([k[1] for k in all_keys])))
                    selected_snr = st.select_slider("ENVIRONMENT NOISE (SNR)", options=unique_snrs, value=18)
                    
                    if st.button("▶ ACQUIRE SIGNAL"):
                        valid_keys = [k for k in all_keys if k[1] == selected_snr]
                        random_category = random.choice(valid_keys)
                        signals = dataset[random_category]
                        st.session_state.current_signal = signals[random.randint(0, signals.shape[0]-1)]
                        st.session_state.true_mod = random_category[0]
                        st.session_state.true_snr = random_category[1]
                        st.rerun()
        
        with st.expander("🔒 SECURITY"):
            st.caption("Operator: ADMIN | Clearance: Lvl 5")
            if st.button("TERMINATE SESSION"):
                st.session_state.authenticated = False
                st.session_state.current_page = "login"
                st.rerun()

    if st.session_state.current_page == "hub": command_hub_page()
    elif st.session_state.current_page == "simulation": simulation_page()
    elif st.session_state.current_page == "live_field": live_field_page()
    elif st.session_state.current_page == "analytics": analytics_page()