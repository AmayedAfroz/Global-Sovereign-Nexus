# GLOBAL SOVEREIGN NEXUS (GSN)
Tactical Signal Intelligence (SIGINT) Terminal & Multi-Core Neural Inference Engine

## 1. Project Overview
The Global Sovereign Nexus (GSN) is an end-to-end, military-grade Signal Intelligence OS. Designed to ingest continuous Radio Frequency (RF) telemetry, the system operates as a tactical intelligence terminal capable of autonomously classifying 11 complex modulation schemes in high-noise environments (down to -20dB SNR). The architecture utilizes a custom Triple-Core AI backend, real-time unsupervised anomaly detection, and a highly asynchronous React-based frontend to render complex baseband I/Q data into human-readable 2D radars and 3D Phase Holograms.

## 2. Technical Stack
* **Deep Learning Core:** PyTorch, Scikit-Learn
* **Backend Infrastructure:** Python 3, FastAPI, Uvicorn
* **Hardware Acceleration:** NVIDIA CUDA, C++ ONNX Runtime (Opset 11)
* **Frontend Architecture:** Next.js 14 (App Router), React 18, TypeScript (Strict Mode)
* **State Management:** Zustand 5
* **Visual Analytics:** Tailwind CSS 3, Plotly.js (SSR Bypassed), Three.js (React Three Fiber / WebGL)

## 3. The Triple-Core Neural Architecture
Rather than relying on a single classifier, the GSN backend dynamically routes incoming RF tensors through three distinct, purpose-built neural engines simultaneously:

1. **Baseline 1D-CNN (RadioBrain):** The foundational engine. Standard 2D convolutions are incompatible with time-series RF data, so this model utilizes 1D convolutions to slide across the 128 timesteps, extracting temporal features from the I and Q channels simultaneously. It serves as the baseline for high-SNR environments.

2. **Advanced ResNet (ResNetRadioBrain):** Engineered to survive chaotic atmospheric interference. Deepening a standard CNN leads to vanishing gradients; this model utilizes custom Residual Blocks with injected 1D Batch Normalization. These layers act as mathematical "shock absorbers," allowing the network to maintain a structural lock on geometries even when the signal is severely degraded by static noise.

3. **Apex Hybrid (ResNetTransformerBrain):** A State-of-the-Art architecture built for extreme signal degradation. It utilizes the ResNet as a local feature extractor to output 128 feature channels. A critical tensor axis-shift feeds these spatial features into a 2-layer TransformerEncoder. Utilizing 8 parallel Multi-Head Self-Attention heads, it learns global contextual relationships across the entire electromagnetic wave.

## 4. Tactical System Features
* **Zero-Day Anomaly Firewall:** An unsupervised Isolation Forest algorithm trained exclusively on clean waveforms. It mathematically isolates unrecognized or rogue RF signatures and triggers an HTTP 403 intercept, halting the pipeline before the neural networks can hallucinate a false classification.
* **C++ ONNX Acceleration:** The PyTorch ResNet is serialized into an ONNX runtime, bypassing standard Python interpreter micro-latencies to execute live matrix multiplications in C++, achieving a 13.0ms inference speed.
* **Explainable AI (XAI):** Integrated Grad-CAM (Gradient-weighted Class Activation Mapping) reverse-engineers the ResNet's final convolutional layer. It generates saliency heatmaps overlaid on the 2D UI radar to visually explain which geometric crests triggered the AI's classification.
* **Electronic Warfare (EW) Simulator:** A built-in tactical toolkit that injects high-intensity Continuous Wave (CW) jamming tones directly into the baseband I/Q matrices to test the AI's structural resilience.

## 5. System Setup & Data Dependency
Because of GitHub's strict file size limitations, the master 600MB training dataset is excluded from this repository. Before running the backend, you must manually supply the data vault.

1. Clone this repository to your local machine.
2. Obtain the `RML2016.10a_dict.pkl` dataset.
3. Place this `.pkl` file directly into the `GSN_Core/data/` directory.

## 6. Execution Instructions
The GSN utilizes a decoupled microservices architecture. You must boot the backend API and the frontend OS in two separate terminal instances.

### Booting the Neural Backend
Navigate to the core directory, activate your Python environment, and start the FastAPI ASGI server:
1. `cd GSN_Core`
2. Activate your virtual environment (e.g., `gsn_env\Scripts\activate` on Windows).
3. `python -m uvicorn api:app --reload --port 8000`

### Booting the DeepSense OS (Frontend)
Open a new terminal session, navigate to the Next.js directory, install dependencies, and launch the development server:
1. `cd Frontend/frontend`
2. `npm install`
3. `npm run dev`

## 7. Operator Authentication
Once both servers are actively running, navigate to `http://localhost:3000` in your web browser. 

The terminal requires a secure handshake to access the tactical UI. You may authenticate using either set of credentials:

* **Master Operator:**
  * ID: `Amayed`
  * Passphrase: `GlobalSovereignNexus`

* **Default Administrator:**
  * ID: `admin`
  * Passphrase: `nexus`

## 8. Architecture Documentation
For comprehensive details regarding the signal mathematics, hardware thermal telemetry, model training loss curves, and system testing, please review the complete engineering report located in the root directory: **`Latex_Report.pdf`**.


## 9. Licensing & Commercial Use
The Global Sovereign Nexus (GSN) is available under a dual-licensing model.

**Open Source (SSPL):**
This project is open-source and released under the **Server Side Public License (SSPL) v1**. You are free to use, modify, and distribute this software for personal or educational purposes. However, if you offer this software as a service to third parties, the SSPL strictly requires you to open-source the entirety of your surrounding service architecture.

**Proprietary Commercial License:**
Entities wishing to integrate the GSN into proprietary, closed-source, or commercial production environments without complying with the SSPL must obtain a separate Commercial License. 

*For commercial licensing inquiries, contact Amayed Afroz directly.*

