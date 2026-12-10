"use client";

import { Volume2, VolumeX } from "lucide-react";

import { AURAS, type ExpressionKey } from "../lib/expressions";

/**
 * What you are listening to.
 *
 * The ambience is procedural, so there is no track artwork to show. What
 * there is: the mood that is currently sounding, its BPM, the entry it came
 * from, and a live equaliser. The toggle is also the only way to start audio,
 * which keeps the browser's autoplay rules honest.
 */
export default function NowPlaying({
  expression,
  aura,
  title,
  bpm,
  enabled,
  onToggle,
}: {
  expression: ExpressionKey;
  /** e.g. "Ember • 132 BPM" */
  aura: string;
  title: string;
  bpm: number;
  enabled: boolean;
  onToggle: () => void;
}) {
  const color = AURAS[expression]?.rimColor ?? "var(--accent)";
  const beat = 60000 / Math.max(bpm, 40);

  return (
    <div className="pointer-events-auto flex min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line bg-white/[0.025] py-1.5 pl-1.5 pr-3 backdrop-blur-md sm:flex-none sm:gap-3 sm:pr-4">
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={enabled}
        aria-label={enabled ? "Mute ambience" : "Play ambience"}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line text-ink-2 transition-all duration-300 ease-out-expo hover:border-line-strong hover:text-ink"
        style={enabled ? { color, borderColor: `${color}66` } : undefined}
      >
        {enabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
      </button>

      {/* Equaliser, beating on the mood's BPM. */}
      <span aria-hidden className="flex h-4 shrink-0 items-end gap-[2px]">
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className="w-[2px] rounded-full"
            style={{
              height: `${[58, 92, 70, 100, 48][i]}%`,
              backgroundColor: enabled ? color : "var(--ink-muted)",
              opacity: enabled ? 0.9 - i * 0.08 : 0.5,
              transformOrigin: "bottom",
              animation: enabled
                ? `eq ${Math.round(beat * (0.7 + i * 0.09))}ms ease-in-out ${i * 90}ms infinite alternate`
                : "none",
              transform: enabled ? undefined : "scaleY(0.3)",
            }}
          />
        ))}
      </span>

      <span className="min-w-0 leading-none">
        <span className="flex items-baseline gap-2">
          <span className="truncate text-[11px] font-medium tracking-[0.01em] text-ink-2">
            {enabled ? aura : "Sound off"}
          </span>
        </span>
        <span className="mt-1 hidden truncate text-[9px] uppercase tracking-[0.18em] text-ink-muted sm:block">
          {enabled ? title : "Tap the speaker to breathe with me"}
        </span>
      </span>
    </div>
  );
}
