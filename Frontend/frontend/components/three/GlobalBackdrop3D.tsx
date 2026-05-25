"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  PerspectiveCamera,
  Sparkles,
  Float,
} from "@react-three/drei";
import * as THREE from "three";

/**
 * Persistent ambient 3D backdrop. Lives in AppShell behind every section so
 * the glass UI panels show it through. Slightly slower / more diffuse than
 * the section-specific scenes, designed to be looked through, not at.
 */
export function GlobalBackdrop3D() {
  return (
    <Canvas
      className="r3f-canvas"
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ background: "transparent" }}
      frameloop="always"
    >
      <PerspectiveCamera makeDefault fov={48} position={[0, 0.6, 8]} />
      <fog attach="fog" args={["#03050a", 8, 22]} />

      <ambientLight intensity={0.32} />
      <pointLight position={[8, 6, 6]} intensity={1.0} color="#00f2fe" />
      <pointLight position={[-7, -4, 4]} intensity={0.55} color="#7df9c2" />

      <DriftingGlobe />
      <OrbitalSystem />
      <FarStars />

      <Sparkles
        count={300}
        scale={[22, 14, 22]}
        size={1.2}
        speed={0.08}
        opacity={0.45}
        color="#00f2fe"
      />
      <Sparkles
        count={150}
        scale={[26, 18, 26]}
        size={0.6}
        speed={0.04}
        opacity={0.32}
        color="#7df9c2"
      />

      <OrbitControls
        enabled={false}
        autoRotate
        autoRotateSpeed={0.18}
      />
    </Canvas>
  );
}

function DriftingGlobe() {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.05;
      ref.current.rotation.x += delta * 0.018;
    }
  });
  return (
    <group ref={ref} position={[2.4, -0.4, -1.5]}>
      <mesh>
        <icosahedronGeometry args={[1.7, 2]} />
        <meshBasicMaterial
          color="#1c2a44"
          wireframe
          transparent
          opacity={0.5}
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.65, 24, 24]} />
        <meshBasicMaterial
          color="#00f2fe"
          transparent
          opacity={0.025}
          side={THREE.BackSide}
        />
      </mesh>
      <Float speed={1.0} floatIntensity={0.25}>
        <mesh>
          <octahedronGeometry args={[0.42, 0]} />
          <meshStandardMaterial
            color="#00f2fe"
            emissive="#00f2fe"
            emissiveIntensity={0.55}
            metalness={0.7}
            roughness={0.3}
            flatShading
          />
        </mesh>
      </Float>
    </group>
  );
}

function OrbitalSystem() {
  const r1 = useRef<THREE.Mesh>(null);
  const r2 = useRef<THREE.Mesh>(null);
  const r3 = useRef<THREE.Mesh>(null);
  const sat = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    if (r1.current) r1.current.rotation.z += delta * 0.12;
    if (r2.current) {
      r2.current.rotation.x += delta * 0.08;
      r2.current.rotation.y += delta * 0.04;
    }
    if (r3.current) r3.current.rotation.y += delta * 0.05;
    if (sat.current) {
      sat.current.rotation.y = clock.elapsedTime * 0.18;
      sat.current.rotation.x = clock.elapsedTime * 0.07;
    }
  });

  return (
    <group position={[2.4, -0.4, -1.5]}>
      <mesh ref={r1} rotation={[Math.PI / 2.5, 0, 0]}>
        <torusGeometry args={[2.6, 0.005, 8, 96]} />
        <meshBasicMaterial color="#00f2fe" transparent opacity={0.32} />
      </mesh>
      <mesh ref={r2} rotation={[Math.PI / 4, Math.PI / 3, 0]}>
        <torusGeometry args={[3.2, 0.004, 6, 96]} />
        <meshBasicMaterial color="#7df9c2" transparent opacity={0.22} />
      </mesh>
      <mesh ref={r3} rotation={[Math.PI / 6, 0, Math.PI / 4]}>
        <torusGeometry args={[3.8, 0.003, 6, 128]} />
        <meshBasicMaterial color="#a8b8d2" transparent opacity={0.14} />
      </mesh>

      {/* Orbiting satellite */}
      <group ref={sat}>
        <mesh position={[3.2, 0, 0]}>
          <sphereGeometry args={[0.05, 12, 12]} />
          <meshBasicMaterial color="#00f2fe" transparent opacity={0.85} />
        </mesh>
      </group>
    </group>
  );
}

function FarStars() {
  // Decorative particle disc, drifting slowly
  const ref = useRef<THREE.Points>(null);
  const N = 600;
  const positions = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 12 + Math.random() * 10;
    const phi = Math.random() * Math.PI * 2;
    const cos = (Math.random() - 0.5) * 0.6;
    const sin = Math.sqrt(Math.max(0, 1 - cos * cos));
    positions[i * 3] = Math.cos(phi) * sin * r;
    positions[i * 3 + 1] = cos * r;
    positions[i * 3 + 2] = Math.sin(phi) * sin * r;
  }
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.012;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={N}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.04}
        color="#a8b8d2"
        transparent
        opacity={0.4}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}
