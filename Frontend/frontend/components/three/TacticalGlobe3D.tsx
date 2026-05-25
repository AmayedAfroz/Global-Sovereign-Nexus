"use client";

import { useRef, useMemo, useEffect, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  PerspectiveCamera,
  Sphere,
  useTexture,
  Html,
  Text,
} from "@react-three/drei";
import * as THREE from "three";
import { SignalMatrix } from "@/types/api";

interface Props {
  signal: SignalMatrix | null;
  confidence?: number;
  jammer?: boolean;
  firewall?: boolean;
  inferring?: boolean;
  prediction?: string | null;
  className?: string;
  isAcquiring?: boolean;
}

// Target lat/lon for the intercept node (approx Western Europe)
const TARGET_LAT = 48.8;
const TARGET_LON = 2.3;

function latLonToVec3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

const EARTH_RADIUS = 2.8;
const GROUND_TARGET = latLonToVec3(TARGET_LAT, TARGET_LON, EARTH_RADIUS);

// ─── Ambient Traffic Nodes ────────────────────────────────────────────────────
// Pre-generate random lat/lon positions for global traffic dots
const TRAFFIC_COUNT = 60;
const TRAFFIC_POSITIONS: THREE.Vector3[] = [];
const TRAFFIC_PHASES: number[] = [];
for (let i = 0; i < TRAFFIC_COUNT; i++) {
  const lat = (Math.random() - 0.5) * 140; // -70 to +70
  const lon = (Math.random() - 0.5) * 360; // -180 to +180
  TRAFFIC_POSITIONS.push(latLonToVec3(lat, lon, EARTH_RADIUS + 0.02));
  TRAFFIC_PHASES.push(Math.random() * Math.PI * 2);
}

// ─── Gyro Ring Coordinate Labels ──────────────────────────────────────────────
const GYRO_RINGS = [
  { radius: 3.7, rotX: Math.PI / 2, rotY: 0, rotZ: 0, color: "#00f2fe", speed: 0.3 },
  { radius: 4.1, rotX: Math.PI / 3, rotY: Math.PI / 4, rotZ: 0, color: "#7df9c2", speed: -0.2 },
  { radius: 4.5, rotX: Math.PI / 1.5, rotY: -Math.PI / 6, rotZ: Math.PI / 8, color: "#a8b8d2", speed: 0.15 },
];

export function TacticalGlobe3D({
  signal,
  confidence = 0,
  jammer = false,
  firewall = false,
  inferring = false,
  prediction,
  className,
  isAcquiring = false,
}: Props) {
  const accent = firewall
    ? new THREE.Color("#ff3b6b")
    : jammer
    ? new THREE.Color("#ffb454")
    : new THREE.Color("#00f2fe");

  return (
    <div className={`relative h-full w-full ${className ?? ""}`}>
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        style={{ background: "transparent" }}
      >
        <PerspectiveCamera makeDefault fov={40} position={[0, 1.5, 9]} />
        <ambientLight intensity={0.15} color="#a8b8d2" />
        <directionalLight position={[8, 5, 5]} intensity={1.8} color="#ffffff" />
        <pointLight position={[-6, 2, -4]} intensity={0.6} color="#00f2fe" />

        <EarthScene
          accent={accent}
          isAcquiring={isAcquiring}
          inferring={inferring}
          firewall={firewall}
        />

        <OrbitControls
          enablePan={false}
          enableZoom={false}
          autoRotate
          autoRotateSpeed={isAcquiring ? 0.15 : 0.4}
          dampingFactor={0.06}
          enableDamping
          minPolarAngle={Math.PI * 0.2}
          maxPolarAngle={Math.PI * 0.8}
        />
      </Canvas>

      {/* HUD Overlays */}
      <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-1 font-mono text-[9px] uppercase tracking-widestest">
        <span className="text-pulse">▣ GEOSPATIAL ANCHOR</span>
        <span className="text-ink-400">
          COORD: {TARGET_LAT.toFixed(1)}°N {Math.abs(TARGET_LON).toFixed(1)}°E
        </span>
      </div>
      <div className="pointer-events-none absolute right-4 top-4 font-mono text-[9px] uppercase tracking-widestest">
        {firewall ? (
          <span className="text-alert animate-pulse-soft">⚠ TRANSMISSION SEALED</span>
        ) : isAcquiring ? (
          <span className="text-alert animate-pulse-soft">◉ SATELLITE UPLINK ACTIVE</span>
        ) : signal ? (
          <span className="text-live">● PAYLOAD LOCKED</span>
        ) : (
          <span className="text-ink-400">○ CHANNEL IDLE</span>
        )}
      </div>

      {/* Targeting Reticle overlay */}
      {isAcquiring && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div
            className="h-16 w-16 rounded-full border border-alert/60 animate-ping"
            style={{ animationDuration: "1.5s" }}
          />
          <div className="absolute h-8 w-8 rounded-full border border-alert" />
        </div>
      )}

      {prediction && !firewall && (
        <div className="pointer-events-none absolute bottom-5 left-5 flex flex-col gap-1 font-mono uppercase">
          <span className="text-[9px] tracking-widestest text-ink-400">CLASSIFIED</span>
          <span className="text-[18px] font-bold tracking-wider text-pulse">{prediction}</span>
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

// ─── Inner R3F Scene ────────────────────────────────────────────────────────

function EarthScene({
  accent,
  isAcquiring,
  inferring,
  firewall,
}: {
  accent: THREE.Color;
  isAcquiring: boolean;
  inferring: boolean;
  firewall: boolean;
}) {
  const earthRef = useRef<THREE.Mesh>(null);

  const earthTexture = useTexture(
    "https://unpkg.com/three-globe/example/img/earth-dark.jpg"
  );

  useEffect(() => {
    if (earthTexture) {
      earthTexture.anisotropy = 8;
    }
  }, [earthTexture]);

  useFrame(() => {
    if (earthRef.current) {
      if (firewall) {
        earthRef.current.position.x = (Math.random() - 0.5) * 0.06;
        earthRef.current.position.y = (Math.random() - 0.5) * 0.06;
      } else {
        earthRef.current.position.lerp(new THREE.Vector3(0, 0, 0), 0.15);
      }
    }
  });

  return (
    <group>
      {/* ── Earth ── */}
      <Sphere ref={earthRef} args={[EARTH_RADIUS, 64, 64]}>
        <meshStandardMaterial
          map={earthTexture}
          roughness={0.75}
          metalness={0.1}
          emissive={new THREE.Color("#001a2e")}
          emissiveIntensity={0.4}
        />
      </Sphere>

      {/* ── Continent border wireframe (slightly larger sphere) ── */}
      <ContinentBorders />

      {/* ── Atmospheric glow (back-side, additive) ── */}
      <Sphere args={[EARTH_RADIUS * 1.04, 64, 64]}>
        <meshBasicMaterial
          color="#00f2fe"
          transparent
          opacity={0.07}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </Sphere>
      <Sphere args={[EARTH_RADIUS * 1.08, 32, 32]}>
        <meshBasicMaterial
          color="#00f2fe"
          transparent
          opacity={0.025}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </Sphere>

      {/* ── Ambient Traffic Dots ── */}
      <AmbientTraffic />

      {/* ── Gyro Rings with Coordinate Text ── */}
      {GYRO_RINGS.map((ring, i) => (
        <GyroRing key={i} {...ring} />
      ))}

      {/* ── Orbiting satellites ── */}
      <Satellite orbitRadius={3.5} speed={0.4} phase={0} color="#00f2fe" isActive={isAcquiring} />
      <Satellite orbitRadius={3.9} speed={0.25} phase={Math.PI} color="#7df9c2" isActive={false} />
      <Satellite orbitRadius={4.3} speed={0.15} phase={Math.PI / 2} color="#a8b8d2" isActive={false} />

      {/* ── Satellite laser beam (only while acquiring) ── */}
      {isAcquiring && <SatelliteBeam orbitRadius={3.5} speed={0.4} phase={0} />}

      {/* ── Ground intercept node ── */}
      {isAcquiring && <GroundNode />}
    </group>
  );
}

// ─── Continent Border Wireframe ───────────────────────────────────────────────
// Using an icosahedron wireframe just above the surface to simulate glowing geo-borders
function ContinentBorders() {
  const ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (ref.current) {
      const mat = ref.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.06 + Math.sin(clock.elapsedTime * 0.8) * 0.02;
    }
  });

  return (
    <mesh ref={ref}>
      <icosahedronGeometry args={[EARTH_RADIUS + 0.01, 4]} />
      <meshBasicMaterial
        color="#00f2fe"
        wireframe
        transparent
        opacity={0.07}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}

// ─── Ambient Traffic Dots ─────────────────────────────────────────────────────
function AmbientTraffic() {
  const dotsRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Setup instance positions once
  useEffect(() => {
    if (!dotsRef.current) return;
    for (let i = 0; i < TRAFFIC_COUNT; i++) {
      const p = TRAFFIC_POSITIONS[i];
      dummy.position.set(p.x, p.y, p.z);
      dummy.scale.setScalar(0.02);
      dummy.updateMatrix();
      dotsRef.current.setMatrixAt(i, dummy.matrix);
    }
    dotsRef.current.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  // Animate opacity by scaling dots up/down
  useFrame(({ clock }) => {
    if (!dotsRef.current) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < TRAFFIC_COUNT; i++) {
      const p = TRAFFIC_POSITIONS[i];
      const pulse = 0.01 + Math.abs(Math.sin(t * 1.5 + TRAFFIC_PHASES[i])) * 0.025;
      dummy.position.set(p.x, p.y, p.z);
      dummy.scale.setScalar(pulse);
      dummy.updateMatrix();
      dotsRef.current.setMatrixAt(i, dummy.matrix);
    }
    dotsRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={dotsRef} args={[undefined, undefined, TRAFFIC_COUNT]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial
        color="#7df9c2"
        transparent
        opacity={0.6}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </instancedMesh>
  );
}

// ─── Gyro Ring with Coordinate Labels ─────────────────────────────────────────
function GyroRing({
  radius,
  rotX,
  rotY,
  rotZ,
  color,
  speed,
}: {
  radius: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  color: string;
  speed: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const [coords, setCoords] = useState("00.000°N 000.000°E");

  // Rapidly update coordinate text
  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.z += speed * 0.01;
    }

    // Update coordinate text every ~250ms
    if (Math.floor(clock.elapsedTime * 4) !== Math.floor((clock.elapsedTime - 0.016) * 4)) {
      const lat = ((Math.random() - 0.5) * 180).toFixed(3);
      const lon = ((Math.random() - 0.5) * 360).toFixed(3);
      const ns = parseFloat(lat) >= 0 ? "N" : "S";
      const ew = parseFloat(lon) >= 0 ? "E" : "W";
      setCoords(`${Math.abs(parseFloat(lat)).toFixed(3)}°${ns} ${Math.abs(parseFloat(lon)).toFixed(3)}°${ew}`);
    }
  });

  const geom = useMemo(
    () => new THREE.TorusGeometry(radius, 0.003, 4, 128),
    [radius]
  );

  return (
    <group ref={groupRef} rotation={[rotX, rotY, rotZ || 0]}>
      {/* The ring itself */}
      <mesh geometry={geom}>
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.18}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* Coordinate label on the ring */}
      <Text
        position={[radius + 0.15, 0, 0]}
        fontSize={0.1}
        color={color}
        anchorX="left"
        anchorY="middle"
        font={undefined}
      >
        {coords}
      </Text>
    </group>
  );
}

// ─── Orbiting Satellite dot ───────────────────────────────────────────────────
function Satellite({
  orbitRadius,
  speed,
  phase,
  color,
  isActive,
}: {
  orbitRadius: number;
  speed: number;
  phase: number;
  color: string;
  isActive: boolean;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime * speed + phase;
    const x = Math.cos(t) * orbitRadius;
    const z = Math.sin(t) * orbitRadius;
    const y = Math.sin(t * 0.4) * orbitRadius * 0.3;

    if (ref.current) {
      ref.current.position.set(x, y, z);
      const mat = ref.current.material as THREE.MeshBasicMaterial;
      mat.color.set(isActive ? "#ff3b6b" : color);
    }
    if (glowRef.current) {
      glowRef.current.position.set(x, y, z);
      const mat = glowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.15 + Math.sin(clock.elapsedTime * 3 + phase) * 0.08;
    }
  });

  return (
    <>
      <Sphere ref={ref} args={[0.06, 8, 8]}>
        <meshBasicMaterial color={color} />
      </Sphere>
      <Sphere ref={glowRef} args={[0.15, 8, 8]}>
        <meshBasicMaterial
          color={isActive ? "#ff3b6b" : color}
          transparent
          opacity={0.15}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </Sphere>
    </>
  );
}

// ─── Satellite-to-Surface Laser Beam ─────────────────────────────────────────
function SatelliteBeam({
  orbitRadius,
  speed,
  phase,
}: {
  orbitRadius: number;
  speed: number;
  phase: number;
}) {
  const lineRef = useRef<THREE.Line>(null);
  const progressRef = useRef(0);

  const points = useMemo(() => [new THREE.Vector3(), new THREE.Vector3()], []);
  const geom = useMemo(() => {
    return new THREE.BufferGeometry().setFromPoints(points);
  }, [points]);

  useFrame(({ clock }, delta) => {
    // Advance beam progress over 5 seconds to match sweep timer
    progressRef.current = Math.min(progressRef.current + delta / 5.0, 1);

    const t = clock.elapsedTime * speed + phase;
    const satX = Math.cos(t) * orbitRadius;
    const satZ = Math.sin(t) * orbitRadius;
    const satY = Math.sin(t * 0.4) * orbitRadius * 0.3;

    const satPos = new THREE.Vector3(satX, satY, satZ);
    const beamEnd = satPos.clone().lerp(GROUND_TARGET, progressRef.current);

    const positions = geom.attributes.position.array as Float32Array;
    positions[0] = satPos.x;
    positions[1] = satPos.y;
    positions[2] = satPos.z;
    positions[3] = beamEnd.x;
    positions[4] = beamEnd.y;
    positions[5] = beamEnd.z;
    geom.attributes.position.needsUpdate = true;

    if (lineRef.current) {
      const mat = lineRef.current.material as THREE.LineBasicMaterial;
      mat.opacity = 0.7 + Math.sin(clock.elapsedTime * 10) * 0.3;
    }
  });

  return (
    <primitive
      ref={lineRef}
      object={
        new THREE.Line(
          geom,
          new THREE.LineBasicMaterial({
            color: "#ff3b6b",
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            linewidth: 1,
          })
        )
      }
    />
  );
}

// ─── Ground intercept node ────────────────────────────────────────────────────
function GroundNode() {
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    [ring1Ref, ring2Ref].forEach((r, i) => {
      if (r.current) {
        const speed = 0.4 + i * 0.15;
        r.current.scale.x = (r.current.scale.x + delta * speed) % 3;
        r.current.scale.y = r.current.scale.x;
        const mat = r.current.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, 0.8 - r.current.scale.x / 3);
      }
    });
  });

  const normal = GROUND_TARGET.clone().normalize();
  const quaternion = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 0, 1),
    normal
  );

  return (
    <group position={GROUND_TARGET} quaternion={quaternion}>
      <Sphere args={[0.05, 12, 12]}>
        <meshBasicMaterial color="#ff3b6b" />
      </Sphere>
      <mesh ref={ring1Ref}>
        <ringGeometry args={[0.08, 0.1, 32]} />
        <meshBasicMaterial
          color="#ff3b6b"
          transparent
          opacity={0.8}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={ring2Ref} scale={0.5}>
        <ringGeometry args={[0.08, 0.1, 32]} />
        <meshBasicMaterial
          color="#ffb454"
          transparent
          opacity={0.6}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
