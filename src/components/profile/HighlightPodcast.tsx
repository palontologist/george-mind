import { ArrowUpRight, Radio, Youtube } from "lucide-react";

import { MIND_DATA } from "../../lib/items";
import { getHighlightEpisode, getLatestEpisode } from "../../lib/podcast";

/**
 * Highlight podcast: the episode George pinned, embedded straight from
 * YouTube. A quiet line below keeps the channel's newest upload one click
 * away. If the embed can't load the card degrades to a plain link.
 */
export default async function HighlightPodcast() {
  const [highlight, latest] = await Promise.all([
    getHighlightEpisode(),
    getLatestEpisode(),
  ]);
  const channelUrl = MIND_DATA.podcastUrl;

  return (
    <section
      className="rise-in rounded-xl border border-line bg-surface p-5"
      style={{ animationDelay: "60ms" }}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="label-quiet flex items-center gap-2">
          <Radio aria-hidden className="h-3.5 w-3.5" />
          Highlight podcast
        </h2>
        <a
          href={channelUrl}
          target="_blank"
          rel="noreferrer noopener"
          aria-label="Open the frontforumfocus channel on YouTube"
          className="text-ink-muted transition-colors duration-fast hover:text-ink"
        >
          <ArrowUpRight aria-hidden className="h-4 w-4" />
        </a>
      </div>

      <div className="mt-4 overflow-hidden rounded-lg border border-line bg-ground-deep">
        <iframe
          src={`https://www.youtube.com/embed/${highlight.videoId}`}
          title={highlight.title}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="aspect-video w-full"
        />
      </div>

      <a
        href={highlight.url}
        target="_blank"
        rel="noreferrer noopener"
        className="mt-3 block text-[13px] leading-snug text-ink-2 transition-colors duration-fast hover:text-ink"
      >
        {highlight.title}
      </a>

      {latest && latest.videoId !== highlight.videoId ? (
        <a
          href={latest.url}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-2 flex items-center gap-1.5 text-[12px] text-ink-3 transition-colors duration-fast hover:text-ink"
        >
          <Youtube aria-hidden className="h-3.5 w-3.5" />
          <span className="truncate">Latest upload: {latest.title}</span>
        </a>
      ) : null}
    </section>
  );
}
