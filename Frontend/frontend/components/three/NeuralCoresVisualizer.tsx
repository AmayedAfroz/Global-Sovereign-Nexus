"use client";

import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  Float,
  PerspectiveCamera,
  Sparkles,
} from "@react-three/drei";
import * as THREE from "three";

interface CoreEntry {
  key: string;
  title: string;
  codename: string;
  confidence: number;
  prediction: string;
  isWinner: boolean;
}

interface Props {
  cores: CoreEntry[];
  className?: string;
}

const PALETTE = {
  pulse: new THREE.Color("#00f2fe"),
  live: new THREE.Color("#7df9c2"),
  dim: new THREE.Color("#374863"),
  ink: new THREE.Color("#a8b8d2"),
};

/**
 * Three procedural 3D cores representing CNN / ResNet / Hybrid engines.
 * Each is a distinctive procedural shape that animates and reacts to its
 * model's confidence and winner status. Used as the hero element above
 * the InferenceCards in NeuralFaceOff.
 */
export function NeuralCoresVisualizer({ cores, className }: Props) {
  return (
    <div className={`relative h-full w-full ${className ?? ""}`}>
      <Canvas
        className="r3f-canvas"
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        style={{ background: "transparent" }}
      >
        <PerspectiveCamera makeDefault fov={32} position={[0, 0.4, 8]} />
        <color attach="background" args={["#03050a"]} />
        <fog attach="fog" args={["#03050a", 8, 18]} />

        <ambientLight intensity={0.22} />
        <pointLight position={[0, 4, 4]} intensity={1.2} color="#00f2fe" />
        <pointLight position={[-5, -2, 3]} intensity={0.6} color="#7df9c2" />

        {cores.map((c, idx) => {
          const x = (idx - 1) * 3.4; // -3.4, 0, 3.4
          return (
            <group key={c.key} position={[x, 0, 0]}>
              <CoreObject index={idx} core={c} />
              <ConfidenceRing
                confidence={c.confidence}
                isWinner={c.isWinner}
              />
            </group>
          );
        })}

        <Sparkles
          count={120}
          scale={[12, 4, 8]}
          size={1.2}
          speed={0.15}
          opacity={0.5}
          color="#7df9c2"
        />
      </Canvas>
    </div>
  );
}

function CoreObject({ index, core }: { index: number; core: CoreEntry }) {
  const ref = useRef<THREE.Group>(null);
  const targetScale = core.isWinner ? 1.18 : 0.92;

  useFrame(({ clock }, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * (0.18 + index * 0.05);
    ref.current.rotation.x = Math.sin(clock.elapsedTime * 0.4 + index) * 0.08;
    const s = THREE.MathUtils.lerp(
      ref.current.scale.x,
      targetScale,
      delta * 4,
    );
    ref.current.scale.setScalar(s);
  });

  return (
    <Float
      speed={1.2 + index * 0.2}
      rotationIntensity={0.3}
      floatIntensity={0.55}
    >
      <group ref={ref}>
        {index === 0 && <CnnCore winner={core.isWinner} />}
        {index === 1 && <ResnetCore winner={core.isWinner} />}
        {index === 2 && <HybridCore winner={core.isWinner} />}
      </group>
    </Float>
  );
}

/* ------------------------------- CNN ------------------------------- */
function CnnCore({ winner }: { winner: boolean }) {
  // Stacked discs — represents convolutional layers
  const discs = [-0.6, -0.3, 0, 0.3, 0.6];
  const accent = winner ? PALETTE.pulse : PALETTE.dim;
  return (
    <group>
      {discs.map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.55 - Math.abs(y) * 0.4, 0.04, 14, 32]} />
          <meshStandardMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={winner ? 0.95 : 0.32}
            metalness={0.4}
            roughness={0.5}
            transparent
            opacity={0.92}
          />
        </mesh>
      ))}
      <mesh>
        <sphereGeometry args={[0.18, 24, 24]} />
        <meshBasicMaterial color={accent} transparent opacity={winner ? 0.7 : 0.35} />
      </mesh>
    </group>
  );
}

/* ----------------------------- RESNET ----------------------------- */
function ResnetCore({ winner }: { winner: boolean }) {
  // Nested rotating rings — residual blocks
  const accent = winner ? PALETTE.pulse : PALETTE.dim;
  const inner = useRef<THREE.Mesh>(null);
  const mid = useRef<THREE.Mesh>(null);
  const outer = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (inner.current) inner.current.rotation.x += delta * 0.6;
    if (mid.current) {
      mid.current.rotation.y += delta * 0.45;
      mid.current.rotation.z += delta * 0.2;
    }
    if (outer.current) outer.current.rotation.z += delta * 0.3;
  });

  return (
    <group>
      <mesh ref={outer}>
        <torusGeometry args={[0.85, 0.025, 16, 64]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={winner ? 1.1 : 0.35}
          metalness={0.5}
          roughness={0.4}
        />
      </mesh>
      <mesh ref={mid}>
        <torusGeometry args={[0.55, 0.03, 16, 48]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={winner ? 1.0 : 0.32}
          metalness={0.5}
          roughness={0.4}
        />
      </mesh>
      <mesh ref={inner}>
        <torusGeometry args={[0.3, 0.04, 14, 32]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={winner ? 1.2 : 0.4}
          metalness={0.55}
          roughness={0.4}
        />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[0.16, 1]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={winner ? 1.4 : 0.5}
          metalness={0.6}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
}

/* ----------------------------- HYBRID ----------------------------- */
function HybridCore({ winner }: { winner: boolean }) {
  // Octahedron core with orbiting satellite particles — CNN + Transformer
  const accent = winner ? PALETTE.pulse : PALETTE.dim;
  const halo = useRef<THREE.Mesh>(null);
  const orbit = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    if (halo.current) halo.current.rotation.y += delta * 0.5;
    if (orbit.current) {
      orbit.current.rotation.x = clock.elapsedTime * 0.3;
      orbit.current.rotation.y = clock.elapsedTime * 0.7;
    }
  });

  const satellites = useMemo(
    () =>
      [...Array(8)].map((_, i) => {
        const angle = (i / 8) * Math.PI * 2;
        return [
          Math.cos(angle) * 1.0,
          Math.sin(angle * 1.3) * 0.4,
          Math.sin(angle) * 1.0,
        ] as const;
      }),
    [],
  );

  return (
    <group>
      <mesh ref={halo}>
        <octahedronGeometry args={[0.5, 0]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={winner ? 1.3 : 0.45}
          metalness={0.7}
          roughness={0.25}
          flatShading
        />
      </mesh>
      <mesh>
        <octahedronGeometry args={[0.28, 0]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={winner ? 1.4 : 0.55}
          metalness={0.55}
          roughness={0.35}
          flatShading
        />
      </mesh>

      <group ref={orbit}>
        {satellites.map((p, i) => (
          <mesh key={i} position={p as unknown as [number, number, number]}>
            <sphereGeometry args={[0.04, 12, 12]} />
            <meshBasicMaterial
              color={accent}
              transparent
              opacity={winner ? 0.95 : 0.5}
            />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 4, 0, 0]}>
          <torusGeometry args={[1.0, 0.005, 8, 64]} />
          <meshBasicMaterial
            color={accent}
            transparent
            opacity={winner ? 0.4 : 0.18}
          />
        </mesh>
      </group>
    </group>
  );
}

/* --------------------------- CONF RING --------------------------- */
function ConfidenceRing({
  confidence,
  isWinner,
}: {
  confidence: number;
  isWinner: boolean;
}) {
  // Build an arc whose length matches confidence. Shown beneath the core.
  const segments = 64;
  const arc = THREE.MathUtils.clamp(confidence / 100, 0, 1);
  const positions = useMemo(() => {
    const pts: number[] = [];
    const radius = 1.4;
    const total = Math.max(2, Math.floor(segments * arc));
    for (let i = 0; i <= total; i++) {
      const a = (i / segments) * Math.PI * 2 - Math.PI / 2;
      pts.push(Math.cos(a) * radius, -1.6, Math.sin(a) * radius);
    }
    return new Float32Array(pts);
  }, [arc]);

  // Static base ring (faint)
  const basePositions = useMemo(() => {
    const pts: number[] = [];
    const radius = 1.4;
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      pts.push(Math.cos(a) * radius, -1.6, Math.sin(a) * radius);
    }
    return new Float32Array(pts);
  }, []);

  return (
    <group>
      <line>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={basePositions.length / 3}
            array={basePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#243150" transparent opacity={0.55} />
      </line>
      <line>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={positions.length / 3}
            array={positions}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial
          color={isWinner ? "#00f2fe" : "#7387a8"}
          transparent
          opacity={isWinner ? 0.95 : 0.55}
        />
      </line>
    </group>
  );
}
