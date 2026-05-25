import torch
import torch.nn as nn
import pickle
import numpy as np
import matplotlib.pyplot as plt
import os
import warnings

warnings.filterwarnings("ignore")

# --- 1. THE ARCHITECTURES (BLUEPRINTS) ---
class RadioBrain(nn.Module):
    def __init__(self):
        super(RadioBrain, self).__init__()
        self.conv1 = nn.Conv1d(2, 64, kernel_size=3, padding=1)
        self.pool1 = nn.MaxPool1d(kernel_size=2)
        self.conv2 = nn.Conv1d(64, 128, kernel_size=3, padding=1)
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
        return self.fc2(x)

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
        return self.relu(out)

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

# --- 2. EXECUTE BENCHMARKING ---
def run_benchmarks():
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"\n>> [SYSTEM] Initializing Scientific Benchmarking on {device.type.upper()}...")

    print(">> [DATA] Mounting Data Vault...")
    with open("label_encoder.pkl", "rb") as f:
        encoder = pickle.load(f)
    with open("data/RML2016.10a_dict.pkl", "rb") as f:
        dataset = pickle.load(f, encoding='latin1')

    print(">> [ENGINE] Mounting Dual-Core Neural Weights...")
    cnn = RadioBrain().to(device)
    resnet = ResNetRadioBrain().to(device)
    cnn.load_state_dict(torch.load("best_radio_brain.pth", map_location=device))
    resnet.load_state_dict(torch.load("best_resnet_brain.pth", map_location=device))
    cnn.eval()
    resnet.eval()

    snrs = sorted(list(set([k[1] for k in dataset.keys()])))
    cnn_acc_list, resnet_acc_list = [], []

    print("\n>> [TEST] Commencing Massive Stress Test (Iterating all noise levels)...")
    with torch.no_grad():
        for snr in snrs:
            # Gather all signals for this specific SNR level
            signals, labels = [], []
            for k in dataset.keys():
                if k[1] == snr:
                    signals.append(dataset[k])
                    labels.extend([k[0]] * dataset[k].shape[0])
            
            X = np.vstack(signals)
            y = encoder.transform(labels)
            
            X_tensor = torch.tensor(X, dtype=torch.float32).to(device)
            y_tensor = torch.tensor(y, dtype=torch.long).to(device)

            # Batch processing to prevent GPU memory overflow
            correct_cnn, correct_res, total = 0, 0, 0
            batch_size = 1000
            
            for i in range(0, len(X_tensor), batch_size):
                bx = X_tensor[i:i+batch_size]
                by = y_tensor[i:i+batch_size]
                
                _, pred_cnn = torch.max(cnn(bx), 1)
                _, pred_res = torch.max(resnet(bx), 1)
                
                correct_cnn += (pred_cnn == by).sum().item()
                correct_res += (pred_res == by).sum().item()
                total += by.size(0)
            
            acc_c = (correct_cnn / total) * 100
            acc_r = (correct_res / total) * 100
            cnn_acc_list.append(acc_c)
            resnet_acc_list.append(acc_r)
            
            print(f"  [SNR {snr:3d} dB] -> CNN: {acc_c:5.1f}% | ResNet: {acc_r:5.1f}%")

    # --- 3. RENDER HIGH-RES CYBERPUNK CHART ---
    print("\n>> [SYSTEM] Rendering Diagnostic S-Curve Matrix...")
    plt.style.use('dark_background')
    fig, ax = plt.subplots(figsize=(10, 6))
    
    # Plot Lines
    ax.plot(snrs, cnn_acc_list, marker='o', color='#ff003c', linewidth=2, label='Baseline CNN')
    ax.plot(snrs, resnet_acc_list, marker='s', color='#00ff41', linewidth=3, label='Advanced ResNet')
    
    # Styling
    ax.set_title('Neural Architecture Stress Degradation (Accuracy vs. SNR)', color='#00f2fe', fontsize=14, fontweight='bold', pad=15)
    ax.set_xlabel('Signal-to-Noise Ratio (dB)', color='#e0e6ed', fontsize=12)
    ax.set_ylabel('Classification Accuracy (%)', color='#e0e6ed', fontsize=12)
    ax.grid(color='#1f2937', linestyle='--', linewidth=0.5)
    ax.legend(facecolor='#050814', edgecolor='#00f2fe', fontsize=10)
    
    # Ticks
    plt.xticks(snrs, color='#888888')
    plt.yticks(np.arange(0, 110, 10), color='#888888')
    
    plt.tight_layout()
    plt.savefig("snr_stress_test.png", dpi=300, bbox_inches='tight', facecolor='#03050a')
    print(">> [SUCCESS] Saved 'snr_stress_test.png'. Report generation complete.")

if __name__ == "__main__":
    run_benchmarks()