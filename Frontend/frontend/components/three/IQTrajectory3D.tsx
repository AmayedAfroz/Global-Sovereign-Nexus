"use client";

import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  PerspectiveCamera,
  Sparkles,
} from "@react-three/drei";
import * as THREE from "three";
import { SignalMatrix } from "@/types/api";

interface Props {
  signal: SignalMatrix;
  className?: string;
}

const PULSE = new THREE.Color("#00f2fe");
const LIVE = new THREE.Color("#7df9c2");

/**
 * R3F replacement for the Plotly 3D radar. Renders a smooth tube along the
 * (T, I, Q) trajectory of the signal, color-graded from cool ink at t=0 to
 * pulse at t=N. Includes axis lines, sparse grid, and an orbiting camera.
 */
export function IQTrajectory3D({ signal, className }: Props) {
  return (
    <div className={`absolute inset-0 w-full h-full overflow-hidden ${className ?? ""}`}>
      <Canvas
        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", background: "transparent" }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        style={{ background: "transparent" }}
      >
        <PerspectiveCamera makeDefault fov={38} position={[3.2, 2.4, 4.0]} />
        <color attach="background" args={["#03050a"]} />

        <ambientLight intensity={0.25} />
        <pointLight position={[4, 4, 4]} intensity={1.4} color="#00f2fe" />
        <pointLight position={[-4, -2, -3]} intensity={0.6} color="#7df9c2" />

        <Trajectory signal={signal} />
        <AxisFrame />

        <Sparkles
          count={60}
          scale={[10, 6, 10]}
          size={0.8}
          speed={0.1}
          opacity={0.4}
          color="#7df9c2"
        />

        <OrbitControls
          enablePan={false}
          minDistance={3}
          maxDistance={10}
          autoRotate
          autoRotateSpeed={0.5}
          dampingFactor={0.08}
          enableDamping
        />
      </Canvas>

      <div className="pointer-events-none absolute left-3 top-3 font-mono text-[9px] uppercase tracking-widestest text-ink-400">
        <span className="text-pulse">▣</span> PHASE TRAJECTORY ⋅ I/Q/T
      </div>
      <div className="pointer-events-none absolute right-3 top-3 font-mono text-[9px] uppercase tracking-widestest text-ink-400">
        <span className="text-live">●</span> {signal[0].length} TAPS
      </div>
    </div>
  );
}

function Trajectory({ signal }: { signal: SignalMatrix }) {
  const tubeRef = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Mesh>(null);

  const { tubeGeom, points } = useMemo(() => {
    const N = signal[0].length;
    const SCALE_IQ = 150;
    const points = signal[0].map(
      (i, idx) =>
        new THREE.Vector3(
          i * SCALE_IQ,                     // X = I
          signal[1][idx] * SCALE_IQ,        // Y = Q
          idx,                              // Z = Timestep (0 to 127)
        ),
    );
    const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
    const tubeGeom = new THREE.TubeGeometry(curve, 256, 0.025, 8, false);

    // Build vertex colors gradient cool→pulse along curve
    const colors = new Float32Array(tubeGeom.attributes.position.count * 3);
    const colA = new THREE.Color("#1a2740");
    const colB = LIVE;
    const colC = PULSE;
    const tmp = new THREE.Color();
    const segments = tubeGeom.attributes.position.count;
    for (let i = 0; i < segments; i++) {
      const t = i / segments;
      // 2-stop blend: cool → live → pulse
      if (t < 0.5) tmp.copy(colA).lerp(colB, t * 2);
      else tmp.copy(colB).lerp(colC, (t - 0.5) * 2);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    tubeGeom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return { tubeGeom, points };
  }, [signal]);

  useFrame((_, delta) => {
    if (headRef.current) {
      const m = headRef.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.7 + Math.sin(performance.now() * 0.004) * 0.25;
    }
  });

  const head = points[points.length - 1];

  return (
    <group scale={[1, 1, 4 / signal[0].length]} position={[0, 0, -2]}>
      <mesh ref={tubeRef} geometry={tubeGeom}>
        <meshBasicMaterial
          vertexColors
          transparent
          opacity={0.95}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {head && (
        <mesh ref={headRef} position={head.toArray()}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshBasicMaterial color={PULSE} transparent opacity={0.9} />
        </mesh>
      )}
    </group>
  );
}

function AxisFrame() {
  const axisGeom = useMemo(() => {
    const A = 2.4;
    const T = 2.4;
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [
          // I axis (x)
          -A, 0, 0, A, 0, 0,
          // Q axis (y)
          0, -A, 0, 0, A, 0,
          // T axis (z) (Scaled from 0-127 down to -2 to 2 by parent group)
          0, 0, -T, 0, 0, T,
        ],
        3,
      ),
    );
    return g;
  }, []);

  const gridGeom = useMemo(() => {
    const grid = new THREE.GridHelper(5, 10, "#152033", "#152033");
    grid.position.y = -2;
    return grid;
  }, []);

  return (
    <group>
      <lineSegments geometry={axisGeom}>
        <lineBasicMaterial color="#374863" transparent opacity={0.55} />
      </lineSegments>
      <primitive object={gridGeom} />
    </group>
  );
}
