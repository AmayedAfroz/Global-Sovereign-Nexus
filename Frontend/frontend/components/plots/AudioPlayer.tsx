"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PlayIcon } from "@/components/icons";

interface AudioPlayerProps {
  audioBase64: string | null | undefined;
}

export function AudioPlayer({ audioBase64 }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  const src = useMemo(() => {
    if (!audioBase64) return null;
    return `data:audio/wav;base64,${audioBase64}`;
  }, [audioBase64]);

  useEffect(() => {
    setPlaying(false);
    if (audioRef.current) audioRef.current.load();
  }, [src]);

  if (!src) {
    return (
      <div className="flex h-full items-center justify-center font-mono text-[11px] uppercase tracking-widest text-ink-400">
        // RUN INFERENCE TO ENCODE RF AUDIO
      </div>
    );
  }

  function toggle() {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      el.play();
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  }

  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widestest text-ink-400">
        <span>// RF SONIFICATION · 8KHZ MONO</span>
        <span className={playing ? "text-pulse animate-pulse-soft" : ""}>
          {playing ? "TRANSMITTING" : "STANDBY"}
        </span>
      </div>

      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause" : "Play"}
          className="hud-corners group relative flex h-12 w-12 shrink-0 items-center justify-center border border-pulse/60 bg-pulse/10 text-pulse transition-colors hover:bg-pulse/20 active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pulse/50"
        >
          {playing ? (
            <span className="flex gap-1">
              <span className="h-3 w-1 bg-pulse" />
              <span className="h-3 w-1 bg-pulse" />
            </span>
          ) : (
            <PlayIcon className="h-4 w-4 translate-x-[1px]" />
          )}
        </button>

        <audio
          ref={audioRef}
          src={src}
          controls
          onEnded={() => setPlaying(false)}
          className="flex-1 [&::-webkit-media-controls-panel]:bg-void-shell [&::-webkit-media-controls-current-time-display]:text-pulse"
          style={{ height: 36 }}
        />
      </div>

      <Waveform playing={playing} />
    </div>
  );
}

function Waveform({ playing }: { playing: boolean }) {
  const bars = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => 0.2 + Math.abs(Math.sin(i * 0.7)) * 0.8),
    [],
  );
  return (
    <div className="flex h-8 items-end gap-[2px] overflow-hidden border-t border-void-edge pt-2">
      {bars.map((h, i) => (
        <div
          key={i}
          style={{
            height: `${h * 100}%`,
            animationDelay: `${i * 30}ms`,
          }}
          className={`flex-1 bg-gradient-to-t from-pulse-deep to-pulse ${playing ? "animate-pulse-soft" : "opacity-30"}`}
        />
      ))}
    </div>
  );
}
