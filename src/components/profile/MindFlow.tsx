"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

/**
 * The flow, rendered.
 *
 * A point-cloud mind rests on the left; a stream of ember particles leaves
 * it and travels right into the world. This is the thesis in one glance:
 * a thought becomes a build becomes proof in real life. Light on purpose —
 * one points mesh, one particle stream, no models, no post-processing.
 */

const GROUND = "#100e0c";
const INK = "#d3cabd";
const EMBER = "#e0522c";

/** The mind: 14.5k vertices from the brain point cloud, slowly turning. */
function Mind() {
  const ref = useRef<THREE.Points>(null);
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/models/brain-points.json")
      .then((r) => r.json())
      .then((data: { points: number[] }) => {
        if (!alive) return;
        const g = new THREE.BufferGeometry();
        g.setAttribute(
          "position",
          new THREE.Float32BufferAttribute(data.points, 3)
        );
        setGeometry(g);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.12;
  });

  if (!geometry) return null;
  return (
    <points ref={ref} geometry={geometry} position={[-2.7, 0.1, 0]} scale={1.6}>
      <pointsMaterial
        size={0.02}
        color={INK}
        transparent
        opacity={0.5}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/** The flow: particles emitted from the mind, drifting out into the world. */
function Stream({ count = 520 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);

  const { positions, phase, speed, sway } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    const speed = new Float32Array(count);
    const sway = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      phase[i] = Math.random();
      speed[i] = 0.05 + Math.random() * 0.08;
      sway[i] = (Math.random() - 0.5) * 2;
      positions[i * 3] = -2;
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = 0;
    }
    return { positions, phase, speed, sway };
  }, [count]);

  useFrame((state) => {
    const pts = ref.current;
    if (!pts) return;
    const t = state.clock.elapsedTime;
    const attr = pts.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const u = (phase[i] + t * speed[i]) % 1;
      // Leave the mind (x ~ -2), travel right, gently lifting and dispersing.
      const x = -2 + u * 5.4;
      const spread = u * u;
      const y =
        0.1 +
        Math.sin(u * Math.PI) * 0.35 +
        sway[i] * spread * 0.9;
      const z = sway[i] * spread * 1.1;
      attr.setXYZ(i, x, y, z);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.035}
        color={EMBER}
        transparent
        opacity={0.75}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export default function MindFlow() {
  const wrap = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(true);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={wrap}
      className="relative h-[240px] overflow-hidden rounded-xl border border-line bg-ground-deep sm:h-[300px]"
    >
      <Canvas
        frameloop={active && !reduced ? "always" : "demand"}
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.5, 6.2], fov: 45 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <fog attach="fog" args={[GROUND, 6.5, 12]} />
        <Mind />
        <Stream />
      </Canvas>

      {/* Stage markers, quiet, aligned to the three columns of the story. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 grid grid-cols-3 px-5 pb-3">
        <span className="label-quiet text-ink-3">Mind</span>
        <span className="label-quiet text-center text-ink-3">Build</span>
        <span className="label-quiet text-right text-ink-3">Real life</span>
      </div>
    </div>
  );
}
