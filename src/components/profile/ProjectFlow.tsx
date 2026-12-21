import { ArrowUpRight } from "lucide-react";

import { FEATURED } from "../../lib/profile";
import MindFlowLazy from "./MindFlowLazy";
import ProofVideo from "./ProofVideo";

/**
 * The projects, told as a flow rather than a grid: every story runs
 * thought → build → proof, left to right, under the living canvas that
 * shows the same journey. The work is the content; the chrome stays quiet.
 */

export default function ProjectFlow() {
  return (
    <section className="rise-in mt-14" style={{ animationDelay: "90ms" }}>
      <h2 className="label-quiet">The flow</h2>
      <p className="display-title mt-2 text-2xl text-ink sm:text-[28px]">
        From mind to real life.
      </p>
      <p className="mt-2 max-w-[54ch] text-sm leading-relaxed text-ink-2">
        Every project starts as a thought I can&apos;t shake, becomes something
        I build, and ends as proof in the physical world.
      </p>

      <div className="mt-5">
        <MindFlowLazy />
      </div>

      <div className="mt-8 space-y-8">
        {FEATURED.map((item) => (
          <article
            key={item.id}
            className="grid gap-5 border-t border-line pt-6 md:grid-cols-3 md:gap-8"
          >
            {/* Mind — the thought he can't shake. */}
            <div className="min-w-0">
              <p className="font-serif text-[15px] italic leading-snug text-[#f4eee3e6]">
                &ldquo;{item.mood.thought}&rdquo;
              </p>
              <p className="label-quiet mt-2 text-ink-muted">{item.lobeName}</p>
            </div>

            {/* Build — the thing he made. */}
            <div className="min-w-0">
              <p className="text-base font-medium leading-snug text-ink">
                {item.title}
              </p>
              <p className="mt-1 text-[13px] leading-snug text-ink-3">
                {item.subtitle}
              </p>
              {item.repo ? (
                <a
                  href={item.repo}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-2 inline-flex items-center gap-1 text-[13px] text-ink-2 transition-colors duration-fast hover:text-ink"
                >
                  View the work
                  <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
                </a>
              ) : null}
            </div>

            {/* Real life — the proof it left behind. */}
            <div className="min-w-0">
              {item.media?.type === "video" ? (
                <ProofVideo src={item.media.src} label={item.media.label} />
              ) : null}
              {item.metrics ? (
                <p className="mt-2 text-[13px] leading-snug text-ink-2">
                  {item.metrics}
                </p>
              ) : null}
              {item.media?.label ? (
                <p className="label-quiet mt-1.5 text-ink-muted">
                  {item.media.label}
                </p>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
