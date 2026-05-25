import torch
import torch.nn as nn
import pickle
import numpy as np
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split
import warnings

warnings.filterwarnings("ignore")

# 1. Define the Empty Brain Shell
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

print("[SYSTEM] Loading Data and Extracting SNR profiles...")
filepath = "data/RML2016.10a_dict.pkl"
with open(filepath, 'rb') as file:
    dataset = pickle.load(file, encoding='latin1')

X, modulations, snrs = [], [], []
for category in dataset.keys():
    signals = dataset[category]
    X.append(signals)
    for _ in range(signals.shape[0]):
        modulations.append(category[0])
        # We must extract the SNR label for every single signal
        snrs.append(category[1])

X = np.vstack(X)
snrs = np.array(snrs)

with open("label_encoder.pkl", "rb") as f:
    encoder = pickle.load(f)
    
y_encoded = encoder.transform(modulations)

# Recreate the exact same 20% test vault, but this time keeping the SNR tags attached
_, X_test, _, y_test, _, snr_test = train_test_split(X, y_encoded, snrs, test_size=0.2, random_state=42)

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print("[SYSTEM] Booting Core Engine...")
model = RadioBrain().to(device)
model.load_state_dict(torch.load("best_radio_brain.pth"))
model.eval()

print("[SYSTEM] Administering SNR Stress Test. Running calculations...")

# Get all unique SNR levels (from -20 to +18)
unique_snrs = sorted(list(set(snr_test)))
acc_per_snr = []

with torch.no_grad():
    for snr in unique_snrs:
        # Isolate only the signals that match the current noise level
        indices = np.where(snr_test == snr)[0]
        X_snr = torch.tensor(X_test[indices], dtype=torch.float32).to(device)
        y_snr = torch.tensor(y_test[indices], dtype=torch.long).to(device)
        
        # Ask the AI to predict this specific noise batch
        outputs = model(X_snr)
        _, predicted = torch.max(outputs.data, 1)
        
        # Grade it
        correct = (predicted == y_snr).sum().item()
        accuracy = correct / len(indices)
        acc_per_snr.append(accuracy)
        print(f"SNR {snr:>3}dB: {accuracy*100:>5.2f}% Accuracy")

print("\n[SYSTEM] Rendering SNR Stress Curve...")

plt.figure(figsize=(10, 6))
# Scale the accuracy to percentage for a cleaner graph
acc_percent = [acc * 100 for acc in acc_per_snr]

plt.plot(unique_snrs, acc_percent, marker='o', linestyle='-', color='b', linewidth=2, markersize=8)
plt.axvline(x=0, color='r', linestyle='--', alpha=0.5, label='Zero Noise Threshold (0dB)')
plt.xlabel("Signal-to-Noise Ratio (SNR in dB)")
plt.ylabel("Classification Accuracy (%)")
plt.title("AI Performance Under Hardware Static Stress")
plt.grid(True)
plt.legend()
plt.tight_layout()
plt.savefig('snr_stress_test.png', dpi=300)
print("-> [SUCCESS] Diagnostic Image saved as 'snr_stress_test.png'!")