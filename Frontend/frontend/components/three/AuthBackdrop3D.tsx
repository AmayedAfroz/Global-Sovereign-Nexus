"use client";

import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  PerspectiveCamera,
  Sparkles,
  Float,
} from "@react-three/drei";
import * as THREE from "three";

/**
 * Ambient 3D backdrop for the auth screen. Rotating wireframe globe
 * surrounded by drifting particles. Non-interactive (controls disabled).
 */
export function AuthBackdrop3D() {
  return (
    <Canvas
      className="r3f-canvas"
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      style={{ background: "transparent" }}
    >
      <PerspectiveCamera makeDefault fov={45} position={[0, 0.4, 7]} />
      <color attach="background" args={["#03050a"]} />
      <fog attach="fog" args={["#03050a", 6, 18]} />

      <ambientLight intensity={0.3} />
      <pointLight position={[6, 4, 5]} intensity={1.0} color="#00f2fe" />
      <pointLight position={[-5, -3, 3]} intensity={0.6} color="#7df9c2" />

      <Globe />
      <OrbitalRings />

      <Sparkles
        count={250}
        scale={[16, 10, 16]}
        size={1.4}
        speed={0.12}
        opacity={0.55}
        color="#00f2fe"
      />
      <Sparkles
        count={120}
        scale={[20, 14, 20]}
        size={0.7}
        speed={0.05}
        opacity={0.4}
        color="#7df9c2"
      />

      <OrbitControls
        enabled={false}
        autoRotate
        autoRotateSpeed={0.4}
      />
    </Canvas>
  );
}

function Globe() {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.08;
      ref.current.rotation.x += delta * 0.025;
    }
  });
  return (
    <group ref={ref}>
      <mesh>
        <icosahedronGeometry args={[1.6, 2]} />
        <meshBasicMaterial color="#152033" wireframe transparent opacity={0.6} />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.55, 24, 24]} />
        <meshBasicMaterial
          color="#00f2fe"
          transparent
          opacity={0.04}
          side={THREE.BackSide}
        />
      </mesh>
      <Float speed={1.2} floatIntensity={0.3}>
        <mesh>
          <octahedronGeometry args={[0.5, 0]} />
          <meshStandardMaterial
            color="#00f2fe"
            emissive="#00f2fe"
            emissiveIntensity={0.6}
            metalness={0.7}
            roughness={0.3}
            flatShading
          />
        </mesh>
      </Float>
    </group>
  );
}

function OrbitalRings() {
  const r1 = useRef<THREE.Mesh>(null);
  const r2 = useRef<THREE.Mesh>(null);
  const r3 = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (r1.current) r1.current.rotation.z += delta * 0.18;
    if (r2.current) {
      r2.current.rotation.x += delta * 0.12;
      r2.current.rotation.y += delta * 0.05;
    }
    if (r3.current) r3.current.rotation.y += delta * 0.08;
  });
  return (
    <group>
      <mesh ref={r1} rotation={[Math.PI / 2.5, 0, 0]}>
        <torusGeometry args={[2.6, 0.005, 8, 96]} />
        <meshBasicMaterial color="#00f2fe" transparent opacity={0.45} />
      </mesh>
      <mesh ref={r2} rotation={[Math.PI / 4, Math.PI / 3, 0]}>
        <torusGeometry args={[3.1, 0.004, 6, 96]} />
        <meshBasicMaterial color="#7df9c2" transparent opacity={0.32} />
      </mesh>
      <mesh ref={r3} rotation={[Math.PI / 6, 0, Math.PI / 4]}>
        <torusGeometry args={[3.6, 0.003, 6, 128]} />
        <meshBasicMaterial color="#a8b8d2" transparent opacity={0.18} />
      </mesh>
    </group>
  );
}
