import numpy as np
from scipy.io.wavfile import write
import io

class TacticalToolkit:
    @staticmethod
    def apply_cw_jamming(signal_matrix, intensity=1.5):
        """
        Injects a Hostile Continuous Wave (CW) Jamming tone into the raw I/Q signal.
        """
        t = np.arange(signal_matrix.shape[1])
        
        # Forge the jamming frequency
        jammer_i = intensity * np.sin(2 * np.pi * 0.2 * t)
        jammer_q = intensity * np.cos(2 * np.pi * 0.2 * t)
        
        # Overlay the jammer onto the original signal
        jammed_signal = np.copy(signal_matrix)
        jammed_signal[0] += jammer_i
        jammed_signal[1] += jammer_q
        
        return jammed_signal

    @staticmethod
    def generate_rf_audio(signal_matrix):
        """
        Converts 2D radio matrices into a playable stereo audio buffer.
        I-Channel -> Left Ear | Q-Channel -> Right Ear
        """
        # 1. Tile the 128-timestep wave to make it long enough to hear (~1.5 seconds)
        i_chan = np.tile(signal_matrix[0], 100)
        q_chan = np.tile(signal_matrix[1], 100)
        
        # 2. Normalize to 16-bit Audio PCM scale
        max_i = np.max(np.abs(i_chan))
        max_q = np.max(np.abs(q_chan))
        
        # Avoid division by zero on dead signals
        if max_i > 0: i_chan = i_chan / max_i
        if max_q > 0: q_chan = q_chan / max_q
            
        i_audio = np.int16(i_chan * 32767)
        q_audio = np.int16(q_chan * 32767)
        
        # 3. Interleave into a Stereo Track
        stereo = np.column_stack((i_audio, q_audio))
        
        # 4. Write to a virtual memory buffer (no need to save physical .wav files)
        audio_buffer = io.BytesIO()
        write(audio_buffer, 8000, stereo) # 8000 Hz sample rate (standard telecom)
        audio_buffer.seek(0)
        
        return audio_buffer

# Quick test to ensure the tools work
if __name__ == "__main__":
    print(">> [SYSTEM] Testing Black Ops Toolkit...")
    dummy_signal = np.random.randn(2, 128)
    
    jammed = TacticalToolkit.apply_cw_jamming(dummy_signal)
    print(f">> [JAMMER] Signal geometry corrupted. New Max Amplitude: {np.max(jammed):.2f}")
    
    audio = TacticalToolkit.generate_rf_audio(dummy_signal)
    print(f">> [SONAR] Audio matrix generated in RAM. Buffer size: {audio.getbuffer().nbytes} bytes.")
    print(">> [SUCCESS] Toolkit ready for UI integration.")