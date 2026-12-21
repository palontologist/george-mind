/**
 * Latest episode, straight from the channel's public Atom feed.
 *
 * No API key, no client JS: the server reads the feed at most once an
 * hour and hands the card a video id. If the feed is unreachable the
 * card falls back to a plain link — the page never breaks on YouTube.
 */

const CHANNEL_ID = "UCRLh0JhKndUJppDIBegrRSg"; // @frontforumfocus
const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;

/** The episode George wants pinned to the front page. */
export const HIGHLIGHT_VIDEO_ID = "GVRhOS85R6s";
const HIGHLIGHT_FALLBACK_TITLE =
  "The New Rules of AI: Open Models and Low-Cost Hardware";

export interface Episode {
  videoId: string;
  title: string;
  url: string;
  published: string | null;
}

/**
 * The pinned highlight. Title comes from YouTube's public oEmbed endpoint
 * (no key); if it is unreachable we still render the player with a known
 * good title, so the card never goes blank.
 */
export async function getHighlightEpisode(): Promise<Episode> {
  const base: Episode = {
    videoId: HIGHLIGHT_VIDEO_ID,
    title: HIGHLIGHT_FALLBACK_TITLE,
    url: `https://youtu.be/${HIGHLIGHT_VIDEO_ID}`,
    published: null,
  };
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=https://youtu.be/${HIGHLIGHT_VIDEO_ID}&format=json`,
      { next: { revalidate: 86400 } }
    );
    if (!res.ok) return base;
    const data = (await res.json()) as { title?: string };
    return { ...base, title: data.title ?? base.title };
  } catch {
    return base;
  }
}

/** The feed escapes titles; put the readable characters back. */
function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export async function getLatestEpisode(): Promise<Episode | null> {
  try {
    const res = await fetch(FEED_URL, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const xml = await res.text();

    const entry = xml.match(/<entry>[\s\S]*?<\/entry>/)?.[0];
    if (!entry) return null;

    const videoId = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1];
    if (!videoId) return null;

    const title = entry.match(/<title>([^<]*)<\/title>/)?.[1];
    const url = entry.match(/<link rel="alternate" href="([^"]+)"/)?.[1];
    const published = entry.match(/<published>([^<]+)<\/published>/)?.[1];

    return {
      videoId,
      title: title ? decodeEntities(title) : "Latest episode",
      url: url ?? `https://www.youtube.com/watch?v=${videoId}`,
      published: published ?? null,
    };
  } catch {
    return null;
  }
}
