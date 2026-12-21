"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { motion, useMotionValue, useSpring, useTransform, useMotionTemplate } from "framer-motion";
import * as THREE from "three";

import MindFace, { useHeadModel, HEAD_MODEL_URL } from "./MindFace";
import StageEnvironment from "./StageEnvironment";
import { createMindState, useMindDriver, type MindState } from "../lib/useMindDriver";
import { createWorldRefs, type WorldRefs } from "../lib/world";
import type { MindItem } from "../lib/items";
import type { ExpressionKey } from "../lib/expressions";

/**
 * The desk (after Anushhka Thakur's room, rebuilt for the mind).
 *
 * George sits in a laptop on a desk: the screen is the project browser —
 * drawn to a CanvasTexture and hit-tested by raycast, so rows are properly
 * hoverable/clickable without fragile DOM projection — and beside it a
 * miniature bust of the same face reacts to whatever is browsed. Detail
 * layer (gd3.kr): a chrome cursor follower whose gradient tilts with
 * pointer velocity, plus pointer-parallax on the whole room.
 *
 * Props mirror the old MindStage contract so the homepage swap is lossless.
 */

interface DeskStageProps {
  emotion: ExpressionKey;
  emphasis?: number;
  focused?: boolean;
  items: MindItem[];
  selectedId: string | null;
  activeId: string | null;
  onSelect: (item: MindItem) => void;
  onOpen: (item: MindItem) => void;
  onHover: (id: string | null) => void;
  onReady?: () => void;
}

/* ------------------------------------------------------------------ */
/*  Procedural desk textures (no external assets)                      */
/* ------------------------------------------------------------------ */

function woodTexture() {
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

function keyboardTexture() {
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

/* ------------------------------------------------------------------ */
/*  Laptop screen: canvas-drawn UI + raycast rows                      */
/* ------------------------------------------------------------------ */

const SW = 1024;
const SH = 640;
const HEADER_H = 54;
const FOOTER_H = 48;
const ROW_H = 62;
const ROWS_VISIBLE = Math.floor((SH - HEADER_H - FOOTER_H) / ROW_H);

function drawScreen(
  g: CanvasRenderingContext2D,
  items: MindItem[],
  opts: { selectedId: string | null; activeId: string | null; hoverId: string | null; winStart: number }
) {
  const { selectedId, activeId, hoverId, winStart } = opts;
  const active = items.find((i) => i.id === activeId) ?? items.find((i) => i.id === selectedId) ?? items[0];

  g.fillStyle = "#0c0e11";
  g.fillRect(0, 0, SW, SH);

  // Header
  g.fillStyle = "#14171b";
  g.fillRect(0, 0, SW, HEADER_H);
  const dot = (x: number, col: string) => {
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, HEADER_H / 2, 7, 0, Math.PI * 2);
    g.fill();
  };
  dot(24, "#ff5f57");
  dot(50, "#febc2e");
  dot(76, "#28c840");
  g.fillStyle = "#9aa3ad";
  g.font = "600 20px system-ui, sans-serif";
  g.textBaseline = "middle";
  g.fillText("george.karani — mind", 104, HEADER_H / 2 + 1);
  g.fillStyle = "#5b6470";
  g.font = "600 15px system-ui, sans-serif";
  const kind = active?.kindLabel ?? "";
  g.fillText(kind.toUpperCase(), SW - 24 - g.measureText(kind.toUpperCase()).width, HEADER_H / 2 + 1);
  g.fillStyle = "rgba(255,255,255,0.08)";
  g.fillRect(0, HEADER_H, SW, 1);

  // Rows
  const visible = items.slice(winStart, winStart + ROWS_VISIBLE);
  visible.forEach((item, vi) => {
    const y = HEADER_H + vi * ROW_H;
    const isActive = item.id === (active?.id ?? hoverId);
    const isHover = item.id === hoverId;
    const isSelected = item.id === selectedId;
    if (isActive || isHover) {
      g.fillStyle = isHover && !isActive ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.08)";
      g.fillRect(0, y, SW, ROW_H);
    }
    if (isSelected) {
      g.fillStyle = item.color;
      g.fillRect(0, y, 5, ROW_H);
    }
    g.fillStyle = "#5f6873";
    g.font = "600 17px system-ui, sans-serif";
    g.fillText(String(winStart + vi + 1).padStart(2, "0"), 26, y + ROW_H / 2);

    g.fillStyle = "#eef1f4";
    g.font = "600 25px system-ui, sans-serif";
    g.fillText(truncate(item.title, 34), 78, y + ROW_H / 2 - 11);
    if (item.metrics) {
      g.fillStyle = "#7d8590";
      g.font = "19px system-ui, sans-serif";
      g.fillText(truncate(item.metrics, 52), 78, y + ROW_H / 2 + 16);
    }

    // Strain bar + bpm
    const bx = SW - 170;
    g.fillStyle = "rgba(255,255,255,0.12)";
    g.beginPath();
    g.roundRect(bx, y + ROW_H / 2 - 22, 96, 7, 4);
    g.fill();
    g.fillStyle = item.color;
    g.beginPath();
    g.roundRect(bx, y + ROW_H / 2 - 22, Math.max(8, 96 * item.strain), 7, 4);
    g.fill();
    g.fillStyle = "#6b7480";
    g.font = "500 16px system-ui, sans-serif";
    g.fillText(`${item.bpm} BPM`, bx, y + ROW_H / 2 + 2);

    g.fillStyle = isSelected ? item.color : "#8a94a0";
    g.font = "500 22px system-ui, sans-serif";
    const arrow = isSelected ? "open ↗" : "→";
    const arrowW = g.measureText(arrow).width;
    // Selected arrow sits left of the strain bar so it never collides with BPM.
    const arrowX = isSelected ? bx - 16 - arrowW : SW - 30 - arrowW;
    g.fillText(arrow, arrowX, y + ROW_H / 2);

    g.fillStyle = "rgba(255,255,255,0.06)";
    g.fillRect(0, y + ROW_H - 1, SW, 1);
  });

  // Footer
  const fy = SH - FOOTER_H;
  g.fillStyle = "#14171b";
  g.fillRect(0, fy, SW, FOOTER_H);
  g.fillStyle = "rgba(255,255,255,0.08)";
  g.fillRect(0, fy, SW, 1);
  g.font = "500 18px system-ui, sans-serif";
  g.fillStyle = "#5b6470";
  g.fillText("FEELING", 24, fy + FOOTER_H / 2);
  g.fillStyle = "#c8cfd6";
  const feeling = active ? `${active.mood.expressionLabel} · ${active.mood.aura}` : "—";
  g.fillText(feeling, 118, fy + FOOTER_H / 2);
  const hint = selectedId ? "click again to open" : "hover to feel · click to commit";
  g.fillStyle = "#5b6470";
  g.fillText(hint, SW - 24 - g.measureText(hint).width, fy + FOOTER_H / 2);
}

function truncate(s: string, n: number) {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

/* ------------------------------------------------------------------ */
/*  Chrome cursor follower (gd3.kr's tilt-cursor, DOM edition)         */
/* ------------------------------------------------------------------ */

function ChromeCursor() {
  const [enabled, setEnabled] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches
  );
  // Wake on the first real mouse move even when the media query can't see
  // the pointer (embedded webviews, headless, some Linux setups).
  useEffect(() => {
    if (enabled) return;
    const wake = (e: PointerEvent) => {
      if (e.pointerType === "mouse") setEnabled(true);
    };
    window.addEventListener("pointermove", wake, { passive: true });
    return () => window.removeEventListener("pointermove", wake);
  }, [enabled]);
  const mx = useMotionValue(-100);
  const my = useMotionValue(-100);
  const vx = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 420, damping: 32, mass: 0.6 });
  const y = useSpring(my, { stiffness: 420, damping: 32, mass: 0.6 });
  const bgX = useTransform(vx, [-1400, 1400], ["18%", "82%"]);
  const bg = useMotionTemplate`linear-gradient(115deg, #f2f5f8 0%, #93a7ba 38%, #eef3f8 58%, #66788c 100%)`;
  const bgPos = useMotionTemplate`${bgX} 50%`;
  const [pressed, setPressed] = useState(false);
  const last = useRef({ x: 0, t: 0 });

  useEffect(() => {
    if (!enabled) return;
    const move = (e: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(1, now - last.current.t);
      vx.set(THREE.MathUtils.clamp(((e.clientX - last.current.x) / dt) * 1000, -1400, 1400));
      last.current = { x: e.clientX, t: now };
      mx.set(e.clientX);
      my.set(e.clientY);
    };
    const down = () => setPressed(true);
    const up = () => setPressed(false);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
    };
  }, [enabled, mx, my, vx]);

  if (!enabled) return null;
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[90] -ml-[18px] -mt-[10px] h-5 w-9 rounded-full shadow-[0_2px_14px_rgba(0,0,0,0.45)] ring-1 ring-white/50"
      style={{
        x,
        y,
        backgroundImage: bg,
        backgroundPosition: bgPos,
        backgroundSize: "220% 220%",
        scale: pressed ? 0.8 : 1,
      }}
    />
  );
}

/* ------------------------------------------------------------------ */
/*  Scene                                                              */
/* ------------------------------------------------------------------ */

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

type DeskPhase = "desk" | "entering" | "reading" | "exiting";

const DESK_POS = new THREE.Vector3(0, 1.7, 5.6);
const DESK_TGT = new THREE.Vector3(0, 0.45, 0);
const SCREEN_CENTER = new THREE.Vector3(-1.1, 0.96, -0.64);
const SCREEN_POS = new THREE.Vector3(-0.82, 1.3, 1.25);
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lookScratch = new THREE.Vector3();

function Contents(
  props: DeskStageProps & {
    modelUrl: string | null;
    headChecked: boolean;
    phase: DeskPhase;
    onEnterReading: (item: MindItem) => void;
    onArrived: () => void;
    onExited: () => void;
  }
) {
  const { emotion, emphasis = 0, items, selectedId, activeId, onSelect, onHover, modelUrl, headChecked, phase, onEnterReading, onArrived, onExited } = props;
  const mind = useRef<MindState>(createMindState());
  const refs = useRef<WorldRefs>(createWorldRefs());
  const emotionRef = useRef<ExpressionKey>(emotion);
  const world = useRef<THREE.Group>(null);

  const wood = useMemo(() => woodTexture(), []);
  const keys = useMemo(() => keyboardTexture(), []);
  useEffect(() => () => {
    wood.dispose();
    keys.dispose();
  }, [wood, keys]);

  useEffect(() => {
    emotionRef.current = emotion;
  }, [emotion]);

  useMindDriver(mind, emotionRef);

  useEffect(() => {
    refs.current.lookAt.set(0, 1.1, 6);
  }, []);

  const flight = useRef(0);
  useFrame((state, delta) => {
    const w = world.current;
    if (!w) return;
    const k = 1 - Math.exp(-4 * delta);

    // Room parallax only while at the desk; it settles to neutral while flying.
    const px = phase === "desk" ? state.pointer.x * 0.045 : 0;
    const py = phase === "desk" ? -state.pointer.y * 0.025 : 0;
    w.rotation.y += (px - w.rotation.y) * k;
    w.rotation.x += (py - w.rotation.x) * k;

    // Camera flight into the laptop screen (and back).
    const target = phase === "entering" || phase === "reading" ? 1 : 0;
    if (flight.current !== target) {
      const step = (delta / 1.5) * Math.sign(target - flight.current);
      flight.current = THREE.MathUtils.clamp(flight.current + step, 0, 1);
      if (flight.current === 1 && phase === "entering") onArrived();
      if (flight.current === 0 && phase === "exiting") onExited();
    }
    if (flight.current > 0 || phase === "entering" || phase === "exiting") {
      const e = easeInOutCubic(flight.current);
      const cam = state.camera as THREE.PerspectiveCamera;
      cam.position.lerpVectors(DESK_POS, SCREEN_POS, e);
      lookScratch.lerpVectors(DESK_TGT, SCREEN_CENTER, e);
      cam.lookAt(lookScratch);
      const fov = THREE.MathUtils.lerp(40, 52, e);
      if (Math.abs(cam.fov - fov) > 0.01) {
        cam.fov = fov;
        cam.updateProjectionMatrix();
      }
    }
  });

  /* --- laptop screen texture --- */
  const screenCanvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = SW;
    c.height = SH;
    return c;
  }, []);
  const screenTex = useMemo(() => {
    const t = new THREE.CanvasTexture(screenCanvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [screenCanvas]);
  useEffect(() => () => screenTex.dispose(), [screenTex]);

  const [hoverId, setHoverId] = useState<string | null>(null);
  const [winStart, setWinStart] = useState(0);

  // Keep the active row inside the visible window.
  useEffect(() => {
    const idx = items.findIndex((i) => i.id === (activeId ?? selectedId));
    if (idx < 0) return;
    setWinStart((ws) => {
      if (idx < ws) return idx;
      if (idx >= ws + ROWS_VISIBLE) return Math.min(idx - ROWS_VISIBLE + 1, Math.max(0, items.length - ROWS_VISIBLE));
      return ws;
    });
  }, [activeId, selectedId, items]);

  useEffect(() => {
    const g = screenCanvas.getContext("2d")!;
    drawScreen(g, items, { selectedId, activeId, hoverId, winStart });
    screenTex.needsUpdate = true;
  }, [screenCanvas, screenTex, items, selectedId, activeId, hoverId, winStart]);

  const rowAt = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    if (!e.uv) return null;
    const y = (1 - e.uv.y) * SH;
    if (y < HEADER_H || y > SH - FOOTER_H) return null;
    const idx = winStart + Math.floor((y - HEADER_H) / ROW_H);
    return items[idx] ?? null;
  };

  const lampShadeQuat = useMemo(() => {
    const pos = new THREE.Vector3(-2.45, 2.0, -0.95);
    const target = new THREE.Vector3(-0.8, 0.3, 0.4);
    const dir = target.clone().sub(pos).normalize();
    // Cone opens along -Y; aim the opening at the desk.
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate());
  }, []);

  // Gate the bust on the GLB actually mounting (onReport fires once from
  // inside GLBMindFace): before that, MindFace shows the procedural
  // fallback, whose unit scale is ~3x the GLB's — a giant blob on the desk
  // for the whole decode. Pedestal-only during load; fallback only when
  // the GLB is truly absent (checked + no URL), scaled to match.
  const [glbReady, setGlbReady] = useState(false);
  const showHead = glbReady || (headChecked && modelUrl === null);
  const headScale = modelUrl ? 2.3 * (1 + emphasis * 0.03) : 0.62;

  return (
    <>
      <StageEnvironment intensity={0.35} />
      <group ref={world}>
        <mesh position={[0, 3.2, -2.4]} receiveShadow>
          <planeGeometry args={[30, 12]} />
          <meshStandardMaterial color="#372b20" roughness={0.96} metalness={0} />
        </mesh>

        <mesh position={[0, -0.09, 0]} receiveShadow castShadow>
          <boxGeometry args={[13, 0.18, 4.6]} />
          <meshStandardMaterial map={wood} roughness={0.72} metalness={0.05} envMapIntensity={0.35} />
        </mesh>

        {/* Laptop */}
        <group position={[-0.95, 0, 0.35]} rotation={[0, 0.15, 0]} scale={1.18}>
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

          <group position={[0, 0.07, -0.74]} rotation={[-0.18, 0, 0]}>
            <mesh position={[0, 0.75, 0]} castShadow>
              <boxGeometry args={[2.3, 1.5, 0.05]} />
              <meshStandardMaterial color="#17181a" roughness={0.32} metalness={0.8} envMapIntensity={1} />
            </mesh>
            <mesh
              position={[0, 0.75, 0.028]}
              onPointerMove={(e) => {
                if (phase !== "desk") return;
                const item = rowAt(e);
                const id = item?.id ?? null;
                if (id !== hoverId) {
                  setHoverId(id);
                  onHover(id);
                }
              }}
              onPointerOut={() => {
                setHoverId(null);
                onHover(null);
              }}
              onClick={(e) => {
                if (phase !== "desk") return;
                const item = rowAt(e);
                if (!item) return;
                if (item.id === selectedId) onEnterReading(item);
                else {
                  onSelect(item);
                  onHover(item.id);
                }
              }}
              onWheel={(e) => {
                e.stopPropagation();
                setWinStart((ws) =>
                  THREE.MathUtils.clamp(ws + Math.sign(e.deltaY), 0, Math.max(0, items.length - ROWS_VISIBLE))
                );
              }}
            >
              <planeGeometry args={[2.14, 1.34]} />
              <meshBasicMaterial map={screenTex} toneMapped={false} />
            </mesh>
          </group>
        </group>

        {/* Mini bust of George, reacting beside the laptop */}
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
          {[
            ["#5d3b2a", 0],
            ["#2e4038", 0.055],
            ["#333a4a", 0.11],
          ].map(([color, y]) => (
            <mesh key={color} position={[0, 0.035 + (y as number), 0]} rotation={[0, (y as number) * 3, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.72, 0.07, 0.5]} />
              <meshStandardMaterial color={color as string} roughness={0.8} metalness={0} />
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
      </group>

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

/* ------------------------------------------------------------------ */
/*  Reading view — the screen, enlarged (flies in after the dolly)     */
/* ------------------------------------------------------------------ */

function ReadingOverlay({
  item,
  active,
  onClose,
}: {
  item: MindItem;
  active: boolean;
  onClose: () => void;
}) {
  return (
    <motion.div
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px] sm:p-8"
      style={{ pointerEvents: active ? "auto" : "none" }}
      initial={false}
      animate={{ opacity: active ? 1 : 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      onClick={onClose}
    >
      <motion.article
        className="max-h-full w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/12 bg-[#0c0e11]/95 shadow-[0_40px_120px_rgba(0,0,0,0.6)]"
        initial={false}
        animate={{ opacity: active ? 1 : 0, scale: active ? 1 : 0.94, y: active ? 0 : 14 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-7 pt-6 sm:px-9">
          <span className="text-[10px] font-medium uppercase tracking-[0.22em]" style={{ color: item.color }}>
            {item.kindLabel}
          </span>
          <span aria-hidden className="h-px w-8 bg-white/20" />
          <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-500">{item.region.label}</span>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto rounded-lg border border-white/15 px-3.5 py-1.5 text-[10px] uppercase tracking-[0.18em] text-zinc-300 transition-colors hover:border-white/40 hover:text-white"
          >
            ← Back to desk · Esc
          </button>
        </div>

        <div className="px-7 pb-8 pt-4 sm:px-9">
          <h2 className="text-[clamp(1.7rem,3.4vw,2.6rem)] font-semibold leading-[1.08] tracking-[-0.02em] text-zinc-50">
            {item.title}
          </h2>
          {item.subtitle ? <p className="mt-3 text-sm leading-relaxed text-zinc-400">{item.subtitle}</p> : null}

          {item.metrics ? (
            <div className="mt-6">
              <p className="text-[10px] font-medium uppercase tracking-[0.22em]" style={{ color: item.color }}>
                Result
              </p>
              <p className="mt-2 text-sm leading-relaxed text-zinc-200">{item.metrics}</p>
            </div>
          ) : null}

          <p className="mt-5 max-w-[42rem] text-[15px] leading-[1.75] text-zinc-300">{item.content}</p>

          {item.media?.type === "video" ? (
            <div className="mt-7 overflow-hidden rounded-2xl border border-white/10 bg-black/40">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-400">
                  {item.media.label ?? "Proof of work"}
                </span>
                <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-600">Video</span>
              </div>
              <video className="aspect-video w-full bg-black" controls preload="metadata" playsInline src={item.media.src}>
                Your browser does not support the video tag.
              </video>
            </div>
          ) : null}
          {item.media?.type === "image" ? (
            <div className="mt-7 overflow-hidden rounded-2xl border border-white/10 bg-black/40">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-400">
                  {item.media.label ?? "Proof of work"}
                </span>
                <span className="text-[10px] uppercase tracking-[0.22em] text-zinc-600">Image</span>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element -- project proof media */}
              <img src={item.media.src} alt={item.title} className="max-h-[380px] w-full object-cover" />
            </div>
          ) : null}

          <div className="mt-7 rounded-xl border border-white/10 bg-white/[0.03] p-5">
            <p className="text-[10px] font-medium uppercase tracking-[0.22em]" style={{ color: item.color }}>
              How it felt · {item.mood.aura}
            </p>
            <p className="mt-2.5 font-serif text-[16px] italic leading-relaxed text-zinc-100">
              “{item.mood.thought}”
            </p>
            <div className="mt-4 flex items-center gap-3">
              <span className="h-1.5 w-36 overflow-hidden rounded-full bg-white/10">
                <span className="block h-full rounded-full" style={{ width: `${Math.round(item.strain * 100)}%`, backgroundColor: item.color }} />
              </span>
              <span className="text-[11px] tabular-nums text-zinc-500">
                strain {Math.round(item.strain * 100)} · {item.bpm} BPM · {item.mood.expressionLabel}
              </span>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            {item.luma ? (
              <a href={item.luma} target="_blank" rel="noreferrer noopener" className="rounded-lg bg-[#e4572e] px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-white transition-opacity hover:opacity-85">
                Luma ↗
              </a>
            ) : null}
            {item.document ? (
              <a href={item.document} target="_blank" rel="noreferrer noopener" className="rounded-lg border border-white/20 px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-200 transition-colors hover:border-white/50 hover:text-white">
                Certificates ↗
              </a>
            ) : null}
            {item.repo ? (
              <a
                href={item.repo.startsWith("http") ? item.repo : `https://${item.repo}`}
                target="_blank"
                rel="noreferrer noopener"
                className="rounded-lg border border-white/20 px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-200 transition-colors hover:border-white/50 hover:text-white"
              >
                Source ↗
              </a>
            ) : null}
          </div>
        </div>
      </motion.article>
    </motion.div>
  );
}

export default function DeskStage(props: DeskStageProps) {
  const head = useHeadModel(HEAD_MODEL_URL);
  const readyRef = useRef(false);
  const { onReady } = props;
  const [finePointer] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches
  );
  const [phase, setPhase] = useState<DeskPhase>("desk");
  const [readingItem, setReadingItem] = useState<MindItem | null>(null);

  useEffect(() => {
    if (head.checked && !readyRef.current) {
      readyRef.current = true;
      onReady?.();
    }
  }, [head.checked, onReady]);

  const enterReading = useCallbackSafe((item: MindItem) => {
    setReadingItem(item);
    setPhase("entering");
  });
  const closeReading = useCallbackSafe(() => {
    setPhase((p) => (p === "reading" || p === "entering" ? "exiting" : p));
  });

  useEffect(() => {
    if (phase !== "reading" && phase !== "entering") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeReading();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, closeReading]);

  return (
    <div className="relative h-full w-full" style={finePointer ? { cursor: "none" } : undefined}>
      <ChromeCursor />
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 1.7, 5.6], fov: 40, near: 0.1, far: 60 }}
        onCreated={(state) => {
          // three r187 removed PCFSoftShadowMap; fiber maps shadows→PCFSoft
          // and warns. Pin the supported PCF type explicitly.
          state.gl.shadowMap.type = THREE.PCFShadowMap;
          state.camera.lookAt(0, 0.45, 0);
        }}
      >
        <color attach="background" args={["#171310"]} />
        <Contents
          {...props}
          modelUrl={head.url}
          headChecked={head.checked}
          phase={phase}
          onEnterReading={enterReading}
          onArrived={() => setPhase("reading")}
          onExited={() => {
            setPhase("desk");
            setReadingItem(null);
          }}
        />
      </Canvas>
      {readingItem ? (
        <ReadingOverlay item={readingItem} active={phase === "reading"} onClose={closeReading} />
      ) : null}
    </div>
  );
}

function useCallbackSafe<A extends unknown[]>(fn: (...args: A) => void) {
  const ref = useRef(fn);
  ref.current = fn;
  return useMemo(() => (...args: A) => ref.current(...args), []);
}
