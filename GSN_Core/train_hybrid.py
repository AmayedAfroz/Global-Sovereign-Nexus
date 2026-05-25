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
print(">> [SYSTEM] Mounting Data Vault...")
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

# Splitting data
X_train, X_test, y_train, y_test = train_test_split(X, y_encoded, test_size=0.2, random_state=42)

X_train_tensor = torch.tensor(X_train, dtype=torch.float32)
y_train_tensor = torch.tensor(y_train, dtype=torch.long)
X_test_tensor = torch.tensor(X_test, dtype=torch.float32)
y_test_tensor = torch.tensor(y_test, dtype=torch.long)

# --- 2. THE S.O.T.A HYBRID ARCHITECTURE ---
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

class ResNetTransformerBrain(nn.Module):
    def __init__(self):
        super(ResNetTransformerBrain, self).__init__()
        
        # STAGE 1: LOCAL FEATURE EXTRACTION (ResNet Microscope)
        self.input_layer = nn.Sequential(nn.Conv1d(2, 64, kernel_size=3, padding=1), nn.BatchNorm1d(64), nn.ReLU(), nn.MaxPool1d(2))
        self.res_block1 = ResidualBlock(64)
        self.res_block2 = ResidualBlock(64)
        self.middle_layer = nn.Sequential(nn.Conv1d(64, 128, kernel_size=3, padding=1), nn.BatchNorm1d(128), nn.ReLU(), nn.MaxPool1d(2))
        self.res_block3 = ResidualBlock(128)
        self.res_block4 = ResidualBlock(128)
        
        # STAGE 2: GLOBAL CONTEXT ENGINE (Self-Attention Transformer)
        # The ResNet outputs 128 feature channels over 32 timesteps. 
        # d_model matches the 128 channels. nhead=8 splits it into 8 parallel attention views.
        encoder_layer = nn.TransformerEncoderLayer(d_model=128, nhead=8, dim_feedforward=256, batch_first=True, dropout=0.3)
        self.transformer = nn.TransformerEncoder(encoder_layer, num_layers=2)
        
        # STAGE 3: CLASSIFICATION
        self.flatten = nn.Flatten()
        self.fc1 = nn.Linear(128 * 32, 256)
        self.bn_fc = nn.BatchNorm1d(256)
        self.dropout = nn.Dropout(0.5)
        self.fc2 = nn.Linear(256, 11)

    def forward(self, x):
        # 1. ResNet extracts physical shapes
        x = self.input_layer(x)
        x = self.res_block1(x)
        x = self.res_block2(x)
        x = self.middle_layer(x)
        x = self.res_block3(x)
        x = self.res_block4(x)
        
        # 2. Transformer Axis-Shift 
        # PyTorch Transformers read matrices as (Batch, Sequence, Features), 
        # but CNNs output (Batch, Features, Sequence). We must permute (flip) them.
        x = x.permute(0, 2, 1) 
        
        # 3. Apply Multi-Head Self-Attention
        x = self.transformer(x)
        
        # 4. Revert Axis and Classify
        x = x.permute(0, 2, 1)
        x = self.flatten(x)
        x = torch.relu(self.bn_fc(self.fc1(x)))
        x = self.dropout(x)
        return self.fc2(x)

# --- 3. THE OPTIMIZATION ENGINE ---
def train_hybrid():
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f">> [HARDWARE] Link established: {device.type.upper()}")
    
    model = ResNetTransformerBrain().to(device)
    
    BATCH_SIZE = 512 # Lowered from 1024 because Transformers eat more VRAM
    train_dataset = TensorDataset(X_train_tensor, y_train_tensor)
    train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True)
    
    test_dataset = TensorDataset(X_test_tensor, y_test_tensor)
    test_loader = DataLoader(test_dataset, batch_size=BATCH_SIZE, shuffle=False)
    
    criterion = nn.CrossEntropyLoss()
    # Transformers respond exceptionally well to the AdamW optimizer with weight decay
    optimizer = optim.AdamW(model.parameters(), lr=0.001, weight_decay=1e-4)
    
    EPOCHS = 50 
    best_accuracy = 0.0
    save_path = "best_transformer_brain.pth"
    
    print(f"\n>> [SYSTEM] Commencing S.O.T.A Hybrid Training Protocol...")
    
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
            
        # Evaluation Phase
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
        print(f"Epoch {epoch+1:02d}/{EPOCHS} | Loss: {running_loss/len(train_loader):.4f} | Accuracy: {test_accuracy:.2f}%")
        
        if test_accuracy > best_accuracy:
            best_accuracy = test_accuracy
            torch.save(model.state_dict(), save_path)
            print(f"  -> [UPGRADE] New hybrid weight baseline secured.")
            
    print(f"\n>> [COMPLETE] Hybrid Training Finished. Apex Accuracy: {best_accuracy:.2f}%")
    print(f">> Payload secured as '{save_path}'. Ready for OS Integration.")

if __name__ == "__main__":
    train_hybrid()