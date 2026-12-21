"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";

/**
 * Static desk props, procedural textures and the room lights.
 *
 * Textures are generated once on the client (no external assets) and shared
 * with the rest of the scene through the exported helpers.
 */

export function woodTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#5f4128";
  g.fillRect(0, 0, 512, 512);
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 220; i++) {
    const y = rand() * 512;
    g.strokeStyle = rand() > 0.45 ? "rgba(43,26,14,0.35)" : "rgba(146,102,64,0.28)";
    g.lineWidth = 0.6 + rand() * 2.2;
    g.beginPath();
    g.moveTo(-10, y);
    for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 2.5 + (rand() - 0.5) * 2);
    g.stroke();
  }
  for (let i = 0; i < 7; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    for (let r = 3; r < 16; r += 3) {
      g.strokeStyle = "rgba(43,26,14,0.4)";
      g.lineWidth = 1.1;
      g.beginPath();
      g.ellipse(x, y, r * 1.7, r, 0.2, 0, Math.PI * 2);
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 1.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function keyboardTexture() {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 400;
  const g = c.getContext("2d")!;
  g.fillStyle = "#141518";
  g.fillRect(0, 0, 640, 400);
  const key = (x: number, y: number, w: number, h: number) => {
    g.fillStyle = "#232529";
    g.beginPath();
    g.roundRect(x, y, w, h, 6);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.05)";
    g.fillRect(x + 3, y + 2, w - 6, 3);
  };
  const kw = 52;
  for (let r = 0; r < 5; r++) for (let col = 0; col < 12; col++) key(14 + col * (kw + 4), 16 + r * 44, kw, 38);
  key(14, 236, kw * 2 + 4, 38);
  key(486, 236, 140, 38);
  key(14 + 3 * (kw + 4), 290, kw * 3 + 8, 38);
  key(320, 290, 300, 38);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Cylinder stretched between two points (lamp arms, legs). */
function Tube({
  from,
  to,
  r,
  color,
  roughness = 0.45,
  metalness = 0.3,
}: {
  from: [number, number, number];
  to: [number, number, number];
  r: number;
  color: string;
  roughness?: number;
  metalness?: number;
}) {
  const { pos, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const len = dir.length();
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize()
    );
    return { pos: a.clone().add(b).multiplyScalar(0.5).toArray() as [number, number, number], quat, len };
  }, [from, to]);
  return (
    <mesh position={pos} quaternion={quat} castShadow>
      <cylinderGeometry args={[r, r, len, 12]} />
      <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/*  Laptop placement (shared with ScreenBrowser for the screen plane)  */
/* ------------------------------------------------------------------ */

export const LAPTOP_POSITION: [number, number, number] = [-0.95, 0, 0.35];
export const LAPTOP_ROTATION: [number, number, number] = [0, 0.15, 0];
export const LAPTOP_SCALE = 1.18;
export const SCREEN_LID_POSITION: [number, number, number] = [0, 0.07, -0.74];
export const SCREEN_LID_ROTATION: [number, number, number] = [-0.18, 0, 0];
export const SCREEN_PLANE_POSITION: [number, number, number] = [0, 0.75, 0.028];
export const SCREEN_PLANE_SIZE: [number, number] = [2.14, 1.34];

const BOOKS: [string, number][] = [
  ["#5d3b2a", 0],
  ["#2e4038", 0.055],
  ["#333a4a", 0.11],
];

export default function DeskProps() {
  const wood = useMemo(() => woodTexture(), []);
  const keys = useMemo(() => keyboardTexture(), []);
  useEffect(() => () => {
    wood.dispose();
    keys.dispose();
  }, [wood, keys]);

  const lampShadeQuat = useMemo(() => {
    const pos = new THREE.Vector3(-2.45, 2.0, -0.95);
    const target = new THREE.Vector3(-0.8, 0.3, 0.4);
    const dir = target.clone().sub(pos).normalize();
    // Cone opens along -Y; aim the opening at the desk.
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate());
  }, []);

  return (
    <>
      <mesh position={[0, 3.2, -2.4]} receiveShadow>
        <planeGeometry args={[30, 12]} />
        <meshStandardMaterial color="#372b20" roughness={0.96} metalness={0} />
      </mesh>

      <mesh position={[0, -0.09, 0]} receiveShadow castShadow>
        <boxGeometry args={[13, 0.18, 4.6]} />
        <meshStandardMaterial map={wood} roughness={0.72} metalness={0.05} envMapIntensity={0.35} />
      </mesh>

      {/* Laptop (screen plane lives in ScreenBrowser) */}
      <group position={LAPTOP_POSITION} rotation={LAPTOP_ROTATION} scale={LAPTOP_SCALE}>
        <mesh position={[0, 0.035, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.3, 0.07, 1.55]} />
          <meshStandardMaterial color="#2b2d30" roughness={0.38} metalness={0.85} envMapIntensity={0.9} />
        </mesh>
        <mesh position={[0, 0.072, -0.08]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.05, 0.95]} />
          <meshStandardMaterial map={keys} roughness={0.55} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.072, 0.52]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.85, 0.42]} />
          <meshStandardMaterial color="#1d1f22" roughness={0.3} metalness={0.6} envMapIntensity={0.8} />
        </mesh>

        <group position={SCREEN_LID_POSITION} rotation={SCREEN_LID_ROTATION}>
          <mesh position={[0, 0.75, 0]} castShadow>
            <boxGeometry args={[2.3, 1.5, 0.05]} />
            <meshStandardMaterial color="#17181a" roughness={0.32} metalness={0.8} envMapIntensity={1} />
          </mesh>
        </group>
      </group>

      {/* Lamp, left rear */}
      <group>
        <mesh position={[-3.4, 0.03, -1.3]} castShadow>
          <cylinderGeometry args={[0.2, 0.23, 0.06, 24]} />
          <meshStandardMaterial color="#c2521d" roughness={0.45} metalness={0.3} />
        </mesh>
        <Tube from={[-3.4, 0.05, -1.3]} to={[-3.32, 1.7, -1.26]} r={0.024} color="#c2521d" />
        <Tube from={[-3.32, 1.7, -1.26]} to={[-2.5, 2.04, -0.98]} r={0.02} color="#c2521d" />
        <group position={[-2.45, 2.0, -0.95]} quaternion={lampShadeQuat}>
          <mesh castShadow>
            <coneGeometry args={[0.36, 0.44, 28, 1, true]} />
            <meshStandardMaterial
              color="#d95d20"
              roughness={0.42}
              metalness={0.25}
              side={THREE.DoubleSide}
              emissive="#ff9a3d"
              emissiveIntensity={0.5}
            />
          </mesh>
          <mesh position={[0, -0.15, 0]}>
            <sphereGeometry args={[0.07, 12, 10]} />
            <meshBasicMaterial color="#ffd9a8" />
          </mesh>
        </group>
      </group>

      {/* Books + mug dressing */}
      <group position={[-2.3, 0, 0.85]} rotation={[0, 0.3, 0]}>
        {BOOKS.map(([color, y]) => (
          <mesh key={color} position={[0, 0.035 + y, 0]} rotation={[0, y * 3, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.72, 0.07, 0.5]} />
            <meshStandardMaterial color={color} roughness={0.8} metalness={0} />
          </mesh>
        ))}
      </group>
      <group position={[2.5, 0, -0.2]}>
        <mesh position={[0, 0.11, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.075, 0.22, 24]} />
          <meshStandardMaterial color="#e8e2d5" roughness={0.35} metalness={0.05} envMapIntensity={0.7} />
        </mesh>
        <mesh position={[0.13, 0.11, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.065, 0.016, 10, 20, Math.PI]} />
          <meshStandardMaterial color="#e8e2d5" roughness={0.35} metalness={0.05} />
        </mesh>
      </group>
    </>
  );
}

export function DeskLights() {
  return (
    <>
      <ambientLight intensity={0.45} color="#d8c9b8" />
      <hemisphereLight args={["#cfe0ee", "#241a12", 0.65]} />
      <spotLight
        position={[-2.45, 1.95, -0.9]}
        angle={0.85}
        penumbra={1}
        intensity={60}
        color="#ffb377"
        distance={14}
        decay={1.6}
        castShadow={true}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0002}
        shadow-normalBias={0.02}
      />
      <pointLight position={[2.6, 1.6, 2.2]} intensity={5} color="#8ab4ff" distance={10} decay={2} />
      <pointLight position={[0, 2.6, 3.4]} intensity={3.2} color="#ffe6c4" distance={12} decay={2} />
    </>
  );
}
