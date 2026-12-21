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
