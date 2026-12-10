"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { AURAS } from "../lib/expressions";
import type { MindItem } from "../lib/items";

/**
 * A room for one entry.
 *
 * Isometric memory-vault: grid floor, two dark walls, a pedestal, and the
 * project itself as a glowing artifact. Every parameter comes from the entry
 * — colour from its expression, pulse from its BPM, shard count from strain,
 * silhouette from its id — so two projects never open the same room.
 */

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FLOOR_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FLOOR_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform vec3 uColor;
  uniform float uTime;

  void main() {
    vec2 p = vUv - 0.5;
    float r = length(p);
    float fade = smoothstep(0.58, 0.1, r);
    vec2 g = abs(fract(vUv * 15.0 + vec2(0.0, uTime * 0.02)) - 0.5);
    float grid = smoothstep(0.46, 0.5, max(g.x, g.y));
    float glow = smoothstep(0.5, 0.0, r) * 0.2;
    float a = (grid * 0.45 + glow) * fade;
    gl_FragColor = vec4(uColor * (0.6 + grid * 0.9), a);
  }
`;

const SCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SCREEN_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColor;

  void main() {
    float wave = sin(vUv.x * 22.0 + uTime * 2.2) * 0.075;
    wave += sin(vUv.x * 9.0 - uTime * 1.3) * 0.045;
    float d = abs((vUv.y - 0.5) - wave);
    float line = smoothstep(0.035, 0.0, d);
    float scan = 0.045 + 0.03 * sin(vUv.y * 90.0 + uTime * 2.4);
    float edge = smoothstep(0.5, 0.32, abs(vUv.x - 0.5)) * smoothstep(0.5, 0.24, abs(vUv.y - 0.5));
    gl_FragColor = vec4(uColor, (line * 0.8 + scan) * edge);
  }
`;

function Room({ item }: { item: MindItem }) {
  const color = useMemo(
    () => new THREE.Color(AURAS[item.mood.expression]?.rimColor ?? item.color),
    [item]
  );
  const variant = useMemo(() => Math.floor(hashString(item.id) * 4), [item.id]);
  const shardCount = useMemo(() => 2 + Math.round(item.strain * 5), [item.strain]);

  const world = useRef<THREE.Group>(null);
  const artifact = useRef<THREE.Group>(null);
  const rings = useRef<THREE.Group>(null);
  const shards = useRef<THREE.Group>(null);
  const floor = useRef<THREE.ShaderMaterial>(null);
  const screen = useRef<THREE.ShaderMaterial>(null);

  const floorUniforms = useMemo(
    () => ({ uColor: { value: color }, uTime: { value: 0 } }),
    [color]
  );
  const screenUniforms = useMemo(
    () => ({ uColor: { value: color }, uTime: { value: 0 } }),
    [color]
  );

  const shardSeeds = useMemo(() => {
    const rand = mulberry32(Math.floor(hashString(item.id) * 100000));
    return Array.from({ length: shardCount }, (_, i) => {
      const a = (i / shardCount) * Math.PI * 2 + rand() * 0.6;
      return {
        pos: [Math.cos(a) * (0.5 + rand() * 0.18), (rand() - 0.5) * 0.5, Math.sin(a) * (0.5 + rand() * 0.18)] as [
          number,
          number,
          number,
        ],
        scale: 0.03 + rand() * 0.05,
        speed: 0.5 + rand() * 0.8,
        phase: rand() * Math.PI * 2,
      };
    });
  }, [item.id, shardCount]);

  const motes = useMemo(() => {
    const rand = mulberry32(4242 + Math.floor(hashString(item.id) * 999));
    const n = 90;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (rand() - 0.5) * 3.2;
      pos[i * 3 + 1] = rand() * 1.6 - 0.4;
      pos[i * 3 + 2] = (rand() - 0.5) * 2.6 - 0.2;
    }
    return pos;
  }, [item.id]);

  useFrame(({ clock, pointer }, delta) => {
    const t = clock.elapsedTime;
    const pulse = Math.pow(Math.sin(t * (item.bpm / 60) * Math.PI * 2) * 0.5 + 0.5, 3);

    if (world.current) {
      const ease = 1 - Math.exp(-2 * delta);
      world.current.rotation.y +=
        (Math.sin(t * 0.08) * 0.1 + pointer.x * 0.07 - world.current.rotation.y) * ease;
      world.current.rotation.x += (-pointer.y * 0.025 - world.current.rotation.x) * ease;
    }
    if (artifact.current) {
      artifact.current.rotation.y = t * 0.22;
      artifact.current.rotation.x = Math.sin(t * 0.17) * 0.14;
      artifact.current.position.y = 0.12 + Math.sin(t * 0.6) * 0.03 + pulse * 0.025;
      artifact.current.scale.setScalar(1 + pulse * 0.07);
    }
    if (rings.current) {
      rings.current.rotation.z = t * 0.22;
      rings.current.rotation.x = 0.5 + Math.sin(t * 0.2) * 0.12;
    }
    if (shards.current) {
      shards.current.rotation.y = -t * 0.16;
      shards.current.children.forEach((child, i) => {
        const s = shardSeeds[i];
        if (!s) return;
        child.position.y = s.pos[1] + Math.sin(t * s.speed + s.phase) * 0.06;
      });
    }
    if (floor.current) floor.current.uniforms.uTime.value = t;
    if (screen.current) screen.current.uniforms.uTime.value = t;
  });

  const artifactGeometry =
    variant === 0 ? (
      <icosahedronGeometry args={[0.3, 1]} />
    ) : variant === 1 ? (
      <torusKnotGeometry args={[0.19, 0.06, 110, 16]} />
    ) : variant === 2 ? (
      <octahedronGeometry args={[0.32, 0]} />
    ) : (
      <dodecahedronGeometry args={[0.29, 0]} />
    );

  return (
    <group ref={world}>
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]}>
        <planeGeometry args={[4, 4]} />
        <shaderMaterial
          ref={floor}
          uniforms={floorUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          vertexShader={FLOOR_VERT}
          fragmentShader={FLOOR_FRAG}
        />
      </mesh>

      {/* Walls */}
      <mesh position={[0, 0.4, -1.25]}>
        <planeGeometry args={[3.2, 1.9]} />
        <meshStandardMaterial color="#15110e" roughness={0.96} metalness={0.05} />
      </mesh>
      <mesh position={[-1.25, 0.4, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2.9, 1.9]} />
        <meshStandardMaterial color="#120f0d" roughness={0.96} metalness={0.05} />
      </mesh>

      {/* Skirting light along the wall bases */}
      <mesh position={[0, -0.495, -1.24]}>
        <boxGeometry args={[3.2, 0.008, 0.008]} />
        <meshBasicMaterial color={color} transparent opacity={0.5} toneMapped={false} />
      </mesh>
      <mesh position={[-1.24, -0.495, 0.1]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[2.7, 0.008, 0.008]} />
        <meshBasicMaterial color={color} transparent opacity={0.35} toneMapped={false} />
      </mesh>

      {/* Wall readout */}
      <mesh position={[0.1, 0.5, -1.235]}>
        <planeGeometry args={[1.5, 0.62]} />
        <shaderMaterial
          ref={screen}
          uniforms={screenUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          vertexShader={SCREEN_VERT}
          fragmentShader={SCREEN_FRAG}
        />
      </mesh>

      {/* Pedestal */}
      <mesh position={[0, -0.36, 0]}>
        <cylinderGeometry args={[0.46, 0.58, 0.28, 36]} />
        <meshStandardMaterial color="#1d1712" roughness={0.4} metalness={0.55} />
      </mesh>
      <mesh position={[0, -0.205, 0]}>
        <cylinderGeometry args={[0.47, 0.47, 0.012, 36]} />
        <meshBasicMaterial color={color} transparent opacity={0.4} toneMapped={false} />
      </mesh>

      {/* The project itself */}
      <group ref={artifact} position={[0, 0.12, 0]}>
        <mesh>
          {artifactGeometry}
          <meshPhysicalMaterial
            color={color}
            emissive={color}
            emissiveIntensity={1.3}
            roughness={0.18}
            metalness={0.15}
            transmission={0.22}
            thickness={0.9}
            clearcoat={1}
            clearcoatRoughness={0.15}
          />
        </mesh>
        <mesh scale={1.025}>
          {artifactGeometry}
          <meshBasicMaterial color="#fff4e6" wireframe transparent opacity={0.16} toneMapped={false} />
        </mesh>
      </group>

      {/* Orbit rings */}
      <group ref={rings} position={[0, 0.14, 0]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation={[Math.PI / 2 + i * 0.55, i * 0.7, 0]}>
            <torusGeometry args={[0.44 + i * 0.09, 0.0035, 6, 90]} />
            <meshBasicMaterial color={color} transparent opacity={0.5 - i * 0.12} toneMapped={false} />
          </mesh>
        ))}
      </group>

      {/* Shards */}
      <group ref={shards} position={[0, 0.14, 0]}>
        {shardSeeds.map((s, i) => (
          <mesh key={i} position={s.pos} scale={s.scale}>
            <octahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color={color} transparent opacity={0.7} toneMapped={false} />
          </mesh>
        ))}
      </group>

      {/* Light column */}
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.015, 0.14, 1.5, 20, 1, true]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.07}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Air */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[motes, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color={color}
          size={0.018}
          transparent
          opacity={0.55}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <ambientLight intensity={0.35} color="#ffd9bd" />
      <pointLight position={[0, 0.8, 0.8]} intensity={5} color={color} distance={5} decay={2} />
      <spotLight
        position={[2.4, 3, 2]}
        angle={0.6}
        penumbra={1}
        intensity={14}
        color="#fff1e0"
      />
      <pointLight position={[-1.8, 0.6, -0.8]} intensity={3} color="#5d7fb0" distance={5} />
    </group>
  );
}

export default function ProjectRoom({ item }: { item: MindItem }) {
  return (
    <div
      role="img"
      aria-label={`A small 3D memory room for ${item.title}`}
      className="relative h-[180px] w-full overflow-hidden rounded-2xl border border-line bg-[radial-gradient(80%_120%_at_50%_0%,#241a14_0%,#0c0907_70%)] sm:h-[210px]"
    >
      <Canvas
        dpr={[1, 1.6]}
        camera={{ position: [2.2, 1.4, 2.6], fov: 34, near: 0.1, far: 20 }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ camera }) => camera.lookAt(0, 0.05, 0)}
        style={{ background: "transparent" }}
      >
        <Room key={item.id} item={item} />
      </Canvas>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-4 py-3">
        <span className="label text-accent">Memory room</span>
        <span className="label-quiet text-ink-muted">{item.kindLabel}</span>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-4 bg-gradient-to-t from-[#0c0907] via-[#0c0907cc] to-transparent px-4 pb-3 pt-10">
        <span className="truncate text-[11px] text-ink-2">{item.title}</span>
        <span className="label-quiet shrink-0 tabular-nums text-ink-muted">
          {item.bpm} bpm
        </span>
      </div>
    </div>
  );
}
