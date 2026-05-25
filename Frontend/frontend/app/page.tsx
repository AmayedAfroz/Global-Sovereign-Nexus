"use client";

import { AuthGate } from "@/components/auth/AuthGate";
import { AppShell } from "@/components/chrome/AppShell";
import { CommandNexus } from "@/components/sections/CommandNexus";
import { WargameControls } from "@/components/sections/WargameControls";
import { LiveIntercept } from "@/components/sections/LiveIntercept";
import { NeuralFaceOff } from "@/components/sections/NeuralFaceOff";
import { ForensicsDropzone } from "@/components/sections/ForensicsDropzone";
import { Diagnostics } from "@/components/sections/Diagnostics";
import { useViewStore } from "@/store/useViewStore";

export default function HomePage() {
  return (
    <AuthGate>
      <AppShell>
        <SectionRouter />
      </AppShell>
    </AuthGate>
  );
}

function SectionRouter() {
  const section = useViewStore((s) => s.section);
  switch (section) {
    case "nexus":
      return <CommandNexus />;
    case "wargame":
      return <WargameControls />;
    case "intercept":
      return <LiveIntercept />;
    case "dropzone":
      return <ForensicsDropzone />;
    case "neural":
      return <NeuralFaceOff />;
    case "diagnostics":
      return <Diagnostics />;
  }
}
