"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { motion, useMotionValue, useSpring, useTransform, useMotionTemplate } from "framer-motion";
import * as THREE from "three";

import { useHeadModel, HEAD_MODEL_URL } from "./MindFace";
import StageEnvironment from "./StageEnvironment";
import CameraRig, { type DeskPhase } from "./desk/CameraRig";
import DeskProps, { DeskLights } from "./desk/DeskProps";
import ScreenBrowser from "./desk/ScreenBrowser";
import FaceBust from "./desk/FaceBust";
import AwardsShelf from "./desk/AwardsShelf";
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
  const {
    emotion,
    emphasis = 0,
    items,
    selectedId,
    activeId,
    onSelect,
    onHover,
    modelUrl,
    headChecked,
    phase,
    onEnterReading,
    onArrived,
    onExited,
  } = props;
  const mind = useRef<MindState>(createMindState());
  const refs = useRef<WorldRefs>(createWorldRefs());
  const emotionRef = useRef<ExpressionKey>(emotion);
  const world = useRef<THREE.Group>(null);

  useEffect(() => {
    emotionRef.current = emotion;
  }, [emotion]);

  useMindDriver(mind, emotionRef);

  useEffect(() => {
    refs.current.lookAt.set(0, 1.1, 6);
  }, []);

  return (
    <>
      <StageEnvironment intensity={0.35} />
      <CameraRig phase={phase} world={world} onArrived={onArrived} onExited={onExited} />
      <group ref={world}>
        <DeskProps />
        <ScreenBrowser
          items={items}
          selectedId={selectedId}
          activeId={activeId}
          phase={phase}
          onSelect={onSelect}
          onHover={onHover}
          onEnterReading={onEnterReading}
        />
        <FaceBust
          mind={mind}
          refs={refs}
          modelUrl={modelUrl}
          headChecked={headChecked}
          emphasis={emphasis}
        />
        <AwardsShelf />
      </group>
      <DeskLights />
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
