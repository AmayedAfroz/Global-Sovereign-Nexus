import torch
import torch.nn as nn
import warnings

warnings.filterwarnings("ignore")

# --- 1. THE ARCHITECTURE BLUEPRINT ---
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

def compile_engine():
    print("\n>> [SYSTEM] Initiating ONNX C++ Compiler...")
    
    # 1. Load the PyTorch Model
    model = ResNetRadioBrain()
    model.load_state_dict(torch.load("best_resnet_brain.pth", map_location='cpu'))
    model.eval()
    
    # 2. Create a dummy signal (Batch Size 1, 2 Channels, 128 Timesteps)
    # The compiler needs this to map the exact mathematical pathways
    dummy_signal = torch.randn(1, 2, 128, requires_grad=True)
    
    # 3. Export to ONNX
    onnx_filename = "resnet_engine.onnx"
    print(f">> [PROCESS] Tracing neural pathways and optimizing graphs...")
    
    torch.onnx.export(
        model,                      # The PyTorch model
        dummy_signal,               # The dummy input
        onnx_filename,              # Output filename
        export_params=True,         # Store the trained weights inside the file
        opset_version=11,           # ONNX version
        do_constant_folding=True,   # Optimize the math by pre-calculating constants
        input_names=['input'],      # Name the input port
        output_names=['output'],    # Name the output port
        dynamic_axes={'input': {0: 'batch_size'}, 'output': {0: 'batch_size'}} # Allow dynamic batch sizes
    )
    
    print(f">> [SUCCESS] PyTorch model successfully compiled to {onnx_filename}!")

if __name__ == "__main__":
    compile_engine()