import pickle
import numpy as np
import warnings
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import TensorDataset, DataLoader
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder

warnings.filterwarnings("ignore")

# --- 1. DATA INGESTION ---
print("[SYSTEM] Loading Data Vault...")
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

# --- 2. ADVANCED ARCHITECTURE: STABILIZED RESIDUAL BLOCKS ---
class ResidualBlock(nn.Module):
    def __init__(self, channels):
        super(ResidualBlock, self).__init__()
        self.conv1 = nn.Conv1d(channels, channels, kernel_size=3, padding=1)
        self.bn1 = nn.BatchNorm1d(channels) # Shock Absorber 1
        self.relu = nn.ReLU()
        self.conv2 = nn.Conv1d(channels, channels, kernel_size=3, padding=1)
        self.bn2 = nn.BatchNorm1d(channels) # Shock Absorber 2
        
    def forward(self, x):
        residual = x 
        out = self.conv1(x)
        out = self.bn1(out)
        out = self.relu(out)
        
        out = self.conv2(out)
        out = self.bn2(out)
        
        out += residual 
        out = self.relu(out)
        return out

class ResNetRadioBrain(nn.Module):
    def __init__(self):
        super(ResNetRadioBrain, self).__init__()
        self.input_layer = nn.Sequential(
            nn.Conv1d(2, 64, kernel_size=3, padding=1),
            nn.BatchNorm1d(64), # Stabilize the raw input
            nn.ReLU(),
            nn.MaxPool1d(2)
        )
        
        self.res_block1 = ResidualBlock(64)
        self.res_block2 = ResidualBlock(64)
        
        self.middle_layer = nn.Sequential(
            nn.Conv1d(64, 128, kernel_size=3, padding=1),
            nn.BatchNorm1d(128), # Stabilize the downsample
            nn.ReLU(),
            nn.MaxPool1d(2)
        )
        
        self.res_block3 = ResidualBlock(128)
        self.res_block4 = ResidualBlock(128)
        
        self.flatten = nn.Flatten()
        self.fc1 = nn.Linear(128 * 32, 256)
        self.bn_fc = nn.BatchNorm1d(256) # Final stabilization before the decision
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
        
        x = self.fc1(x)
        x = self.bn_fc(x)
        x = torch.relu(x)
        
        x = self.dropout(x)
        x = self.fc2(x)
        return x



# --- 3. THE TRAINING ENGINE ---
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
model = ResNetRadioBrain().to(device)

BATCH_SIZE = 1024 
train_dataset = TensorDataset(X_train_tensor, y_train_tensor)
train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True)

test_dataset = TensorDataset(X_test_tensor, y_test_tensor)
test_loader = DataLoader(test_dataset, batch_size=BATCH_SIZE, shuffle=False)

criterion = nn.CrossEntropyLoss()
optimizer = optim.Adam(model.parameters(), lr=0.001)

EPOCHS = 100 
best_accuracy = 0.0
save_path = "best_resnet_brain.pth" # Saving it as a new file so we don't overwrite the CNN!

print(f"\n[SYSTEM] Commencing RESNET Training on {device.type.upper()}...")

for epoch in range(EPOCHS):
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

    model.eval()
    correct_test, total_test = 0, 0
    with torch.no_grad(): 
        for batch_X, batch_y in test_loader:
            batch_X, batch_y = batch_X.to(device), batch_y.to(device)
            outputs = model(batch_X)
            _, predicted = torch.max(outputs.data, 1)
            total_test += batch_y.size(0)
            correct_test += (predicted == batch_y).sum().item()

    test_accuracy = 100 * correct_test / total_test
    print(f"Epoch {epoch+1:02d}/{EPOCHS} | Loss: {running_loss/len(train_loader):.4f} | Test Accuracy: {test_accuracy:.2f}%")

    if test_accuracy > best_accuracy:
        best_accuracy = test_accuracy
        torch.save(model.state_dict(), save_path)
        print(f" -> [ASSET SECURED] ResNet Core updated!")

print(f"\n[SYSTEM] ResNet Optimization Complete. Maximum Accuracy Achieved: {best_accuracy:.2f}%")