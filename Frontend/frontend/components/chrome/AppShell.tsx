"use client";

import dynamic from "next/dynamic";
import { ReactNode } from "react";
import { Sidebar } from "@/components/chrome/Sidebar";
import { StatusBar } from "@/components/chrome/StatusBar";
import { FirewallAlert } from "@/components/system/FirewallAlert";
import { ErrorToast } from "@/components/system/ErrorToast";

const GlobalBackdrop3D = dynamic(
  () =>
    import("@/components/three/GlobalBackdrop3D").then(
      (m) => m.GlobalBackdrop3D,
    ),
  { ssr: false },
);

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen w-full bg-void">
      {/* Global 3D backdrop — fixed, full viewport, behind everything */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0"
        style={{ contain: "strict" }}
      >
        <GlobalBackdrop3D />
      </div>

      {/* Subtle grid wash on top of the 3D — adds technical texture */}
      <div className="pointer-events-none fixed inset-0 z-[1] bg-grid-fine bg-grid-64 opacity-30" />

      {/* Vignette overlays so glass panels read against bright 3D regions */}
      <div className="pointer-events-none fixed inset-0 z-[1] bg-gradient-to-b from-void/40 via-transparent to-void/60" />

      <Sidebar />
      <main className="relative z-10 flex flex-1 flex-col">
        <StatusBar />
        <div className="flex-1 overflow-y-auto px-8 py-8">{children}</div>
      </main>

      <FirewallAlert />
      <ErrorToast />
    </div>
  );
}
