"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";

import { AURAS } from "../lib/expressions";
import { headBounds } from "../lib/framing";
import type { MindItem } from "../lib/items";

/**
 * The thought clouds.
 *
 * Every entry on the current wire hangs in the space beside the face as a
 * soft cloud. Hovering one previews its mood on the face, clicking commits
 * it, and a second click (or a double click) opens the entry itself. The
 * clouds are the index now — there is no list to read.
 *
 * The world around them is deliberately thin: warm mist behind, dust in the
 * air, and a parallax lean that makes the field feel like it has depth. The
 * face stays the subject; everything else is weather.
 */

interface CloudFieldProps {
  items: MindItem[];
  selectedId: string | null;
  activeId: string | null;
  /** True while the entry drawer is open: the camera glides in and back. */
  focused: boolean;
  onSelect: (item: MindItem) => void;
  onOpen: (item: MindItem) => void;
  onHover: (id: string | null) => void;
}

interface Placed {
  item: MindItem;
  index: number;
  position: [number, number, number];
  size: number;
  seed: number;
  /** Distance from the centre of the mobile carousel; 0 on desktop rails. */
  rank: number;
}

/** Deterministic PRNG so the world is identical on every load. */
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic 0..1 per entry, so a cloud keeps its shape between renders. */
function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

/**
 * A cumulus drawn once into a canvas: overlapping soft lobes on a flat base,
 * white so the sprite material can tint it with the entry's aura.
 */
function makeCloudTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const puffs: [number, number, number][] = [
    [0.22, 0.66, 0.13],
    [0.36, 0.52, 0.19],
    [0.52, 0.46, 0.22],
    [0.68, 0.53, 0.18],
    [0.82, 0.66, 0.11],
    [0.3, 0.68, 0.16],
    [0.48, 0.68, 0.2],
    [0.65, 0.69, 0.16],
    [0.5, 0.58, 0.24],
  ];

  for (const [px, py, pr] of puffs) {
    const x = px * w;
    const y = py * h;
    const r = pr * w;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(255,255,255,0.55)");
    g.addColorStop(0.4, "rgba(255,255,255,0.24)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/* ------------------------------------------------------------------ */
/*  Weather                                                            */
/* ------------------------------------------------------------------ */

const DUST_VERT = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    // Slow upward drift, wrapped so the field never empties.
    p.y = mod(p.y + uTime * (0.008 + aSeed * 0.018) + 1.0, 2.0) - 1.0;
    p.x += sin(uTime * 0.18 + aSeed * 6.28) * 0.06;
    p.z += cos(uTime * 0.12 + aSeed * 9.42) * 0.04;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = (1.0 + aSeed * 2.2) * uPixelRatio * (6.0 / max(-mv.z, 0.5));
    gl_Position = projectionMatrix * mv;
    vAlpha = 0.12 + 0.5 * aSeed;
  }
`;

const DUST_FRAG = /* glsl */ `
  varying float vAlpha;
  uniform vec3 uColor;

  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uColor, soft * vAlpha);
  }
`;

/** Motes suspended in the air, catching the face's light. */
function Dust() {
  const dpr = useThree((s) => s.viewport.dpr);

  const { positions, seeds } = useMemo(() => {
    const n = 260;
    const rand = mulberry32(20261210);
    const pos = new Float32Array(n * 3);
    const sd = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (rand() - 0.5) * 3.6;
      pos[i * 3 + 1] = (rand() - 0.5) * 2.0;
      pos[i * 3 + 2] = -1.4 + rand() * 1.8;
      sd[i] = rand();
    }
    return { positions: pos, seeds: sd };
  }, []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uColor: { value: new THREE.Color("#ffd7b0") },
    }),
    []
  );

  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uPixelRatio.value = dpr;
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
      </bufferGeometry>
      <shaderMaterial
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexShader={DUST_VERT}
        fragmentShader={DUST_FRAG}
      />
    </points>
  );
}

/** Huge, barely-there cloud wisps that give the field a horizon. */
function Mist({ texture }: { texture: THREE.Texture }) {
  const group = useRef<THREE.Group>(null);

  const wisps = useMemo(
    () => [
      { pos: [-1.0, 0.55, -1.7] as const, scale: 2.8, opacity: 0.055, color: "#e0522c", phase: 0 },
      { pos: [1.1, -0.25, -2.0] as const, scale: 3.4, opacity: 0.045, color: "#54759c", phase: 2.1 },
      { pos: [-0.2, -0.85, -1.5] as const, scale: 2.4, opacity: 0.06, color: "#ffb488", phase: 4.2 },
      { pos: [0.4, 0.9, -2.2] as const, scale: 2.2, opacity: 0.04, color: "#8f6f9e", phase: 5.4 },
    ],
    []
  );

  useFrame(({ clock }) => {
    const g = group.current;
    if (!g) return;
    g.position.y = Math.sin(clock.elapsedTime * 0.05) * 0.06;
  });

  return (
    <group ref={group}>
      {wisps.map((w, i) => (
        <sprite key={i} position={[w.pos[0], w.pos[1], w.pos[2]]} scale={[w.scale, w.scale * 0.5, 1]}>
          <spriteMaterial
            map={texture}
            color={w.color}
            transparent
            opacity={w.opacity}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
            rotation={w.phase}
          />
        </sprite>
      ))}
    </group>
  );
}

/**
 * Faint synapses between neighbouring clouds. They turn the field from a
 * scatter of bubbles into one constellation, which is the whole idea: these
 * are thoughts from the same mind.
 */
function Filaments({ placed }: { placed: Placed[] }) {
  const material = useRef<THREE.LineBasicMaterial>(null);

  const geometry = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i < placed.length; i++) {
      let links = 0;
      for (let j = i + 1; j < placed.length && links < 2; j++) {
        const a = placed[i].position;
        const b = placed[j].position;
        const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        if (d < 0.4) {
          pts.push(a[0], a[1], a[2], b[0], b[1], b[2]);
          links++;
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [placed]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(({ clock }) => {
    if (material.current) {
      material.current.opacity = 0.1 + Math.sin(clock.elapsedTime * 0.5) * 0.03;
    }
  });

  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial
        ref={material}
        color="#e0522c"
        transparent
        opacity={0.1}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </lineSegments>
  );
}

/* ------------------------------------------------------------------ */
/*  One entry                                                          */
/* ------------------------------------------------------------------ */

function Cloud({
  placed,
  texture,
  selected,
  active,
  focus,
  alwaysLabel,
  onSelect,
  onOpen,
  onHover,
}: {
  placed: Placed;
  texture: THREE.Texture;
  selected: boolean;
  active: boolean;
  /** True once anything is chosen: everything else recedes. */
  focus: boolean;
  /** Mobile carousel: the centred cloud keeps its name on screen. */
  alwaysLabel: boolean;
  onSelect: (item: MindItem) => void;
  onOpen: (item: MindItem) => void;
  onHover: (id: string | null) => void;
}) {
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.SpriteMaterial>(null);
  const halo = useRef<THREE.SpriteMaterial>(null);
  const core = useRef<THREE.SpriteMaterial>(null);
  const swell = useRef(1);
  const age = useRef(0);
  const [hovered, setHovered] = useState(false);

  const { item, index, position, size, seed, rank } = placed;
  const rankFade = rank === 0 ? 1 : rank === 1 ? 0.58 : 0.32;
  const reduce = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );

  const color = useMemo(
    () => new THREE.Color(AURAS[item.mood.expression]?.rimColor ?? item.color),
    [item]
  );
  const coreColor = useMemo(
    () => color.clone().multiplyScalar(1.5).lerp(new THREE.Color("#fff1dd"), 0.35),
    [color]
  );

  // A cloud that scrolled away mid-hover must not leave the cursor stuck.
  useEffect(() => () => {
    document.body.style.cursor = "auto";
  }, []);

  useFrame(({ clock }, delta) => {
    const g = group.current;
    if (!g) return;
    const t = clock.elapsedTime;
    age.current += delta;

    // Bloom in one after another when a wire arrives.
    const intro = THREE.MathUtils.smoothstep(age.current - index * 0.035, 0, 0.8);
    const drift = reduce ? 0 : 1;

    g.position.set(
      position[0] + Math.sin(t * 0.22 + seed * 6.28) * 0.025 * drift,
      position[1] + Math.sin(t * 0.34 + seed * 9.42) * 0.03 * drift,
      position[2] + (selected ? 0.3 : 0)
    );

    const breathe = reduce ? 1 : 0.98 + Math.sin(t * 0.8 + seed * 9.0) * 0.02;
    const recede = focus && !selected && !hovered ? 0.55 : 1;
    const target =
      (selected ? 1.35 : hovered ? 1.2 : active ? 1.08 : 1) *
      (recede < 1 ? 0.92 : 1) *
      breathe *
      intro;
    swell.current += (target - swell.current) * (1 - Math.exp(-7 * delta));
    g.scale.setScalar(Math.max(swell.current, 0.0001));

    const ease = 1 - Math.exp(-6 * delta);
    const fade = intro;
    if (body.current) {
      const want =
        (selected ? 0.95 : hovered ? 0.8 : active ? 0.62 : 0.42) * recede * fade * rankFade;
      body.current.opacity += (want - body.current.opacity) * ease;
    }
    if (halo.current) {
      const want =
        (selected ? 0.42 : hovered ? 0.3 : active ? 0.2 : 0.12) * recede * fade * rankFade;
      halo.current.opacity += (want - halo.current.opacity) * ease;
    }
    if (core.current) {
      const want = (selected ? 0.7 : hovered ? 0.55 : 0.3) * recede * fade * rankFade;
      core.current.opacity += (want - core.current.opacity) * ease;
    }
  });

  return (
    <group ref={group} position={position}>
      <sprite
        scale={[size * 2.6, size * 1.35, 1]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(item);
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onOpen(item);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          onHover(item.id);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          onHover(null);
          document.body.style.cursor = "auto";
        }}
      >
        <spriteMaterial
          ref={body}
          map={texture}
          color={color}
          rotation={seed * Math.PI * 2}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>

      {/* The breath around the cloud, so it reads as light rather than a decal. */}
      <sprite position={[0.015, 0.012, -0.06]} scale={[size * 3.1, size * 1.7, 1]}>
        <spriteMaterial
          ref={halo}
          map={texture}
          color={color}
          rotation={seed * Math.PI * 2 + 0.7}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>

      {/* Dense centre: the thought has a nucleus. */}
      <sprite position={[0.004, -0.008, 0.035]} scale={[size * 1.25, size * 0.62, 1]}>
        <spriteMaterial
          ref={core}
          map={texture}
          color={coreColor}
          rotation={seed * Math.PI * 2 - 0.4}
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>

      {selected ? (
        <mesh position={[0, -size * 0.55, 0.01]}>
          <ringGeometry args={[size * 0.9, size * 0.94, 48]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.55}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ) : null}

      {hovered || selected || (alwaysLabel && rank === 0) ? (
        <Html
          center
          position={[0, -size * 1.0, 0.02]}
          zIndexRange={[30, 10]}
          style={{ pointerEvents: "none" }}
        >
          <div className="-translate-y-1 whitespace-nowrap rounded-full border border-white/10 bg-[#14110ecc] px-3 py-1.5 backdrop-blur-md">
            <span className="flex items-center gap-2">
              <span className="text-[9px] font-bold tabular-nums tracking-[0.2em] text-accent">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span aria-hidden className="h-3 w-px bg-white/15" />
              <span className="text-[11px] font-medium tracking-[0.02em] text-ink-2">
                {item.title}
              </span>
            </span>
          </div>
        </Html>
      ) : null}
    </group>
  );
}

/* ------------------------------------------------------------------ */

export default function CloudField({
  items,
  selectedId,
  activeId,
  focused,
  onSelect,
  onOpen,
  onHover,
}: CloudFieldProps) {
  const { viewport, camera, size } = useThree();
  const lean = useRef<THREE.Group>(null);

  const texture = useMemo(makeCloudTexture, []);
  useEffect(() => () => texture.dispose(), [texture]);

  // Camera home, captured once. The glide is relative to it, so a resize or a
  // different canvas never sends the portrait somewhere else.
  const home = useRef<THREE.Vector3 | null>(null);
  if (!home.current) home.current = camera.position.clone();
  const look = useRef(new THREE.Vector3(0, 0, 0));
  const wantPos = useMemo(() => new THREE.Vector3(), []);
  const wantLook = useMemo(() => new THREE.Vector3(), []);

  // A width test, not an aspect test: a phone with a tall footer is still a
  // phone, and the rail has no room there however square the canvas is.
  const narrow = size.width < 640;

  const placed = useMemo<Placed[]>(() => {
    if (!items.length) return [];

    const vw = viewport.width;
    const vh = viewport.height;
    const size = Math.min(vw, vh) * 0.075;

    // --- Phone: a carousel. Five clouds at most, centred on the active one,
    // sliding past each other in depth. The full rail is unreadable at this
    // width and turns the face into a hedge.
    if (narrow) {
      const n = items.length;
      const centre = Math.max(
        0,
        items.findIndex((i) => i.id === activeId)
      );
      const spacing = Math.max(size * 2.4, vw * 0.22);
      const seen = new Set<number>();
      const out: Placed[] = [];
      for (let k = -2; k <= 2; k++) {
        const idx = ((centre + k) % n + n) % n;
        if (seen.has(idx)) continue;
        seen.add(idx);
        const item = items[idx];
        const seed = hashString(item.id);
        const rank = Math.abs(k);
        out.push({
          item,
          index: idx,
          position: [k * spacing, -vh * 0.24 + rank * 0.015, 0.2 - rank * 0.26],
          size: size * 0.95 * (1 - rank * 0.1),
          seed,
          rank,
        });
      }
      return out;
    }

    // --- Desktop: two rails hugging the head. If the screen is too narrow for
    // a rail the clamp pulls it to the edge and the clouds overlap the cheeks
    // instead of disappearing off screen.
    const bounds = headBounds(vw, vh);
    const pad = size * 1.15;
    const leftX = Math.max(-vw / 2 + size * 1.1, bounds.left - pad);
    const rightX = Math.min(vw / 2 - size * 1.1, bounds.right + pad);
    const topY = vh * 0.4;
    const bottomY = -vh * 0.34;

    const left: MindItem[] = [];
    const right: MindItem[] = [];
    items.forEach((item, i) => {
      if (i % 2 === 0) left.push(item);
      else right.push(item);
    });

    const out: Placed[] = [];
    const place = (list: MindItem[], x: number, side: -1 | 1) => {
      list.forEach((item, i) => {
        const seed = hashString(item.id);
        const f = list.length === 1 ? 0.5 : (i + 0.5) / list.length;
        const y = topY - f * (topY - bottomY) + (seed - 0.5) * 0.06;
        const z = -0.12 + seed * 0.3;
        out.push({
          item,
          index: out.length,
          position: [x + side * seed * 0.03, y, z],
          size: size * (0.85 + seed * 0.3),
          seed,
          rank: 0,
        });
      });
    };
    place(left, leftX, -1);
    place(right, rightX, 1);
    return out;
  }, [items, activeId, narrow, viewport.width, viewport.height]);

  useFrame(({ pointer }, delta) => {
    // A gentle lean toward the pointer gives the flat portrait real depth.
    const g = lean.current;
    if (g) {
      const ease = 1 - Math.exp(-3 * delta);
      g.rotation.y += (pointer.x * 0.075 - g.rotation.y) * ease;
      g.rotation.x += (-pointer.y * 0.05 - g.rotation.x) * ease;
      g.position.x += (pointer.x * 0.04 - g.position.x) * ease;
      g.position.y += (pointer.y * 0.03 - g.position.y) * ease;
    }

    // Camera glide: lean toward the chosen cloud while its entry is open,
    // then ease all the way home when the drawer closes.
    const chosen = focused ? placed.find((p) => p.item.id === selectedId) : undefined;
    if (chosen) {
      wantPos.set(chosen.position[0] * 0.32, chosen.position[1] * 0.32, home.current!.z - 0.26);
      wantLook.set(chosen.position[0] * 0.45, chosen.position[1] * 0.45, 0);
    } else {
      wantPos.copy(home.current!);
      wantLook.set(0, 0, 0);
    }
    const camEase = 1 - Math.exp(-2.4 * delta);
    camera.position.lerp(wantPos, camEase);
    look.current.lerp(wantLook, camEase);
    camera.lookAt(look.current);
  });

  return (
    <>
      <Mist texture={texture} />
      <Dust />
      <group ref={lean}>
        {!narrow ? <Filaments placed={placed} /> : null}
        {placed.map((p) => (
          <Cloud
            key={p.item.id}
            placed={p}
            texture={texture}
            selected={p.item.id === selectedId}
            active={p.item.id === activeId}
            focus={selectedId !== null}
            alwaysLabel={narrow}
            onSelect={onSelect}
            onOpen={onOpen}
            onHover={onHover}
          />
        ))}
      </group>
    </>
  );
}
