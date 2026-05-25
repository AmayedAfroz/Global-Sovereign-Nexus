import { create } from "zustand";

export type ViewSection =
  | "nexus"
  | "wargame"
  | "intercept"
  | "dropzone"
  | "neural"
  | "diagnostics";

interface ViewState {
  section: ViewSection;
  setSection: (s: ViewSection) => void;
}

export const useViewStore = create<ViewState>((set) => ({
  section: "nexus",
  setSection: (section) => set({ section }),
}));
