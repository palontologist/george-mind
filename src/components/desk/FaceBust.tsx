"use client";

import { useState, type MutableRefObject } from "react";

import MindFace from "../MindFace";
import type { MindState } from "../../lib/useMindDriver";
import type { WorldRefs } from "../../lib/world";

export interface FaceBustProps {
  mind: MutableRefObject<MindState>;
  refs: MutableRefObject<WorldRefs>;
  modelUrl: string | null;
  headChecked: boolean;
  emphasis?: number;
}

/**
 * Mini bust of George, reacting beside the laptop.
 *
 * Gated on the GLB actually mounting (onReport fires once from inside
 * GLBMindFace): before that, MindFace shows the procedural fallback, whose
 * unit scale is ~3x the GLB's — a giant blob on the desk for the whole
 * decode. Pedestal-only during load; fallback only when the GLB is truly
 * absent (checked + no URL), scaled to match.
 */
export default function FaceBust({ mind, refs, modelUrl, headChecked, emphasis = 0 }: FaceBustProps) {
  const [glbReady, setGlbReady] = useState(false);
  const showHead = glbReady || (headChecked && modelUrl === null);
  const headScale = modelUrl ? 2.3 * (1 + emphasis * 0.03) : 0.62;

  return (
    <group position={[1.45, 0, 1.0]} rotation={[0, -0.4, 0]}>
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.23, 0.6, 28]} />
        <meshStandardMaterial color="#33363b" roughness={0.32} metalness={0.85} envMapIntensity={0.9} />
      </mesh>
      {/* Mounted-but-hidden until the GLB reports in: gating on mount
          would deadlock (onReport only fires after mount). */}
      <group position={[0, 0.88, 0]} scale={headScale} visible={showHead}>
        <MindFace
          mind={mind}
          refs={refs}
          modelUrl={modelUrl}
          upright={0.35}
          onReport={() => setGlbReady(true)}
        />
      </group>
    </group>
  );
}
