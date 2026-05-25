"use client";

import clsx from "clsx";
import {
  DiagIcon,
  InterceptIcon,
  NeuralIcon,
  NexusIcon,
  SensoryIcon,
  WargameIcon,
} from "@/components/icons";
import { Pill } from "@/components/ui/Pill";
import { useSystemStore } from "@/store/useSystemStore";
import { useViewStore, ViewSection } from "@/store/useViewStore";
import { useRouter } from "next/navigation";

const PowerIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M5.636 5.636a9 9 0 1012.728 0M12 3v9" />
  </svg>
);

interface NavItem {
  id: ViewSection;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV: NavItem[] = [
  { id: "nexus", label: "Nexus", hint: "Command", icon: NexusIcon },
  { id: "wargame", label: "Wargame", hint: "EW Controls", icon: WargameIcon },
  { id: "neural", label: "Neural", hint: "Face-Off", icon: NeuralIcon },
  { id: "intercept", label: "Intercept", hint: "Live Sweep", icon: InterceptIcon },
  { id: "dropzone", label: "Forensics", hint: "Dropzone", icon: InterceptIcon },
  {
    id: "diagnostics",
    label: "Diagnostics",
    hint: "Stress Test",
    icon: DiagIcon,
  },
];

export function Sidebar() {
  const { section, setSection } = useViewStore();
  const continuousSweep = useSystemStore((s) => s.continuousSweep);
  const applyJammer = useSystemStore((s) => s.applyJammer);
  const useOnnx = useSystemStore((s) => s.useOnnx);
  const isSidebarOpen = useSystemStore((s) => s.isSidebarOpen);
  const logout = useSystemStore((s) => s.logout);
  const router = useRouter();

  return (
    <aside 
      className={clsx(
        "liquid-glass-rail relative z-10 flex shrink-0 flex-col border-r border-void-edge overflow-hidden transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
        isSidebarOpen ? "w-[240px]" : "w-0 border-none"
      )}
    >
      <div className="flex h-full w-[240px] flex-col">
        {/* Identity */}
      <div className="border-b border-void-edge px-5 py-5">
        <div className="flex items-center gap-2.5">
          <div className="relative h-6 w-6">
            <div className="absolute inset-0 rotate-45 border border-pulse/60" />
            <div className="absolute inset-[8px] rotate-45 bg-pulse" />
          </div>
          <div className="flex flex-col justify-center">
            <span className="font-hero text-[18px] font-black uppercase leading-[1.1] tracking-tight text-ink-50">
              Global<br/>
              <span className="text-pulse text-glow-pulse">Sovereign</span>
            </span>
            <span className="mt-1 font-mono text-[9px] uppercase tracking-widestest text-ink-400">
              NEXUS v1.0
            </span>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-5">
        <p className="px-2 pb-3 font-mono text-[9px] uppercase tracking-widestest text-ink-400">
          Sections
        </p>
        <ul className="flex flex-col gap-px">
          {NAV.map((item) => {
            const active = section === item.id;
            const Icon = item.icon;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={clsx(
                    "group relative flex w-full items-center gap-3 px-3 py-2.5 text-left",
                    "outline-none focus-visible:ring-1 focus-visible:ring-pulse/40",
                    // Kinetic slide + color transition
                    "transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]",
                    active
                      ? "translate-x-0 text-pulse"
                      : "text-ink-300 hover:translate-x-1 hover:text-pulse",
                  )}
                >
                  {/* Persistent glowing left-border for active item */}
                  {active && (
                    <span
                      className="absolute left-0 top-1 bottom-1 w-[2px] rounded-full bg-pulse"
                      style={{ boxShadow: "0 0 8px #00f2fe, 0 0 20px rgba(0,242,254,0.4)" }}
                    />
                  )}

                  <Icon
                    className={clsx(
                      "h-[16px] w-[16px] flex-shrink-0 transition-colors duration-200",
                      active ? "text-pulse" : "text-ink-400 group-hover:text-pulse",
                    )}
                  />
                  <div className="flex flex-1 flex-col leading-tight">
                    <span
                      className={clsx(
                        "font-mono text-[12px] font-medium uppercase tracking-wider transition-all duration-200",
                        active
                          ? "text-pulse"
                          : "group-hover:text-pulse",
                        // Glow on hover / active
                      )}
                      style={active ? { textShadow: "0 0 12px rgba(0,242,254,0.5)" } : {}}
                    >
                      {item.label}
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-widest text-ink-400">
                      {item.hint}
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Status footer */}
      <div className="border-t border-void-edge px-4 py-4">
        <p className="pb-3 font-mono text-[9px] uppercase tracking-widestest text-ink-400">
          System Flags
        </p>
        <div className="flex flex-col gap-1.5">
          <Pill tone={continuousSweep ? "pulse" : "neutral"}>
            Sweep · {continuousSweep ? "ON" : "OFF"}
          </Pill>
          <Pill tone={applyJammer ? "warn" : "neutral"}>
            EW · {applyJammer ? "ARMED" : "SAFE"}
          </Pill>
          <Pill tone={useOnnx ? "pulse" : "neutral"}>
            RT · {useOnnx ? "ONNX" : "PYTORCH"}
          </Pill>
        </div>
      </div>

      {/* Logout */}
      <div className="border-t border-void-edge px-4 py-4 mt-auto">
        <button
          onClick={() => {
            logout();
            router.push("/");
          }}
          className="group flex w-full items-center justify-center gap-2 rounded-md border border-void-edge bg-void px-3 py-2.5 transition-all duration-300 hover:border-alert hover:bg-alert/10"
        >
          <PowerIcon className="h-[14px] w-[14px] text-ink-400 group-hover:text-alert" />
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-ink-300 group-hover:text-alert">
            Terminate Session
          </span>
        </button>
      </div>
      </div>
    </aside>
  );
}
