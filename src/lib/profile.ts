import { ALL_ITEMS, MIND_DATA, type MindItem } from "./items";

/**
 * The front page, in one place.
 *
 * The homepage is a quiet profile card: who George is, where to find him,
 * what he last published, and what to ask him about. Everything the card
 * says lives here so swapping a link or a topic never touches markup.
 */

export interface Essay {
  title: string;
  href: string;
}

export const PROFILE = {
  name: MIND_DATA.subject,
  bio: "Engineer, community builder & podcaster. On a mission to advance embodied AI and custom silicon.",
  roles: ["Engineer", "Community", "Podcaster"],
  location: "Nairobi, Kenya",
  timezone: "GMT+3",
  topics: [
    "RISC-V & custom silicon",
    "Embodied AI & robotics",
    "On-device / edge inference",
    "Building communities",
    "Travel & endurance sports",
  ],
  /**
   * TODO: point these at the real essays once they are published. Until
   * then they fall back to the site so no row is a dead link.
   */
  essays: [
    {
      title: "The reflex arc is the missing layer in embodied AI",
      href: MIND_DATA.contact.site,
    },
    {
      title: "Why I'm building a CPU and GPU that share one ISA",
      href: MIND_DATA.contact.site,
    },
    {
      title: "Notes on building builder communities in Nairobi",
      href: MIND_DATA.contact.site,
    },
  ] as Essay[],
};

/**
 * Social slots, in card order. Only links that exist in the data render —
 * an empty slot hides rather than printing a dead address at the visitor.
 * (X is absent until a handle lives in connectome.json.)
 */
export const SOCIALS = [
  { id: "github", label: "GitHub", href: MIND_DATA.contact.github },
  { id: "linkedin", label: "LinkedIn", href: MIND_DATA.contact.linkedin },
  { id: "youtube", label: "YouTube — frontforumfocus", href: MIND_DATA.contact.podcast },
  { id: "site", label: "frontforumfocus.com", href: MIND_DATA.contact.site },
].filter((s) => Boolean(s.href));

/**
 * On the wall: recognition, framed. The CMX Connect Awards '26 certificates
 * for the Nairobi chapter George leads. Each frame opens the full image.
 */
export const AWARDS = [
  {
    title: "Most Active Chapter",
    note: "12 events in 2026 — joint most in the CMX Connect network.",
    issuer: "CMX Connect Awards '26",
    img: "/certificates/cmx-most-active-nairobi.png",
  },
  {
    title: "Most Consistent Chapter",
    note: "Events every quarter of 2026, showing up all year round.",
    issuer: "CMX Connect Awards '26",
    img: "/certificates/cmx-most-consistent-nairobi.png",
  },
];

/** One framed certificate, placed on the shelf in desk space. */
export interface AwardFrame {
  /** Stable id — React key, hit-test tag and scene-graph name. */
  id: string;
  /** Certificate title, taken from AWARDS. */
  title: string;
  /** Issuer line, taken from AWARDS. */
  issuer: string;
  /** Full-res certificate, taken from AWARDS — also the frame's texture. */
  href: string;
  /** Centre of the framed print, in metres, in desk space. */
  position: [number, number, number];
  /** Framed print size [width, height] in metres; the PNGs are 16:9. */
  size: [number, number];
}

/** The awards wall: one board, two frames, hanging above the desk. */
export interface AwardsShelf {
  /** Centre of the wall mesh the shelf hangs on (DeskStage). */
  wall: [number, number, number];
  /** The shelf board: centre, and [width, height, depth] in metres. */
  board: {
    position: [number, number, number];
    size: [number, number, number];
  };
  /** Framed certificates, left to right — the same order as AWARDS. */
  frames: AwardFrame[];
}

/**
 * Frame layout only; title/issuer/href are pulled from AWARDS below so the
 * wall and the DOM can never disagree. Desk space: metres, origin at the
 * desk edge, -z into the wall. The frames stand on the board, flush to the
 * wall, so they read as hung prints rather than floating cards.
 */
const AWARD_FRAME_LAYOUT: Omit<AwardFrame, "title" | "issuer" | "href">[] = [
  { id: "most-active", position: [-0.7, 1.95, -2.35], size: [0.96, 0.54] },
  { id: "most-consistent", position: [0.7, 1.95, -2.35], size: [0.96, 0.54] },
];

/**
 * Where the framed certificates live in the 3D desk. The wall mesh sits at
 * [0, 3.2, -2.4]; the board is a slim ledge in front of it, and the two
 * 16:9 prints (2000×1125 PNGs) sit side by side above the laptop screen.
 */
export const AWARDS_SHELF: AwardsShelf = {
  wall: [0, 3.2, -2.4],
  board: {
    position: [0, 1.66, -2.3],
    size: [2.36, 0.045, 0.26],
  },
  frames: AWARD_FRAME_LAYOUT.map((layout, i): AwardFrame => ({
    ...layout,
    title: AWARDS[i].title,
    issuer: AWARDS[i].issuer,
    href: AWARDS[i].img,
  })),
};

/**
 * The flow, in three stories: a thought he can't shake, the thing he built,
 * and the proof it left in the physical world. Order is deliberate — the
 * one with moving proof leads.
 */
const pick = (title: string): MindItem =>
  ALL_ITEMS.find((i) => i.title.includes(title))!;

export const FEATURED: MindItem[] = [
  pick("Muscle Memory"),
  pick("Fused CPU-GPU"),
  pick("Fast & Curious"),
];
