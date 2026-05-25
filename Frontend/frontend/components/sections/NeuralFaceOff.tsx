"use client";

import dynamic from "next/dynamic";
import { Panel } from "@/components/ui/Panel";
import { Pill } from "@/components/ui/Pill";
import { Button } from "@/components/ui/Button";
import { InferenceCard } from "@/components/sections/InferenceCard";
import { useSystemStore } from "@/store/useSystemStore";
import { useViewStore } from "@/store/useViewStore";

const NeuralCoresVisualizer = dynamic(
  () =>
    import("@/components/three/NeuralCoresVisualizer").then(
      (m) => m.NeuralCoresVisualizer,
    ),
  { ssr: false, loading: () => <CanvasFallback /> },
);

export function NeuralFaceOff() {
  const lastInference = useSystemStore((s) => s.lastInference);
  const isInferring = useSystemStore((s) => s.isInferring);
  const currentSignal = useSystemStore((s) => s.currentSignal);
  const executeInference = useSystemStore((s) => s.executeInference);
  const setSection = useViewStore((s) => s.setSection);

  if (!lastInference) {
    return (
      <div className="space-y-6">
        <Heading active={false} />
        <Panel className="flex h-[420px] items-center justify-center" flush>
          <div className="flex flex-col items-center gap-4 px-6 text-center">
            <div className="font-mono text-[10px] uppercase tracking-widestest text-ink-400 animate-pulse-soft">
              No engagement
            </div>
            <h3 className="font-mono text-[20px] font-medium uppercase tracking-wider text-ink-50">
              Triple-core face-off awaits
            </h3>
            <p className="max-w-[440px] font-mono text-[12px] uppercase tracking-wider text-ink-400">
              Once a signal is acquired and inference is executed, the CNN,
              ResNet and Hybrid engines will face off here.
            </p>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                onClick={() => setSection("intercept")}
              >
                Acquire Signal →
              </Button>
              {currentSignal && (
                <Button
                  onClick={() => executeInference()}
                  loading={isInferring}
                >
                  Run Now
                </Button>
              )}
            </div>
          </div>
        </Panel>
      </div>
    );
  }

  const entries = [
    {
      key: "cnn",
      title: "Baseline CNN",
      codename: "RB-01",
      result: lastInference.baseline_cnn,
      rank: 1 as const,
    },
    {
      key: "resnet",
      title: "Advanced ResNet",
      codename: "RB-04",
      result: lastInference.advanced_resnet,
      rank: 2 as const,
    },
    {
      key: "hybrid",
      title: "Apex Hybrid",
      codename: "RB-09",
      result: lastInference.apex_hybrid,
      rank: 3 as const,
    },
  ];
  const winnerKey = entries.reduce((acc, e) =>
    e.result.confidence > acc.result.confidence ? e : acc,
  ).key;

  const cores = entries.map((e) => ({
    key: e.key,
    title: e.title,
    codename: e.codename,
    confidence: e.result.confidence,
    prediction: e.result.prediction,
    isWinner: e.key === winnerKey,
  }));

  return (
    <div className="space-y-6">
      <Heading active />

      {/* Hero 3D core visualization */}
      <Panel title="Tri-Core Engagement" flush>
        <div className="relative h-[300px] w-full overflow-hidden">
          <NeuralCoresVisualizer cores={cores} />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 font-mono text-[10px] uppercase tracking-widestest">
            <div className="flex items-center gap-3">
              <Pill tone="online">{lastInference.status}</Pill>
              <span className="text-ink-400">
                {lastInference.advanced_resnet.heatmap
                  ? "XAI saliency live"
                  : "no XAI"}
              </span>
            </div>
            <div className="pointer-events-auto">
              <Button
                variant="ghost"
                loading={isInferring}
                onClick={() => executeInference()}
              >
                Re-engage →
              </Button>
            </div>
          </div>
          {/* Engine labels under each core */}
          <div className="pointer-events-none absolute inset-x-0 top-3 grid grid-cols-3 gap-4 px-6 font-mono text-[9px] uppercase tracking-widestest text-ink-400">
            {cores.map((c) => (
              <div
                key={c.key}
                className="flex flex-col items-center gap-0.5 text-center"
              >
                <span>{c.codename}</span>
                <span
                  className={
                    c.isWinner
                      ? "text-[12px] tracking-wider text-pulse"
                      : "text-[12px] tracking-wider text-ink-200"
                  }
                >
                  {c.title}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Panel>

      {/* Detailed cards */}
      <div className="grid grid-cols-3 gap-4">
        {entries.map((e, i) => (
          <div
            key={e.key}
            className="animate-fade-up"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <InferenceCard
              title={e.title}
              codename={e.codename}
              result={e.result}
              rank={e.rank}
              isWinner={e.key === winnerKey}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function Heading({ active }: { active: boolean }) {
  return (
    <div className="flex items-end justify-between">
      <div>
        <div className="font-mono text-[10px] uppercase tracking-widestest text-ink-400">
          Section 03 / Neural Face-Off
        </div>
        <h1 className="mt-1 font-display text-[32px] font-semibold uppercase tracking-wider text-ink-50">
          Triple-Core Inference
        </h1>
      </div>
      <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400">
        {active ? "ENGAGED" : "STANDBY"}
      </div>
    </div>
  );
}

function CanvasFallback() {
  return (
    <div className="grid h-full w-full place-items-center font-mono text-[10px] uppercase tracking-widestest text-ink-400">
      <span className="animate-pulse-soft">▰ INITIALIZING TRI-CORE</span>
    </div>
  );
}
