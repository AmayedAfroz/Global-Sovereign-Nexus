import torch
import torch.nn as nn
import pickle
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.model_selection import train_test_split
from sklearn.metrics import confusion_matrix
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

print("[SYSTEM] Loading Data and Rebuilding Test Vault...")
filepath = "data/RML2016.10a_dict.pkl"
with open(filepath, 'rb') as file:
    dataset = pickle.load(file, encoding='latin1')

X, modulations = [], []
for category in dataset.keys():
    signals = dataset[category]
    X.append(signals)
    for _ in range(signals.shape[0]):
        modulations.append(category[0])

X = np.vstack(X)

with open("label_encoder.pkl", "rb") as f:
    encoder = pickle.load(f)
    
y_encoded = encoder.transform(modulations)

# Recreate the exact same 20% test vault (random_state=42 guarantees this)
_, X_test, _, y_test = train_test_split(X, y_encoded, test_size=0.2, random_state=42)

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
X_test_tensor = torch.tensor(X_test, dtype=torch.float32).to(device)

print("[SYSTEM] Booting Core Engine...")
model = RadioBrain().to(device)
model.load_state_dict(torch.load("best_radio_brain.pth"))
model.eval()

print("[SYSTEM] Administering Final Exam to generate Visual Diagnostics. Please wait...")
batch_size = 1024
all_preds = []

with torch.no_grad():
    for i in range(0, len(X_test_tensor), batch_size):
        batch_X = X_test_tensor[i:i+batch_size]
        outputs = model(batch_X)
        _, predicted = torch.max(outputs.data, 1)
        all_preds.extend(predicted.cpu().numpy())

print("[SYSTEM] Rendering Confusion Matrix...")
cm = confusion_matrix(y_test, all_preds)

plt.figure(figsize=(10, 8))
sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', 
            xticklabels=encoder.classes_, 
            yticklabels=encoder.classes_)
plt.title('AI Brain Diagnostic: Confusion Matrix')
plt.ylabel('True Radio Signal')
plt.xlabel('AI Predicted Signal')
plt.tight_layout()
plt.savefig('confusion_matrix.png', dpi=300)
print("-> [SUCCESS] Diagnostic Image saved as 'confusion_matrix.png'!")