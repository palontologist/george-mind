"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import VoiceCoach from "./VoiceCoach";
import { ARTICULATION, EVENTS, PREP_ROUTINE, STAGE_FLEXIBILITY, STAGE_PRESENCE, type EventScript, type ScriptBlock } from "../../lib/coach/content";

type TimerState = {
  running: boolean;
  secondsLeft: number;
  totalSeconds: number;
};

function parseMinutes(label: string) {
  const m = label.match(/(\d+)/);
  return (m ? Number(m[1]) : 5) * 60;
}

function fmt(seconds: number) {
  const s = Math.max(0, seconds);
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${mm}:${String(ss).padStart(2, "0")}`;
}

function ScriptCard({ block, active, onPractice }: { block: ScriptBlock; active: boolean; onPractice: () => void }) {
  return (
    <div className={`rounded-[18px] border p-4 transition ${active ? "border-[#d4522f66] bg-[#d4522f0d]" : "border-line bg-white/[0.02]"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="label-quiet">{block.label}</p>
          {block.note ? <p className="mt-1 text-xs text-ink-3">{block.note}</p> : null}
        </div>
        <button type="button" onClick={onPractice} className="label rounded-full border border-line px-3 py-2 text-ink-3 transition hover:border-line-strong hover:text-ink">
          Practice
        </button>
      </div>
      <pre className="mt-4 whitespace-pre-wrap font-sans text-sm leading-7 text-ink-2">{block.text}</pre>
    </div>
  );
}

export default function CoachPage() {
  const [activeEventId, setActiveEventId] = useState(EVENTS[0]?.id ?? "today");
  const [practiceText, setPracticeText] = useState<string>(EVENTS[0]?.opening[0]?.text ?? "");
  const [practiceLabel, setPracticeLabel] = useState<string>(EVENTS[0]?.opening[0]?.label ?? "Opening script");
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [timers, setTimers] = useState<Record<string, TimerState>>(() => {
    const initial: Record<string, TimerState> = {};
    for (const step of PREP_ROUTINE.steps) {
      const total = parseMinutes(step.minutes);
      initial[step.id] = { running: false, secondsLeft: total, totalSeconds: total };
    }
    return initial;
  });

  const activeEvent: EventScript = useMemo(
    () => EVENTS.find((e) => e.id === activeEventId) ?? EVENTS[0],
    [activeEventId]
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimers((prev) => {
        let changed = false;
        const next: Record<string, TimerState> = { ...prev };
        for (const key of Object.keys(next)) {
          const t = next[key];
          if (!t.running || t.secondsLeft <= 0) continue;
          next[key] = { ...t, secondsLeft: t.secondsLeft - 1, running: t.secondsLeft - 1 > 0 };
          changed = true;
        }
        return changed ? next : prev;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  function toggleTimer(id: string) {
    setTimers((prev) => ({ ...prev, [id]: { ...prev[id], running: !prev[id].running } }));
  }
  function resetTimer(id: string) {
    setTimers((prev) => ({ ...prev, [id]: { ...prev[id], running: false, secondsLeft: prev[id].totalSeconds } }));
  }

  const completed = PREP_ROUTINE.steps.filter((s) => checked[s.id]).length;

  return (
    <main className="min-h-screen bg-ground text-ink">
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        <header className="flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="label text-accent">Presentation Coach</p>
            <h1 className="mt-3 max-w-4xl text-[clamp(2rem,5vw,4.5rem)] font-medium leading-[0.95] tracking-[-0.04em] text-ink">
              Practice like you’re already on stage.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-ink-2 sm:text-base">
              A local coaching workspace for George’s Founder Connects and Latitude59 hosting. Warm up, rehearse scripts, track voice delivery, and sharpen stage presence.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/mind" className="label rounded-full border border-line px-4 py-2.5 text-ink-2 transition hover:border-line-strong hover:text-ink">Mind Atlas</Link>
            <a href="#voice-coach" className="label rounded-full bg-accent px-4 py-2.5 text-white transition hover:bg-accent-bright">Jump to live coach</a>
          </div>
        </header>

        <section className="mt-8 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="glass p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="label text-accent">Routine</p>
                <h2 className="mt-3 text-2xl font-medium tracking-[-0.03em]">{PREP_ROUTINE.title}</h2>
                <p className="mt-2 text-sm leading-6 text-ink-2">{PREP_ROUTINE.subtitle}</p>
              </div>
              <div className="rounded-full border border-line px-3 py-2 text-xs text-ink-3">
                {completed}/{PREP_ROUTINE.steps.length} complete
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {PREP_ROUTINE.steps.map((step) => {
                const timer = timers[step.id];
                return (
                  <div key={step.id} className="rounded-[18px] border border-line bg-white/[0.02] p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex gap-3">
                        <input
                          type="checkbox"
                          checked={!!checked[step.id]}
                          onChange={(e) => setChecked((prev) => ({ ...prev, [step.id]: e.target.checked }))}
                          className="mt-1 h-4 w-4 accent-[#d4522f]"
                          aria-label={`Mark ${step.title} complete`}
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-base font-medium text-ink">{step.title}</p>
                            <span className="rounded-full border border-line px-2 py-0.5 text-[11px] text-ink-3">{step.minutes}</span>
                          </div>
                          <p className="mt-1 text-sm text-ink-2">{step.summary}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 sm:shrink-0">
                        <span className="min-w-[52px] text-right font-mono text-sm text-ink-2">{fmt(timer?.secondsLeft ?? 0)}</span>
                        <button type="button" onClick={() => toggleTimer(step.id)} className="label rounded-full border border-line px-3 py-2 text-ink-3 hover:border-line-strong hover:text-ink">{timer?.running ? "Pause" : "Start"}</button>
                        <button type="button" onClick={() => resetTimer(step.id)} className="label rounded-full border border-line px-3 py-2 text-ink-3 hover:border-line-strong hover:text-ink">Reset</button>
                      </div>
                    </div>
                    <ul className="mt-3 space-y-1.5 pl-7 text-sm leading-6 text-ink-2">
                      {step.actions.map((action) => <li key={action} className="list-disc">{action}</li>)}
                    </ul>
                    {step.cue ? <p className="mt-3 pl-7 text-sm text-accent-bright">Cue: {step.cue}</p> : null}
                  </div>
                );
              })}
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-[18px] border border-line bg-white/[0.02] p-4">
                <p className="label-quiet">Before mic</p>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-ink-2">
                  {PREP_ROUTINE.micCheck.map((item) => <li key={item} className="list-disc pl-1 ml-4">{item}</li>)}
                </ul>
              </div>
              <div className="rounded-[18px] border border-line bg-white/[0.02] p-4">
                <p className="label-quiet">On-mic rules</p>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-ink-2">
                  {PREP_ROUTINE.onMicRules.map((item) => <li key={item} className="list-disc pl-1 ml-4">{item}</li>)}
                </ul>
              </div>
            </div>
          </div>

          <div className="glass p-5 sm:p-6">
            <p className="label text-accent">Practice mode</p>
            <h2 className="mt-3 text-2xl font-medium tracking-[-0.03em]">Teleprompter</h2>
            <p className="mt-2 text-sm leading-6 text-ink-2">Pick any script block and read it aloud while the voice coach listens. Mark “/” or “pause” as real pauses.</p>
            <div className="mt-4 rounded-[18px] border border-[#d4522f44] bg-[#d4522f0d] p-4">
              <p className="label-quiet text-accent-bright">{practiceLabel}</p>
              <pre className="mt-3 whitespace-pre-wrap font-sans text-base leading-8 text-ink sm:text-lg">{practiceText}</pre>
            </div>
            <div className="mt-4 rounded-[18px] border border-line bg-white/[0.02] p-4">
              <p className="label-quiet">Confidence hacks</p>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-ink-2">
                <li className="list-disc ml-4">Record once, fix one thing. Don’t chase perfection; fix speed or volume.</li>
                <li className="list-disc ml-4">Plant your feet. Still feet = stable voice.</li>
                <li className="list-disc ml-4">Smile before speaking. It changes your tone instantly.</li>
                <li className="list-disc ml-4">If you stumble: pause, breathe, continue. Nobody remembers a stumble; they remember recovery.</li>
              </ul>
            </div>
          </div>
        </section>

        <section id="voice-coach" className="mt-6 scroll-mt-6">
          <VoiceCoach practiceText={practiceText} practiceLabel={practiceLabel} />
        </section>

        <section className="mt-6 glass p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="label text-accent">Scripts</p>
              <h2 className="mt-3 text-2xl font-medium tracking-[-0.03em]">Event run-of-show</h2>
              <p className="mt-2 text-sm leading-6 text-ink-2">Rehearse the exact words, then make them sound natural. The goal is clarity, warmth, and control.</p>
            </div>
            <div className="flex gap-2">
              {EVENTS.map((event) => (
                <button
                  key={event.id}
                  type="button"
                  onClick={() => {
                    setActiveEventId(event.id);
                    setPracticeText(event.opening[0]?.text ?? "");
                    setPracticeLabel(event.opening[0]?.label ?? "Opening script");
                  }}
                  className={`label rounded-full px-4 py-2.5 transition ${activeEventId === event.id ? "bg-accent text-white" : "border border-line text-ink-3 hover:border-line-strong hover:text-ink"}`}
                >
                  {event.id === "today" ? "Today" : "Tomorrow"}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 rounded-[18px] border border-line bg-white/[0.02] p-4">
            <p className="text-lg font-medium text-ink">{activeEvent.title}</p>
            <p className="mt-1 text-sm text-ink-3">{activeEvent.subtitle}</p>
            <p className="mt-3 text-sm leading-6 text-ink-2">{activeEvent.format}</p>
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-3">
            <div className="space-y-3">
              <p className="label-quiet">Opening</p>
              {activeEvent.opening.map((block) => (
                <ScriptCard key={block.id} block={block} active={practiceText === block.text} onPractice={() => { setPracticeText(block.text); setPracticeLabel(block.label); }} />
              ))}
            </div>
            <div className="space-y-3">
              <p className="label-quiet">Between pitches</p>
              {activeEvent.between.map((block) => (
                <ScriptCard key={block.id} block={block} active={practiceText === block.text} onPractice={() => { setPracticeText(block.text); setPracticeLabel(block.label); }} />
              ))}
            </div>
            <div className="space-y-3">
              <p className="label-quiet">Close</p>
              {activeEvent.close.map((block) => (
                <ScriptCard key={block.id} block={block} active={practiceText === block.text} onPractice={() => { setPracticeText(block.text); setPracticeLabel(block.label); }} />
              ))}
            </div>
          </div>
        </section>

        <section className="mt-6 glass p-5 sm:p-6">
          <p className="label text-accent">Stage presence</p>
          <h2 className="mt-3 text-2xl font-medium tracking-[-0.03em]">The small things that make you stand out</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-2">
            Hosting is presence, not performance. People remember how you made the room feel: calm, clear, generous, and in control.
          </p>
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {STAGE_PRESENCE.map((group) => (
              <div key={group.title} className="rounded-[18px] border border-line bg-white/[0.02] p-4">
                <p className="label-quiet text-accent-bright">{group.title}</p>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-ink-2">
                  {group.points.map((point) => <li key={point} className="list-disc ml-4">{point}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-6 glass p-5 sm:p-6">
          <p className="label text-accent">Stage flexibility & delivery</p>
          <h2 className="mt-3 text-2xl font-medium tracking-[-0.03em]">Be loose, be ready, land the line</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-2">
            Flexibility is rehearsed calm. Practice the structure so you can improvise when the room, timer, or tech surprises you.
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {STAGE_FLEXIBILITY.exercises.map((ex) => (
              <div key={ex.title} className="rounded-[18px] border border-line bg-white/[0.02] p-4">
                <p className="label-quiet text-accent-bright">{ex.title}</p>
                <ul className="mt-3 space-y-2 text-sm leading-6 text-ink-2">
                  {ex.points.map((point) => <li key={point} className="list-disc ml-4">{point}</li>)}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="rounded-[18px] border border-line bg-black/20 p-4">
              <p className="label-quiet">How to deliver jokes</p>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-ink-2">
                {STAGE_FLEXIBILITY.jokeRules.map((rule) => <li key={rule} className="list-disc ml-4">{rule}</li>)}
              </ul>
            </div>
            <div className="space-y-4">
              {STAGE_FLEXIBILITY.lines.map((group) => (
                <div key={group.event} className="rounded-[18px] border border-line bg-black/20 p-4">
                  <p className="label-quiet text-accent-bright">{group.event}</p>
                  <div className="mt-3 space-y-3">
                    {group.items.map((item) => (
                      <div key={item.label} className="rounded-[14px] border border-line bg-white/[0.02] p-3">
                        <p className="text-xs uppercase tracking-[0.14em] text-ink-muted">{item.label}</p>
                        <p className="mt-2 text-sm leading-6 text-ink">“{item.line}”</p>
                        <p className="mt-1 text-xs leading-5 text-ink-3">Delivery: {item.delivery}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-6 glass p-5 sm:p-6">
          <p className="label text-accent">Articulation</p>
          <h2 className="mt-3 text-2xl font-medium tracking-[-0.03em]">Clear thinking, made audible</h2>
          <blockquote className="mt-4 rounded-[18px] border border-[#d4522f44] bg-[#d4522f0d] p-4">
            <p className="text-lg leading-8 text-ink">“{ARTICULATION.quote}”</p>
            <footer className="mt-2 text-sm text-ink-3">— {ARTICULATION.quoteBy}</footer>
          </blockquote>
          <p className="mt-4 max-w-3xl text-sm leading-6 text-ink-2">{ARTICULATION.intro}</p>

          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {ARTICULATION.principles.map((p) => (
              <div key={p.title} className="rounded-[18px] border border-line bg-white/[0.02] p-4">
                <p className="label-quiet text-accent-bright">{p.title}</p>
                <p className="mt-3 text-sm leading-6 text-ink-2">{p.detail}</p>
                <p className="mt-3 text-xs leading-5 text-ink-muted">{p.source}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr]">
            <div className="rounded-[18px] border border-line bg-black/20 p-4">
              <p className="label-quiet">30-day practice</p>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-ink-2">
                {ARTICULATION.thirtyDay.map((item) => <li key={item} className="list-disc ml-4">{item}</li>)}
              </ul>
            </div>
            <div className="rounded-[18px] border border-line bg-black/20 p-4">
              <p className="label-quiet">Sources</p>
              <ul className="mt-3 space-y-2 text-xs leading-5 text-ink-3">
                {ARTICULATION.sources.map((s) => <li key={s} className="list-disc ml-4">{s}</li>)}
              </ul>
              <div className="mt-4 border-t border-line pt-4 text-sm leading-6 text-ink-3">
                <span className="text-ink-2">Research note:</span> Built with Telem web research for stage presence/hosting practices and Deepgram live-transcription patterns. The live coach uses browser audio metrics locally; Deepgram transcription is optional and only activates when you configure <code className="text-ink-2">DEEPGRAM_API_KEY</code>.
              </div>
              <div className="mt-4 rounded-[14px] border border-line bg-white/[0.02] p-3 text-sm leading-6 text-ink-3">
                <p className="text-ink-2">Run locally</p>
                <pre className="mt-2 whitespace-pre-wrap font-mono text-xs leading-6 text-ink-3">npm install
# optional, for Deepgram live transcription
echo "DEEPGRAM_API_KEY=your_key_here" &gt; .env.local
npm run dev
# open http://localhost:3000/coach</pre>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}