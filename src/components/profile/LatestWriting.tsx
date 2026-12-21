import { ArrowUpRight, ChevronRight, FileText, PenLine } from "lucide-react";

import { MIND_DATA } from "../../lib/items";
import { PROFILE } from "../../lib/profile";

/**
 * Latest writing: three quiet rows, one hairline between them. The work
 * is the content — no excerpts, no dates, no decoration.
 */
export default function LatestWriting() {
  return (
    <section
      className="rise-in rounded-xl border border-line bg-surface p-5"
      style={{ animationDelay: "120ms" }}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="label-quiet flex items-center gap-2">
          <PenLine aria-hidden className="h-3.5 w-3.5" />
          Latest writing
        </h2>
        <a
          href={MIND_DATA.contact.site}
          target="_blank"
          rel="noreferrer noopener"
          aria-label="Open frontforumfocus.com"
          className="text-ink-muted transition-colors duration-fast hover:text-ink"
        >
          <ArrowUpRight aria-hidden className="h-4 w-4" />
        </a>
      </div>

      <ul className="mt-2 divide-y divide-line">
        {PROFILE.essays.map((essay) => (
          <li key={essay.title}>
            <a
              href={essay.href}
              target="_blank"
              rel="noreferrer noopener"
              className="group -mx-2 flex items-center gap-3 rounded-lg px-2 py-3.5 transition-colors duration-fast hover:bg-white/[0.03]"
            >
              <FileText
                aria-hidden
                className="h-4 w-4 shrink-0 text-ink-muted"
              />
              <span className="min-w-0 flex-1 text-sm leading-snug text-ink-2 transition-colors duration-fast group-hover:text-ink">
                {essay.title}
              </span>
              <ChevronRight
                aria-hidden
                className="h-4 w-4 shrink-0 text-ink-muted transition-transform duration-fast ease-out-expo group-hover:translate-x-0.5"
              />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
