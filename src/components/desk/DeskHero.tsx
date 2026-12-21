"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import type { ExpressionKey } from "../../lib/expressions";
import { findKind, type MindItem } from "../../lib/items";
import { PROFILE } from "../../lib/profile";

/**
 * The desk, as the front door.
 *
 * Only capable desktops get the canvas: at least 1024px wide, no
 * prefers-reduced-motion, and a working WebGL context. Everything else gets
 * a quiet 2D still of the desk until the full mobile browser lands. The
 * decision is re-evaluated on resize and on media-query changes.
 */

const DeskStage = dynamic(() => import("../DeskStage"), {
  ssr: false,
  loading: () => <DeskSkeleton />,
});

const DESKTOP_QUERY = "(min-width: 1024px)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** The laptop browses projects; events and episodes stay in the mind atlas. */
const DESK_ITEMS: MindItem[] = findKind("projects").items;

/* The probe result never changes for a document, so cache it. */
let webglProbe: boolean | null = null;

function hasWebGL(): boolean {
  if (webglProbe !== null) return webglProbe;
  if (typeof window === "undefined") return false;

  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    webglProbe = gl !== null;
    // Release the throwaway context instead of holding a GPU slot.
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    webglProbe = false;
  }

  return webglProbe;
}

function canRenderDesk(): boolean {
  if (typeof window === "undefined") return false;
  if (!window.matchMedia(DESKTOP_QUERY).matches) return false;
  if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return false;
  return hasWebGL();
}

function useDeskMode(): "3d" | "2d" {
  // SSR and the first client paint stay on the light path; the effect
  // upgrades capable desktops once window and WebGL are actually there.
  const [mode, setMode] = useState<"3d" | "2d">("2d");

  useEffect(() => {
    const update = () => setMode(canRenderDesk() ? "3d" : "2d");
    update();

    const desktop = window.matchMedia(DESKTOP_QUERY);
    const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
    desktop.addEventListener("change", update);
    reducedMotion.addEventListener("change", update);
    window.addEventListener("resize", update);

    return () => {
      desktop.removeEventListener("change", update);
      reducedMotion.removeEventListener("change", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return mode;
}

export default function DeskHero() {
  const mode = useDeskMode();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const selected = useMemo(
    () => DESK_ITEMS.find((item) => item.id === selectedId) ?? null,
    [selectedId]
  );

  // Hover previews a mood; selection commits it. Before anything is chosen
  // the first project stands in, so the face is never blank.
  const hovered = useMemo(
    () => (hoverId ? DESK_ITEMS.find((item) => item.id === hoverId) ?? null : null),
    [hoverId]
  );

  const active = hovered ?? selected ?? DESK_ITEMS[0] ?? null;
  const emotion: ExpressionKey = active?.mood.expression ?? "neutral";

  const select = useCallback((item: MindItem) => {
    setSelectedId(item.id);
  }, []);

  const openItem = useCallback((item: MindItem) => {
    setSelectedId(item.id);
  }, []);

  const hover = useCallback((id: string | null) => setHoverId(id), []);
  const handleReady = useCallback(() => setReady(true), []);

  if (mode === "2d") {
    return <DeskFallback items={DESK_ITEMS} />;
  }

  return (
    <section
      aria-label="George Karani's desk"
      className="relative h-[100svh] w-full overflow-hidden bg-ground text-ink"
    >
      <div className="absolute inset-0">
        <DeskStage
          emotion={emotion}
          emphasis={1}
          focused={false}
          items={DESK_ITEMS}
          selectedId={selectedId}
          activeId={active?.id ?? null}
          onSelect={select}
          onOpen={openItem}
          onHover={hover}
          onReady={handleReady}
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 bg-gradient-to-b from-[#100e0cb3] to-transparent px-5 pb-10 pt-5 sm:px-8">
        <span className="label-quiet">
          {PROFILE.name}
          <span className="text-ink-muted"> · the desk</span>
        </span>
        <Link
          href="#profile"
          className="pointer-events-auto label-quiet transition-colors duration-fast hover:text-ink"
        >
          Profile ↓
        </Link>
      </div>

      {!ready ? (
        <div className="pointer-events-none absolute bottom-6 left-5 z-20 sm:left-8">
          <div className="flex items-center gap-3 rounded-full border border-line bg-[#14110e]/95 py-2 pl-4 pr-3">
            <span className="label-quiet text-ink-2">Warming up the desk</span>
            <span className="relative block h-[3px] w-16 overflow-hidden rounded-full bg-white/10">
              <span className="block h-full w-6 animate-pulse rounded-full bg-accent" />
            </span>
          </div>
        </div>
      ) : null}

      <p aria-live="polite" className="sr-only">
        {active
          ? `${active.title}. ${active.mood.expressionLabel}.`
          : "No project selected."}
      </p>
    </section>
  );
}

function DeskSkeleton() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-ground">
      <div className="flex flex-col items-center gap-3">
        <span className="relative block h-[3px] w-24 overflow-hidden rounded-full bg-white/10">
          <span className="block h-full w-8 animate-pulse rounded-full bg-accent" />
        </span>
        <span className="label-quiet">Warming up the desk</span>
      </div>
    </div>
  );
}

/**
 * The still desk. No canvas, no WebGL: a readable list of what sits on the
 * laptop until the full 2D browser arrives.
 */
function DeskFallback({ items }: { items: MindItem[] }) {
  const featured = items.slice(0, 4);

  return (
    <section
      aria-label="George Karani's desk"
      className="relative flex min-h-[100svh] flex-col overflow-hidden bg-ground text-ink"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(70% 55% at 50% 38%, rgba(224,82,44,0.10) 0%, transparent 70%)",
        }}
      />
      <div
        aria-hidden
        className="stage-vignette pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[680px] flex-1 flex-col px-5 pb-10 pt-7 sm:px-8">
        <header className="flex items-center justify-between gap-3">
          <span className="label-quiet">{PROFILE.name}</span>
          <Link
            href="/mind"
            className="label-quiet transition-colors duration-fast hover:text-ink"
          >
            Mind atlas →
          </Link>
        </header>

        <div className="mt-auto pt-20">
          <p className="label text-accent">The desk</p>
          <p className="display-title mt-4 text-[clamp(2.4rem,9vw,3.6rem)] text-ink">
            Thought becomes proof.
          </p>
          <p className="mt-4 max-w-[36ch] text-[15px] leading-relaxed text-ink-2">
            Projects on the laptop, awards on the shelf. The live desk needs a
            larger screen and motion; here is what sits on it.
          </p>

          <ul className="mt-8 divide-y divide-line border-y border-line">
            {featured.map((item, index) => (
              <li key={item.id} className="flex items-center gap-3 py-3.5">
                <span className="label-quiet tabular-nums text-ink-muted">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1 truncate text-[14px] text-ink-2">
                  {item.title}
                </span>
                <span className="h-1.5 w-10 overflow-hidden rounded-full bg-white/10">
                  <span
                    className="block h-full rounded-full"
                    style={{
                      width: `${Math.round(item.strain * 100)}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </span>
              </li>
            ))}
          </ul>
        </div>

        <footer className="mt-10 flex items-center justify-between gap-4 border-t border-line pt-4">
          <a
            href="#profile"
            className="label-quiet transition-colors duration-fast hover:text-ink"
          >
            Scroll to the profile ↓
          </a>
          <span className="label-quiet text-ink-muted">2D view</span>
        </footer>
      </div>
    </section>
  );
}
