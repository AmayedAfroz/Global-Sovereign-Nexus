"use client";

import { useState } from "react";
import { Panel } from "@/components/ui/Panel";
import { Pill } from "@/components/ui/Pill";
import { staticAssetUrl } from "@/lib/api";

const ARTIFACTS = [
  {
    file: "confusion_matrix.png",
    title: "Confusion Matrix",
    codename: "DIAG-CM",
    blurb: "Per-class accuracy across the RML2016.10A test split.",
  },
  {
    file: "snr_stress_test.png",
    title: "SNR Stress Test",
    codename: "DIAG-SS",
    blurb: "Accuracy curves across SNR ladders for each engine.",
  },
];

export function Diagnostics() {
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-widestest text-ink-400">
            Section 06 / Diagnostics
          </div>
          <h1 className="mt-1 font-display text-[32px] font-semibold uppercase tracking-wider text-ink-50">
            Forensics Vault
          </h1>
        </div>
        <div className="font-mono text-[10px] uppercase tracking-widest text-ink-400">
          STATIC ASSET STREAM
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {ARTIFACTS.map((a) => (
          <DiagnosticCard key={a.file} {...a} />
        ))}
      </div>
    </div>
  );
}

function DiagnosticCard({
  file,
  title,
  codename,
  blurb,
}: (typeof ARTIFACTS)[number]) {
  const [errored, setErrored] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const url = staticAssetUrl(file);

  return (
    <Panel
      title={title}
      trailing={
        errored ? (
          <Pill tone="alert">404 / Offline</Pill>
        ) : (
          <Pill tone={loaded ? "online" : "neutral"}>
            {loaded ? "Static OK" : "Fetching"}
          </Pill>
        )
      }
    >
      <div className="space-y-4">
        <div className="font-mono text-[10px] uppercase tracking-widestest text-ink-400">
          {codename}
        </div>
        <div className="relative aspect-[16/10] overflow-hidden border border-void-edge bg-void-deep">
          {!errored ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt={title}
              onLoad={() => setLoaded(true)}
              onError={() => setErrored(true)}
              className="absolute inset-0 h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full items-center justify-center font-mono text-[10px] uppercase tracking-widest text-alert">
              ⚠ ASSET UNAVAILABLE :: {file}
            </div>
          )}
        </div>
        <p className="font-mono text-[11px] uppercase tracking-wider text-ink-300">
          {blurb}
        </p>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="block font-mono text-[10px] uppercase tracking-widest text-ink-400 hover:text-pulse focus-visible:outline-none focus-visible:text-pulse"
        >
          → open at /static/{file}
        </a>
      </div>
    </Panel>
  );
}
