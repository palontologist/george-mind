"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";

import Contact from "../../components/Contact";
import ItemDetail from "../../components/ItemDetail";
import NowPlaying from "../../components/NowPlaying";
import { getMindAudio } from "../../lib/audio";
import { KINDS, MIND_DATA, findKind, type KindId, type MindItem } from "../../lib/items";
import { AURAS, type ExpressionKey } from "../../lib/expressions";

const DeskStage = dynamic(() => import("../../components/DeskStage"), {
  ssr: false,
  loading: () => <div className="h-full w-full" />,
});

/**
 * The mind.
 *
 * The face is the whole stage. The entries on the current wire hang around
 * it as thought clouds: hover previews a mood, click commits it, a second
 * click opens the entry. The wire itself lives in the top bar, so there is
 * no index column to read before you can feel anything.
 */
export default function MindPage() {
  const [kindId, setKindId] = useState<KindId>("projects");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [stageReady, setStageReady] = useState(false);

  const kind = findKind(kindId);
  const audio = useMemo(
    () => (typeof window === "undefined" ? null : getMindAudio()),
    []
  );

  const selected = useMemo(
    () => kind.items.find((i) => i.id === selectedId) ?? null,
    [kind, selectedId]
  );

  // Hover previews a cloud; selection commits it. Before anything is chosen
  // the first entry stands in so the face is never blank.
  const hovered = useMemo(
    () => (hoverId ? kind.items.find((i) => i.id === hoverId) ?? null : null),
    [hoverId, kind]
  );

  const active: MindItem | null = hovered ?? selected ?? kind.items[0] ?? null;

  const emotion: ExpressionKey = active?.mood.expression ?? "neutral";

  const activeIndex = active ? kind.items.findIndex((i) => i.id === active.id) : -1;

  // The ambience follows the mood: same drone, retuned, with the heartbeat on
  // that entry's BPM. Starting it is always a click, never autoplay.
  useEffect(() => {
    if (!audio) return;
    if (!soundOn) {
      audio.setMuted(true);
      return;
    }
    audio.setMuted(false);
    void audio.start().then(() => audio.setAura(AURAS[emotion]));
  }, [audio, emotion, soundOn]);

  // Leaving the page should not leave a drone humming behind it.
  useEffect(() => () => audio?.dispose(), [audio]);

  const toggleSound = useCallback(() => setSoundOn((v) => !v), []);

  // Switching wires drops the selection, so the face never shows a project
  // while you are looking at events.
  useEffect(() => {
    setSelectedId(null);
    setHoverId(null);
    setOpen(false);
  }, [kindId]);

  // Two presses, two jobs: the first lights the cloud, the second opens the
  // entry. Hover still previews without committing.
  const select = useCallback(
    (item: MindItem) => {
      if (soundOn) audio?.focus();
      if (selectedId === item.id) {
        setOpen(true);
        return;
      }
      setSelectedId(item.id);
      setOpen(false);
    },
    [audio, selectedId, soundOn]
  );

  const openItem = useCallback((item: MindItem) => {
    setSelectedId(item.id);
    setOpen(true);
  }, []);

  /** Stepping with "Next" stays inside the drawer. */
  const step = useCallback((item: MindItem) => {
    setSelectedId(item.id);
    setOpen(true);
  }, []);

  const next = useMemo(() => {
    if (!selected) return null;
    const i = kind.items.findIndex((x) => x.id === selected.id);
    return kind.items[(i + 1) % kind.items.length] ?? null;
  }, [kind, selected]);

  /** Arrow keys walk the field, so the clouds are not mouse-only. */
  const move = useCallback(
    (dir: number) => {
      const i = active ? kind.items.findIndex((x) => x.id === active.id) : -1;
      const target = kind.items[(i + dir + kind.items.length) % kind.items.length];
      if (!target) return;
      setSelectedId(target.id);
      setHoverId(null);
      setOpen(false);
    },
    [active, kind.items]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (open) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        move(1);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        move(-1);
      } else if (e.key === "Enter" && selected) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move, open, selected]);

  const entryLabel =
    kindId === "projects" ? "project" : kindId === "events" ? "event" : "episode";

  return (
    <main className="relative h-[100svh] w-full overflow-hidden bg-ground text-ink">
      <section className="relative flex h-full w-full flex-col overflow-hidden">
        {/* Emotional atmosphere */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-0 transition-colors duration-700 ease-brand"
          style={{
            color: AURAS[emotion]?.rimColor ?? "var(--accent)",
            background:
              "radial-gradient(60% 55% at 50% 46%, color-mix(in srgb, currentColor 22%, transparent) 0%, transparent 72%), radial-gradient(65% 42% at 50% 96%, rgba(224,82,44,0.10) 0%, transparent 70%)",
          }}
        />
        {/* Cinematic vignette */}
        <div aria-hidden className="stage-vignette pointer-events-none absolute inset-0 z-[1]" />
        {/* Top fade for header legibility */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-32 bg-gradient-to-b from-[#100e0cb3] to-transparent"
        />

        {/* ---------------- Wire ---------------- */}
        <header className="pointer-events-none relative z-30 flex items-start justify-between gap-3 px-4 pt-4 sm:px-8 sm:pt-6 lg:px-10">
          <div className="relative min-w-0">
            <nav className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-line bg-[#1a1714] p-1">
              {KINDS.map((k) => {
                const on = k.id === kindId;
                return (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => setKindId(k.id)}
                    aria-pressed={on}
                    className="label relative rounded-full px-3 py-2.5 transition-all duration-300 ease-out-expo sm:px-4"
                    style={{
                      color: on ? "#fff" : "var(--ink-tertiary)",
                      backgroundColor: on ? "var(--accent)" : "transparent",
                    }}
                  >
                    {k.label}
                    <span className="ml-1.5 hidden text-[10px] tabular-nums opacity-60 sm:inline">
                      {k.items.length}
                    </span>
                  </button>
                );
              })}
            </nav>
            <div className="absolute left-2 top-full mt-3 flex items-center gap-3">
              {/* Phone: the field is a carousel, so it needs a way to slide. */}
              <div className="pointer-events-auto flex items-center gap-2 sm:hidden">
                <button
                  type="button"
                  onClick={() => move(-1)}
                  aria-label="Previous cloud"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-[#1a1714] text-ink-2 transition-colors hover:text-ink"
                >
                  ‹
                </button>
                <span className="label-quiet tabular-nums text-ink-muted">
                  {activeIndex >= 0 ? activeIndex + 1 : 1}/{kind.items.length}
                </span>
                <button
                  type="button"
                  onClick={() => move(1)}
                  aria-label="Next cloud"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-[#1a1714] text-ink-2 transition-colors hover:text-ink"
                >
                  ›
                </button>
                <button
                  type="button"
                  onClick={() => active && openItem(active)}
                  disabled={!active}
                  className="label ml-1 rounded-full border border-line bg-[#1a1714] px-3 py-2 text-ink-2 transition-colors hover:text-ink disabled:text-ink-muted"
                >
                  Open
                </button>
              </div>
              {!selectedId ? (
                <p className="label-quiet pointer-events-none whitespace-nowrap text-ink-muted">
                  Click anything on the desk to meet a {entryLabel}
                </p>
              ) : null}
            </div>
          </div>

          <div className="pointer-events-auto flex shrink-0 items-center gap-2">
            <a
              href="/certificates/cmx-connect-awards-2026-nairobi.pdf"
              target="_blank"
              rel="noreferrer noopener"
              className="label hidden items-center gap-2 rounded-lg border border-line bg-[#1a1714] px-4 py-2.5 text-ink-2 transition-colors duration-200 hover:border-line-strong hover:text-ink sm:inline-flex"
            >
              <span>CMX Awards ’26</span>
              <span aria-hidden className="text-accent">↗</span>
            </a>
          </div>
        </header>

        {/* ---------------- Portrait ---------------- */}
        <div className="relative z-[2] min-h-0 w-full flex-1">
          <DeskStage
            emotion={emotion}
            emphasis={open ? 0 : 1}
            items={kind.items}
            selectedId={selectedId}
            activeId={active?.id ?? null}
            focused={open && selected !== null}
            onSelect={select}
            onOpen={openItem}
            onHover={setHoverId}
            onReady={() => setStageReady(true)}
          />
        </div>

        {/* Loader status, neat like the references: a small alive-pill while
            the rig compiles its first frame, then it rests. It sweeps rather
            than tracking progress — a heartbeat, not a second progress bar. */}
        {!stageReady ? (
          <div className="pointer-events-none absolute bottom-44 left-5 z-30 sm:left-8">
            <div className="flex items-center gap-3 rounded-full border border-line bg-[#14110e]/95 py-2.5 pl-4 pr-3">
              <span className="label-quiet text-ink-2">Warming up the rig</span>
              <span className="relative block h-[3px] w-24 overflow-hidden rounded-full bg-white/10">
                <motion.span
                  className="absolute top-0 h-full w-6 rounded-full bg-accent"
                  animate={{ x: [-24, 96] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                />
              </span>
            </div>
          </div>
        ) : null}

        {/* Bottom fade into footer */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-32 bg-gradient-to-t from-ground via-[#100e0c99] to-transparent"
        />

        <footer className="pointer-events-none relative z-30 px-5 pb-4 pt-1 sm:px-8 lg:px-10 lg:pb-6">
          {/* The triad is the thesis: what it feels like, what it thinks,
              what it is. Same three layers on every route. */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] sm:items-end sm:gap-6">
            <div className="order-2 hidden min-w-0 sm:order-1 sm:block">
              <p className="label-quiet">Feeling</p>
              <p className="mt-1.5 text-sm leading-snug text-ink-2">
                {active ? active.mood.expressionLabel : "—"}
              </p>
              {active ? (
                <p className="label-quiet mt-1 text-ink-muted">{active.mood.aura}</p>
              ) : null}
            </div>

            <div className="order-1 col-span-2 min-w-0 sm:order-2 sm:col-span-1">
              <p className="label-quiet">Thinking</p>
              <p className="mt-1.5 line-clamp-2 max-w-[34rem] font-serif text-[17px] italic leading-snug text-[#f4eee3e6]">
                {active
                  ? `“${active.mood.thought}”`
                  : "Pick something on the desk. I'll tell you how it went."}
              </p>
            </div>

            <div className="order-3 hidden min-w-0 sm:block">
              <p className="label-quiet">Working on</p>
              <button
                type="button"
                disabled={!active}
                onClick={() => active && openItem(active)}
                className="pointer-events-auto mt-1.5 flex max-w-full items-center gap-2 text-left text-sm text-ink-2 transition-colors duration-300 hover:text-ink disabled:pointer-events-none disabled:text-ink-muted"
              >
                <span className="truncate">{active?.title ?? "—"}</span>
                {active ? <span aria-hidden className="shrink-0 text-accent">→</span> : null}
              </button>
              {active?.metrics ? (
                <p className="label-quiet mt-1 truncate text-ink-muted">{active.metrics}</p>
              ) : null}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-3 sm:mt-4">
            <span className="label-quiet hidden text-ink-muted sm:inline">
              {kind.caption}
              <span className="mx-2 opacity-40">·</span>
              <span>← → wander · ↵ open</span>
            </span>
            <NowPlaying
              expression={emotion}
              aura={active?.mood.aura ?? "Quiet field"}
              title={active?.title ?? "Nothing selected"}
              bpm={active?.bpm ?? 60}
              enabled={soundOn}
              onToggle={toggleSound}
            />
            <div className="hidden sm:block">
              <Contact variant="inline" />
            </div>
          </div>
        </footer>
      </section>

      <p aria-live="polite" className="sr-only">
        {active ? `${active.title}. ${active.mood.expressionLabel}.` : "No entry selected."}
      </p>

      {/* ---------------- Entry ---------------- */}
      {open && selected ? (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ x: 48, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-[34rem] flex-col border-l border-line bg-[#151210] shadow-[-30px_0_80px_rgba(0,0,0,0.5)]"
          >
            <ItemDetail
              item={selected}
              podcastUrl={MIND_DATA.podcastUrl}
              onClose={() => setOpen(false)}
              next={next}
              onNext={step}
            />
            <Contact />
          </motion.div>
        </div>
      ) : null}
    </main>
  );
}
