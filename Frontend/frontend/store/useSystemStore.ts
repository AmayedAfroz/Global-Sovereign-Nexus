import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import * as api from "@/lib/api";
import {
  AcquireSignalResponse,
  FirewallError,
  MultiModelResponse,
  SignalMatrix,
} from "@/types/api";

type AcquireSource = "synthetic" | "intercept";

interface SystemState {
  // auth
  isAuthenticated: boolean;
  authError: string | null;

  // signal under test
  currentSignal: SignalMatrix | null;
  currentModulation: string | null;
  currentSnr: number;
  signalSource: AcquireSource;

  // toggles
  applyJammer: boolean;
  useOnnx: boolean;
  continuousSweep: boolean;
  isSidebarOpen: boolean;

  // inference state
  lastInference: MultiModelResponse | null;
  engagementHistory: MultiModelResponse[];
  isInferring: boolean;
  isAcquiring: boolean;
  engagementCount: number;

  // firewall alert
  firewallAlert: string | null;

  // generic error surface
  errorMessage: string | null;

  // actions
  authenticate: (username?: string, password?: string) => Promise<void>;
  setSnr: (snr: number) => void;
  toggleJammer: () => void;
  toggleOnnx: () => void;
  toggleContinuousSweep: () => void;
  toggleSidebar: () => void;
  acquireSignal: (snr?: number) => Promise<void>;
  uploadIntercept: (file: File) => Promise<void>;
  executeInference: () => Promise<void>;
  dismissFirewall: () => void;
  dismissError: () => void;
  logout: () => void;
}

export const useSystemStore = create<SystemState>()(
  persist(
    (set, get) => ({
      isAuthenticated: false,
      authError: null,

      currentSignal: null,
      currentModulation: null,
      currentSnr: 10,
      signalSource: "synthetic",

      applyJammer: false,
      useOnnx: true,
      continuousSweep: false,
      isSidebarOpen: true,

      lastInference: null,
      engagementHistory: [],
      isInferring: false,
      isAcquiring: false,
      engagementCount: 0,

      firewallAlert: null,
      errorMessage: null,

      authenticate: async (username?: string, password?: string) => {
        set({ authError: null });
        try {
          await api.authenticate(username, password);
          set({ isAuthenticated: true });
        } catch (err) {
          const detail = err instanceof Error ? err.message : "HANDSHAKE FAILED";
          set({ authError: detail, isAuthenticated: false });
        }
      },

      setSnr: (snr) => set({ currentSnr: Math.max(-20, Math.min(18, Math.round(snr / 2) * 2)) }),

      toggleJammer: () => set((s) => ({ 
        applyJammer: !s.applyJammer,
        currentSignal: null,
        currentModulation: null,
        lastInference: null
      })),
      toggleOnnx: () => set((s) => ({ useOnnx: !s.useOnnx })),
      toggleContinuousSweep: () =>
        set((s) => ({ continuousSweep: !s.continuousSweep })),
      toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),

      acquireSignal: async (snrOverride?: number) => {
        let snr = snrOverride ?? get().currentSnr;
        snr = Math.max(-20, Math.min(18, Math.round(snr / 2) * 2));
        set({ isAcquiring: true, errorMessage: null, lastInference: null });
        try {
          // Run the API call and a minimum 5s timer in parallel (sweep animation duration)
          const [resp] = await Promise.all([
            api.acquireSignal(snr),
            new Promise((resolve) => setTimeout(resolve, 5000)), // <-- Change this value to adjust the sweep speed
          ]);

          set({
            currentSignal: resp.signal_matrix,
            currentModulation: resp.modulation,
            currentSnr: resp.snr,
            signalSource: "synthetic",
          });
        } catch (err) {
          set({
            errorMessage: err instanceof Error ? err.message : "ACQUIRE FAILED",
          });
        } finally {
          set({ isAcquiring: false });
        }
      },

      uploadIntercept: async (file: File) => {
        set({ isAcquiring: true, errorMessage: null });
        try {
          const resp = await api.uploadIntercept(file);
          set({
            currentSignal: resp.signal_matrix,
            currentModulation: null,
            signalSource: "intercept",
          });
        } catch (err) {
          set({
            errorMessage:
              err instanceof Error ? err.message : "UPLOAD FAILED",
          });
        } finally {
          set({ isAcquiring: false });
        }
      },

      executeInference: async () => {
        const { currentSignal, applyJammer, useOnnx } = get();
        if (!currentSignal) {
          set({ errorMessage: "NO SIGNAL ACQUIRED" });
          return;
        }
        set({ isInferring: true, errorMessage: null });
        try {
          const resp = await api.executeInference({
            signal_matrix: currentSignal,
            apply_jammer: applyJammer,
            use_onnx: useOnnx,
          });
          resp.true_modulation = get().currentModulation;
          set((state) => ({ 
            lastInference: resp, 
            engagementHistory: [resp, ...state.engagementHistory],
            engagementCount: state.engagementCount + 1 
          }));
        } catch (err) {
          if (err instanceof FirewallError) {
            set({ firewallAlert: err.detail });
          } else {
            set({
              errorMessage: err instanceof Error ? err.message : "INFERENCE FAILED",
            });
          }
        } finally {
          set({ isInferring: false });
        }
      },

      dismissFirewall: () => set({ firewallAlert: null }),
      dismissError: () => set({ errorMessage: null }),
      logout: () => set({
        isAuthenticated: false,
        currentSignal: null,
        currentModulation: null,
        lastInference: null,
        engagementHistory: [],
        engagementCount: 0,
        errorMessage: null,
        firewallAlert: null
      }),
    }),
    {
      name: "gsn-system-store",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({ isAuthenticated: state.isAuthenticated } as unknown as SystemState),
    }
  ));
