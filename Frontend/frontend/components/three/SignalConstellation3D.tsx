"use client";

import { useRef, useMemo, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  Float,
  Line,
  Sparkles,
  PerspectiveCamera,
  Html,
} from "@react-three/drei";
import * as THREE from "three";
import { SignalMatrix } from "@/types/api";

interface Props {
  signal: SignalMatrix | null;
  confidence?: number; // 0..100
  jammer?: boolean;
  firewall?: boolean;
  inferring?: boolean;
  prediction?: string | null;
  className?: string;
}

const COL = {
  pulse: new THREE.Color("#00f2fe"),
  live: new THREE.Color("#7df9c2"),
  warn: new THREE.Color("#ffb454"),
  alert: new THREE.Color("#ff3b6b"),
  ink: new THREE.Color("#a8b8d2"),
};

/**
 * Hero 3D constellation. Plots the I/Q phase trajectory of the active signal
 * as a glowing point cloud + connecting trail through (I, Q, t) space, with
 * ambient particles, an auto-rotating camera, and live state reactions:
 *  - jammer:    amber tint, axes shift to warn color
 *  - firewall:  red flash, scene desaturates
 *  - inferring: pulse intensifies, trail flickers
 */
export function SignalConstellation3D({
  signal,
  confidence = 0,
  jammer = false,
  firewall = false,
  inferring = false,
  prediction,
  className,
}: Props) {
  const accent = firewall ? COL.alert : jammer ? COL.warn : COL.pulse;

  return (
    <div className={`relative h-full w-full ${className ?? ""}`}>
      <Canvas
        className="r3f-canvas"
        dpr={[1, 2]}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        style={{ background: "transparent" }}
      >
        <PerspectiveCamera makeDefault fov={42} position={[3.4, 2.6, 4.4]} />
        <color attach="background" args={["#03050a"]} />
        <fog attach="fog" args={["#03050a", 9, 22]} />

        {/* Lighting — moody but readable */}
        <ambientLight intensity={0.18} color="#a8b8d2" />
        <pointLight position={[6, 6, 6]} intensity={1.6} color="#00f2fe" />
        <pointLight position={[-6, -3, -4]} intensity={0.8} color="#7df9c2" />
        <pointLight
          position={[0, 0, 0]}
          intensity={inferring ? 2.0 : 0.4}
          color={accent.getHexString().padStart(6, "0").startsWith("0") ? "#00f2fe" : `#${accent.getHexString()}`}
          distance={8}
          decay={2}
        />

        <Scene
          signal={signal}
          accent={accent}
          confidence={confidence}
          inferring={inferring}
          firewall={firewall}
        />

        <Sparkles
          count={140}
          scale={[14, 8, 14]}
          size={1.4}
          speed={0.18}
          opacity={0.55}
          color="#7df9c2"
        />
        <Sparkles
          count={80}
          scale={[18, 10, 18]}
          size={0.8}
          speed={0.06}
          opacity={0.4}
          color="#00f2fe"
        />

        <OrbitControls
          enablePan={false}
          enableZoom
          minDistance={3.6}
          maxDistance={9}
          autoRotate
          autoRotateSpeed={firewall ? 0 : 0.45}
          dampingFactor={0.08}
          enableDamping
        />
      </Canvas>

      {/* Faint scan overlay layer */}
      <div className="scan-overlay opacity-50" />

      {/* Corner readouts */}
      <div className="pointer-events-none absolute left-3 top-3 flex gap-4 font-mono text-[9px] uppercase tracking-widestest text-ink-400">
        <span>
          <span className="text-pulse">▣</span> CONSTELLATION ⋅ I/Q/T
        </span>
        {signal && (
          <span>
            <span className="text-ink-300">{signal[0].length}</span> SAMPLES
          </span>
        )}
      </div>
      <div className="pointer-events-none absolute right-3 top-3 font-mono text-[9px] uppercase tracking-widestest text-ink-400">
        {firewall ? (
          <span className="text-alert animate-pulse-soft">⚠ TRANSMISSION SEALED</span>
        ) : inferring ? (
          <span className="text-pulse animate-pulse-soft">▰ INFERENCE LIVE</span>
        ) : signal ? (
          <span className="text-live">● PAYLOAD LOCKED</span>
        ) : (
          <span>○ CHANNEL IDLE</span>
        )}
      </div>
      {prediction && !firewall && (
        <div className="pointer-events-none absolute bottom-3 left-3 flex flex-col gap-1 font-mono uppercase">
          <span className="text-[9px] tracking-widestest text-ink-400">
            CLASSIFIED
          </span>
          <span className="text-[18px] font-medium tracking-wider text-pulse">
            {prediction}
          </span>
          {confidence > 0 && (
            <span className="text-[9px] tracking-widestest text-ink-300">
              CONFIDENCE · {confidence.toFixed(1)}%
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function Scene({
  signal,
  accent,
  confidence,
  inferring,
  firewall,
}: {
  signal: SignalMatrix | null;
  accent: THREE.Color;
  confidence: number;
  inferring: boolean;
  firewall: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const trailRef = useRef<THREE.LineSegments>(null);
  const pointsRef = useRef<THREE.Points>(null);

  // Build geometry from the signal matrix
  const { positions, trailGeom, axisLines } = useMemo(() => {
    const N = 128;
    const SCALE_IQ = 1.6;
    const SCALE_T = 0.05; // 128 * 0.05 = 6.4 units depth, centered
    const positions = new Float32Array(N * 3);
    const linePts: number[] = [];

    if (signal && signal[0].length === N && signal[1].length === N) {
      for (let i = 0; i < N; i++) {
        const z = (i - N / 2) * SCALE_T;
        const x = signal[0][i] * SCALE_IQ;
        const y = signal[1][i] * SCALE_IQ;
        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;
        if (i > 0) {
          // segment from prev to this
          linePts.push(positions[(i - 1) * 3], positions[(i - 1) * 3 + 1], positions[(i - 1) * 3 + 2]);
          linePts.push(x, y, z);
        }
      }
    } else {
      // Idle placeholder ring
      for (let i = 0; i < N; i++) {
        const t = (i / N) * Math.PI * 2;
        positions[i * 3] = Math.cos(t) * 0.7;
        positions[i * 3 + 1] = Math.sin(t) * 0.7;
        positions[i * 3 + 2] = (i - N / 2) * SCALE_T;
      }
    }

    const trailGeom = new THREE.BufferGeometry();
    trailGeom.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(linePts, 3),
    );

    // Axis lines: I, Q, T axes through origin
    const A = 2.4;
    const T = N * SCALE_T * 0.5;
    const axisLines = new THREE.BufferGeometry();
    axisLines.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [
          -A, 0, 0, A, 0, 0, // I axis
          0, -A, 0, 0, A, 0, // Q axis
          0, 0, -T, 0, 0, T, // T axis
        ],
        3,
      ),
    );

    return { positions, trailGeom, axisLines };
  }, [signal]);

  // Animation loop
  useFrame((_, delta) => {
    if (groupRef.current && firewall) {
      // Shake on firewall
      groupRef.current.position.x = (Math.random() - 0.5) * 0.04;
      groupRef.current.position.y = (Math.random() - 0.5) * 0.04;
    } else if (groupRef.current) {
      groupRef.current.position.lerp(new THREE.Vector3(0, 0, 0), 0.2);
    }

    if (pointsRef.current) {
      const mat = pointsRef.current.material as THREE.PointsMaterial;
      const target = inferring ? 0.95 : 0.55 + confidence / 400;
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, target, delta * 4);
      mat.size = THREE.MathUtils.lerp(
        mat.size,
        inferring ? 0.085 : 0.06,
        delta * 4,
      );
    }
    if (trailRef.current) {
      const mat = trailRef.current.material as THREE.LineBasicMaterial;
      mat.opacity = THREE.MathUtils.lerp(
        mat.opacity,
        inferring ? 0.85 : 0.5,
        delta * 4,
      );
    }
  });

  return (
    <group ref={groupRef}>
      {/* Faint axis cross */}
      <lineSegments geometry={axisLines}>
        <lineBasicMaterial
          color={accent}
          transparent
          opacity={0.18}
          depthWrite={false}
        />
      </lineSegments>

      {/* Constellation points */}
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={positions.length / 3}
            array={positions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.06}
          color={accent}
          transparent
          opacity={0.7}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Trail line */}
      <lineSegments ref={trailRef} geometry={trailGeom}>
        <lineBasicMaterial
          color={accent}
          transparent
          opacity={0.5}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </lineSegments>

      {/* Endpoint pulse */}
      {signal && (
        <Float speed={2.4} rotationIntensity={0} floatIntensity={0.4}>
          <mesh
            position={[
              signal[0][signal[0].length - 1] * 1.6,
              signal[1][signal[1].length - 1] * 1.6,
              ((signal[0].length - 1) - signal[0].length / 2) * 0.05,
            ]}
          >
            <sphereGeometry args={[0.07, 24, 24]} />
            <meshBasicMaterial color={accent} transparent opacity={0.9} />
          </mesh>
        </Float>
      )}

      {/* Ground grid plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.2, 0]}>
        <planeGeometry args={[14, 14, 14, 14]} />
        <meshBasicMaterial
          color="#152033"
          wireframe
          transparent
          opacity={0.18}
        />
      </mesh>

      {/* Vertical signal-axis tower behind the constellation */}
      <Tower accent={accent} />
    </group>
  );
}

function Tower({ accent }: { accent: THREE.Color }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      const m = ref.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.15 + Math.sin(clock.elapsedTime * 1.5) * 0.05;
    }
  });
  return (
    <mesh ref={ref} position={[0, 0, -3.4]}>
      <cylinderGeometry args={[0.04, 0.04, 4, 8]} />
      <meshBasicMaterial color={accent} transparent opacity={0.18} />
    </mesh>
  );
}
