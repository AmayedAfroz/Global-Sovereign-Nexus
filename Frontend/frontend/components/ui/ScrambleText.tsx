"use client";

import { useEffect, useState, useRef } from "react";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&@!*^~<>?/\\|+=";

export function ScrambleText({
  text,
  scrambling = false,
  scrambleDuration = 3000,
}: {
  text: string;
  scrambling?: boolean;
  scrambleDuration?: number;
}) {
  const [display, setDisplay] = useState(text);
  const activeRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    // Always show latest text when not scrambling
    if (!scrambling) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      activeRef.current = false;
      startRef.current = null;
      setDisplay(text);
      return;
    }

    // New scramble session
    activeRef.current = true;
    startRef.current = null;

    const animate = (now: number) => {
      if (!activeRef.current) return;

      if (!startRef.current) startRef.current = now;
      const elapsed = now - startRef.current;

      if (elapsed >= scrambleDuration) {
        setDisplay(text);
        activeRef.current = false;
        return;
      }

      // Every ~50ms pick new random characters
      let scrambled = "";
      for (let i = 0; i < text.length; i++) {
        if (text[i] === " " || text[i] === "+" || text[i] === "-") {
          scrambled += text[i];
        } else {
          scrambled += CHARS[Math.floor(Math.random() * CHARS.length)];
        }
      }
      setDisplay(scrambled);
      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      activeRef.current = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [scrambling, text, scrambleDuration]);

  return (
    <span className="inline-block tabular-nums font-mono transition-opacity">
      {display}
    </span>
  );
}
