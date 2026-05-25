import pickle
import numpy as np
import warnings
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import TensorDataset, DataLoader
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
import os

warnings.filterwarnings("ignore")

# --- 1. DATA INGESTION & TENSOR FORGING ---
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
encoder = LabelEncoder()
y_encoded = encoder.fit_transform(modulations)

X_train, X_test, y_train, y_test = train_test_split(X, y_encoded, test_size=0.2, random_state=42)

X_train_tensor = torch.tensor(X_train, dtype=torch.float32)
y_train_tensor = torch.tensor(y_train, dtype=torch.long)
X_test_tensor = torch.tensor(X_test, dtype=torch.float32)
y_test_tensor = torch.tensor(y_test, dtype=torch.long)

# --- 2. AI ARCHITECTURE (THE BRAIN) ---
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

# --- 3. HARDWARE DEPLOYMENT & BATCHING ---
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
model = RadioBrain().to(device)

BATCH_SIZE = 1024 
train_dataset = TensorDataset(X_train_tensor, y_train_tensor)
train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True)

# Create a loader for the Final Exam data as well
test_dataset = TensorDataset(X_test_tensor, y_test_tensor)
test_loader = DataLoader(test_dataset, batch_size=BATCH_SIZE, shuffle=False)

# --- 4. THE OPTIMIZATION & CHECKPOINT ENGINE ---
criterion = nn.CrossEntropyLoss()
optimizer = optim.Adam(model.parameters(), lr=0.001)

EPOCHS = 50 
best_accuracy = 0.0
save_path = "best_radio_brain.pth"

print(f"\n[SYSTEM] Commencing FULL SCALE AI Training on {device.type.upper()} for {EPOCHS} Epochs...")

for epoch in range(EPOCHS):
    # 1. Training Phase
    model.train()
    running_loss = 0.0

    for batch_X, batch_y in train_loader:
        batch_X, batch_y = batch_X.to(device), batch_y.to(device)
        optimizer.zero_grad()
        outputs = model(batch_X)
        loss = criterion(outputs, batch_y)
        loss.backward()
        optimizer.step()
        running_loss += loss.item()

    # 2. Evaluation Phase (Taking the Final Exam)
    model.eval()
    correct_test = 0
    total_test = 0
    
    with torch.no_grad(): 
        for batch_X, batch_y in test_loader:
            batch_X, batch_y = batch_X.to(device), batch_y.to(device)
            outputs = model(batch_X)
            _, predicted = torch.max(outputs.data, 1)
            total_test += batch_y.size(0)
            correct_test += (predicted == batch_y).sum().item()

    test_accuracy = 100 * correct_test / total_test
    print(f"Epoch {epoch+1:02d}/{EPOCHS} | Loss: {running_loss/len(train_loader):.4f} | Test Accuracy: {test_accuracy:.2f}%")

    # 3. The Checkpoint System (Saving the Asset)
    if test_accuracy > best_accuracy:
        best_accuracy = test_accuracy
        # Save the physical brain file to the hard drive
        torch.save(model.state_dict(), save_path)
        # Also save the encoder so the AI remembers the text names ('QPSK', 'AM-DSB')
        with open("label_encoder.pkl", "wb") as f:
            pickle.dump(encoder, f)
        print(f" -> [ASSET SECURED] New high score! Brain saved to hard drive.")

print(f"\n[SYSTEM] Optimization Complete. Maximum Accuracy Achieved: {best_accuracy:.2f}%")
print(f"The Core Engine is secured. You can now close VS Code without losing your AI.")