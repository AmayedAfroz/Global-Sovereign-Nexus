import pickle
import numpy as np
import os
import random

def extract_dummy_data():
    # 1. Create the output folder
    output_dir = "dummy_signals"
    os.makedirs(output_dir, exist_ok=True)
    
    print(">> Mounting Data Vault (Loading 600MB .pkl)...")
    try:
        with open("data/RML2016.10a_dict.pkl", "rb") as f:
            dataset = pickle.load(f, encoding="latin1")
    except FileNotFoundError:
        print("ERROR: Could not find data/RML2016.10a_dict.pkl")
        return

    keys = list(dataset.keys())
    print(">> Vault Mounted. Extracting 10 random telemetry files...")

    # 2. Extract 10 random signals
    for i in range(1, 11):
        # Pick random modulation and SNR
        random_key = random.choice(keys)
        mod_type, snr = random_key
        
        # Pick one random 2x128 wave from that category
        signals = dataset[random_key]
        random_idx = random.randint(0, signals.shape[0] - 1)
        single_signal = signals[random_idx]
        
        # Format the file name so they know what the AI *should* guess
        # Example: signal_1_QPSK_18dB.npy
        clean_mod = mod_type.decode('utf-8') if isinstance(mod_type, bytes) else mod_type
        filename = f"signal_{i}_{clean_mod}_{snr}dB.npy"
        filepath = os.path.join(output_dir, filename)
        
        np.save(filepath, single_signal)
        print(f"  [+] Extracted: {filename} ({os.path.getsize(filepath) / 1024:.1f} KB)")

    print(f"\n>> SUCCESS! You can now zip the '{output_dir}' folder and send it to your team.")

if __name__ == "__main__":
    extract_dummy_data()