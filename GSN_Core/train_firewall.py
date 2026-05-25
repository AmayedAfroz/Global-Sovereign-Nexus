import pickle
import numpy as np
from sklearn.ensemble import IsolationForest
import warnings

warnings.filterwarnings("ignore")

def forge_firewall():
    print(">> [SYSTEM] Forging Zero-Day Rogue RF Firewall (Isolation Forest)...")
    print(">> [DATA] Mounting Data Vault...")
    
    with open("data/RML2016.10a_dict.pkl", "rb") as f:
        dataset = pickle.load(f, encoding='latin1')
        
    # Extract healthy/normal signals to define the "baseline"
    normal_signals = []
    
    # ENGINEERING TRICK: We only train the anomaly detector on relatively clean signals (SNR >= 0dB).
    # This forces the forest to learn the actual geometric shape of real radio waves, 
    # rather than learning what pure static looks like.
    for key in dataset.keys():
        if key[1] >= 0: 
            normal_signals.append(dataset[key][:300]) # Grab 300 waves from each category
            
    X_train = np.vstack(normal_signals)
    
    # Flatten the matrices from (N, 2, 128) to (N, 256) for the Isolation Forest
    X_train_flat = X_train.reshape(X_train.shape[0], -1)
    
    print(f">> [TRAIN] Ingesting {X_train_flat.shape[0]} normal RF signatures...")
    
    # Initialize the Anomaly Detector
    # contamination=0.01 means we program the AI to treat the weirdest 1% of data as outliers
    firewall = IsolationForest(n_estimators=150, contamination=0.01, random_state=42, n_jobs=-1)
    
    # Train the model
    firewall.fit(X_train_flat)
    
    print(">> [SAVE] Securing Firewall Weights...")
    with open("anomaly_firewall.pkl", "wb") as f:
        pickle.dump(firewall, f)
        
    print(">> [SUCCESS] 'anomaly_firewall.pkl' forged and ready for deployment.")

if __name__ == "__main__":
    forge_firewall()