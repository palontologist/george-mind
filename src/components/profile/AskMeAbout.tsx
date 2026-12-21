import { PROFILE } from "../../lib/profile";

/**
 * Ask me about: the conversation starters. Static chips, not buttons —
 * they name topics, they don't pretend to filter anything.
 */
export default function AskMeAbout() {
  return (
    <section className="rise-in mt-8" style={{ animationDelay: "180ms" }}>
      <h2 className="label-quiet">Ask me about</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {PROFILE.topics.map((topic) => (
          <li
            key={topic}
            className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] text-ink-2"
          >
            {topic}
          </li>
        ))}
      </ul>
    </section>
  );
}
