import torch
import torch.nn as nn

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