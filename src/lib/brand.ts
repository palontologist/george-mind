/**
 * Brand identity — one source of truth for type roles and motion.
 *
 * Type families resolve through the CSS variables wired in globals.css and
 * loaded by next/font in src/app/layout.tsx. Components should read the role
 * (or its class) from here rather than hardcoding family names.
 *
 * Motion follows the Linear model: fast feedback, physically grounded
 * springs, nothing longer than a third of a second.
 */

export type FontRole =
  | "sans"
  | "serif"
  | "display"
  | "mono"
  | "hand"
  | "dotMatrix";

interface FontRoleSpec {
  /** Loaded font stack, via the variable declared in globals.css. */
  readonly family: `var(--font-${string})`;
  /** Class that applies the role (Tailwind utility or globals.css component). */
  readonly className: string;
  /** When this voice is appropriate. */
  readonly use: string;
}

export const FONT_ROLES = {
  sans: {
    family: "var(--font-sans)",
    className: "font-sans",
    use: "Body copy, UI chrome and controls.",
  },
  serif: {
    family: "var(--font-serif)",
    className: "font-serif",
    use: "Italic thought quotes and quiet editorial lines.",
  },
  display: {
    family: "var(--font-serif)",
    className: "display-serif",
    use: "Hero name and section display lines.",
  },
  mono: {
    family: "var(--font-mono)",
    className: "font-mono",
    use: "Diegetic readouts, metrics and tabular numerals.",
  },
  hand: {
    family: "var(--font-hand)",
    className: "font-hand",
    use: "Sparing handwritten accent; never body copy.",
  },
  dotMatrix: {
    family: "var(--font-mono)",
    className: "dot-matrix",
    use: "Diegetic section markers and hardware labels.",
  },
} as const satisfies Record<FontRole, FontRoleSpec>;

/** Resolve a role to the class that applies it. */
export const fontClass = (role: FontRole): string => FONT_ROLES[role].className;

export type MotionSpeed = "hover" | "micro" | "transition";

export const MOTION = {
  /** Pointer feedback — fast enough to feel immediate. */
  hoverMs: 120,
  /** Small state changes: toggles, chips, icon swaps. */
  microMs: 200,
  /** Layout and view transitions; the ceiling for chrome motion. */
  transitionMs: 320,
  /** Matches the framer-motion springs already used in the 3D stage. */
  spring: {
    stiffness: 400,
    damping: 30,
  },
  /** Mirrors --ease-brand in globals.css. */
  easeBrand: "cubic-bezier(0.2, 0.7, 0.2, 1)",
} as const;

/** Durations in milliseconds, for CSS transitions and Web Animations. */
export const MOTION_MS: Record<MotionSpeed, number> = {
  hover: MOTION.hoverMs,
  micro: MOTION.microMs,
  transition: MOTION.transitionMs,
};

/** Durations in seconds, for framer-motion's `duration`. */
export const MOTION_SECONDS: Record<MotionSpeed, number> = {
  hover: MOTION.hoverMs / 1000,
  micro: MOTION.microMs / 1000,
  transition: MOTION.transitionMs / 1000,
};

/** Ready-to-spread framer-motion spring transition. */
export const SPRING_TRANSITION = {
  type: "spring",
  stiffness: MOTION.spring.stiffness,
  damping: MOTION.spring.damping,
} as const;
