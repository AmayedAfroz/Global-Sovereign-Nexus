"use client";

import dynamic from "next/dynamic";

const Plot = dynamic(() => import("./plotlyClient"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center font-mono text-[10px] uppercase tracking-widest text-pulse/70 animate-pulse-soft">
      // PLOTLY KERNEL WARMING UP
    </div>
  ),
});

export default Plot;
