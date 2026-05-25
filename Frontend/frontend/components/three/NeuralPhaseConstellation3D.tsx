"use client";

import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";
import { SignalMatrix } from "@/types/api";

interface Props {
  signal: SignalMatrix | null;
  isAcquiring?: boolean;
  inferring?: boolean;
  className?: string;
}

export function NeuralPhaseConstellation3D({
  signal,
  isAcquiring = false,
  inferring = false,
  className,
}: Props) {
  const active = isAcquiring || inferring;

  return (
    <div className={`relative h-full w-full ${className ?? ""}`}>
      {/* Corner label */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 font-mono text-[9px] uppercase tracking-widestest text-ink-400">
        <span className="text-pulse">▣</span> NEURAL PHASE WAVEFORM
      </div>

      {/* State indicator */}
      <div className="pointer-events-none absolute right-4 top-4 z-10 font-mono text-[9px] uppercase tracking-widestest">
        {isAcquiring ? (
          <span className="text-alert animate-pulse-soft">◉ DECODING SIGNAL</span>
        ) : signal ? (
          <span className="text-live">● WAVEFORM RESOLVED</span>
        ) : (
          <span className="text-ink-400 animate-pulse-soft">○ GHOST WAVE — AWAITING SIGNAL</span>
        )}
      </div>

      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        style={{ background: "transparent" }}
      >
        <PerspectiveCamera makeDefault fov={55} position={[0, 1.2, 6]} />
        <ambientLight intensity={0.1} />
        <pointLight position={[0, 4, 4]} intensity={2} color="#00f2fe" distance={20} decay={2} />
        <pointLight position={[0, -4, 2]} intensity={0.5} color="#7df9c2" distance={12} decay={2} />
        <Waveform signal={signal} isAcquiring={isAcquiring} />
      </Canvas>

      {/* Neural Engine Progress Bars */}
      {active && <NeuralProgressBars />}
    </div>
  );
}

// ─── Constants ────────────────────────────────────────────────────────────────
const WAVE_SEGMENTS = 256;
const WAVE_WIDTH = 5.5;
const WAVE_HEIGHT = 1.8;

/**
 * Three visual states:
 *  IDLE     (signal===null, !acquiring): Ghost Wave — slow ambient static
 *  SWEEP    (isAcquiring===true):        Chaotic noise charging toward order
 *  RESOLVED (signal!==null, !acquiring): Real [2,128] I/Q waveform from backend
 */
function Waveform({
  signal,
  isAcquiring,
}: {
  signal: SignalMatrix | null;
  isAcquiring: boolean;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const timeRef = useRef(0);
  const sweepProgressRef = useRef(1); // 1 = fully resolved
  const wasSweepingRef = useRef(false);

  const geometry = useMemo(
    () => new THREE.PlaneGeometry(WAVE_WIDTH, WAVE_HEIGHT, WAVE_SEGMENTS, 1),
    []
  );

  useFrame((_, delta) => {
    timeRef.current += delta;

    if (isAcquiring) {
      if (!wasSweepingRef.current) {
        sweepProgressRef.current = 0; // snap to chaos on new sweep
        wasSweepingRef.current = true;
      }
      // Build order slowly over the 5s sweep window
      sweepProgressRef.current = Math.min(sweepProgressRef.current + delta / 5.0, 0.85);
    } else {
      if (wasSweepingRef.current) wasSweepingRef.current = false;
      sweepProgressRef.current = Math.min(sweepProgressRef.current + delta * 1.5, 1);
    }

    if (!meshRef.current) return;
    const geo = meshRef.current.geometry as THREE.PlaneGeometry;
    const pos = geo.attributes.position.array as Float32Array;
    const t = timeRef.current;
    const p = sweepProgressRef.current;
    const easedP = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

    const signalI = signal ? signal[0] : null;
    const signalQ = signal ? signal[1] : null;
    const N = signalI ? signalI.length : 0;
    const hasSignal = signalI !== null && N > 0;

    for (let i = 0; i <= WAVE_SEGMENTS; i++) {
      const u = i / WAVE_SEGMENTS;

      // Target shape: real signal or Ghost Wave idle sine
      let targetY = 0;
      if (hasSignal) {
        const idx = Math.min(Math.floor(u * N), N - 1);
        targetY = (signalI![idx] * 0.7 + signalQ![idx] * 0.3) * WAVE_HEIGHT * 0.5;
      } else {
        targetY = (
          Math.sin(u * Math.PI * 4.5 + t * 0.6) * 0.3
          + Math.sin(u * Math.PI * 11  + t * 0.35) * 0.18
          + Math.sin(u * Math.PI * 23  + t * 0.2)  * 0.1
          + Math.sin(u * Math.PI * 47  + t * 0.15) * 0.06
          + Math.sin(u * Math.PI * 1.2 + t * 0.08) * 0.12
        ) * WAVE_HEIGHT * 0.35;
      }

      // Chaos component (sweep phase)
      const noiseY = (
        Math.sin(u * 137.5 + t * 20) *
        Math.cos(u * 53.3  + t * 14) *
        Math.sin(u * 291.1 + t * 8)
      ) * WAVE_HEIGHT * 0.5;

      const finalY = THREE.MathUtils.lerp(noiseY, targetY, easedP);

      pos[i * 3 + 1]                       = finalY;        // top row
      pos[(WAVE_SEGMENTS + 1 + i) * 3 + 1] = finalY * 0.45; // bottom row
    }

    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
    meshRef.current.rotation.x = -0.35 + Math.sin(t * 0.15) * 0.05;
  });

  const isIdle = !signal && !isAcquiring;
  const mainColor = isIdle ? "#1a3a5c" : "#00f2fe";

  return (
    <>
      <mesh ref={meshRef} geometry={geometry} position={[0, 0, 0]}>
        <meshStandardMaterial
          color={mainColor}
          emissive={mainColor}
          emissiveIntensity={isIdle ? 0.15 : 0.5}
          roughness={0.2}
          metalness={0.6}
          transparent
          opacity={isIdle ? 0.55 : 0.85}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Wireframe ghost */}
      <mesh geometry={geometry} position={[0, 0, -0.01]}>
        <meshBasicMaterial
          color={mainColor}
          transparent
          opacity={isIdle ? 0.06 : 0.12}
          wireframe
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Ground glow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -WAVE_HEIGHT * 0.6, 0]}>
        <planeGeometry args={[WAVE_WIDTH * 1.2, 2]} />
        <meshBasicMaterial
          color="#00f2fe"
          transparent
          opacity={isIdle ? 0.015 : 0.04}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

// ─── Neural Progress Bars ─────────────────────────────────────────────────────
const ENGINES = [
  { label: "Baseline CNN",    color: "#7df9c2", delay: "0s"   },
  { label: "Advanced ResNet", color: "#00f2fe", delay: "0.4s", primary: true },
  { label: "Apex Hybrid",     color: "#a8b8d2", delay: "0.8s" },
];

function NeuralProgressBars() {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col gap-3 px-6 pb-6">
      {ENGINES.map(({ label, color, delay, primary }) => (
        <div key={label} className="flex flex-col gap-[5px]">
          <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-widest">
            <span style={{ color }}>{label}</span>
            <span className="animate-pulse-soft" style={{ color }}>CHARGING</span>
          </div>
          <div className="h-[3px] w-full overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
            <div
              style={{
                height: "100%",
                background: primary ? "linear-gradient(90deg, #00f2fe, #7df9c2)" : color,
                boxShadow: `0 0 8px ${color}, 0 0 20px ${color}40`,
                animation: `chargeBar 5.0s cubic-bezier(0.16,1,0.3,1) ${delay} forwards`,
                transform: "scaleX(0)",
                transformOrigin: "left",
              }}
            />
          </div>
        </div>
      ))}
      <style>{`
        @keyframes chargeBar {
          0%   { transform: scaleX(0); }
          100% { transform: scaleX(1); }
        }
      `}</style>
    </div>
  );
}
