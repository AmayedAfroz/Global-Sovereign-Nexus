import torch
import torch.nn as nn
import pickle
import numpy as np
import random
import warnings

warnings.filterwarnings("ignore")

# 1. Define the empty Brain Shell (PyTorch needs to know the physical shape of the brain to load the weights)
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

# 2. Hardware Bridge & Asset Loading
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
model = RadioBrain().to(device)

print("[SYSTEM] Loading Core Engine from secure storage...")
model.load_state_dict(torch.load("best_radio_brain.pth"))
model.eval() # Lock the brain into 'Prediction Only' mode

with open("label_encoder.pkl", "rb") as f:
    encoder = pickle.load(f)

# 3. Simulating a Live Radio Interception
print("Fetching a random intercepted radio signal...")
with open("data/RML2016.10a_dict.pkl", 'rb') as file:
    dataset = pickle.load(file, encoding='latin1')

# Grab one random category and one random signal
random_category = random.choice(list(dataset.keys()))
true_modulation = random_category[0]
true_snr = random_category[1]
signals = dataset[random_category]
target_signal = signals[random.randint(0, signals.shape[0]-1)]

# Format it for the GPU (Shape: 1 signal, 2 channels, 128 time-steps)
signal_tensor = torch.tensor(target_signal, dtype=torch.float32).unsqueeze(0).to(device)

# 4. The Live Prediction
with torch.no_grad():
    output = model(signal_tensor)
    predicted_index = torch.argmax(output).item()
    predicted_modulation = encoder.inverse_transform([predicted_index])[0]

print("\n--- INFERENCE RESULTS ---")
print(f"Signal Noise Level (SNR): {true_snr}")
print(f"True Signal Type: {true_modulation}")
print(f"AI Predicted:     {predicted_modulation}")

if true_modulation == predicted_modulation:
    print("Status: [SUCCESS] Target Identified Correctly!")
else:
    print("Status: [FAILED] Misidentified.")