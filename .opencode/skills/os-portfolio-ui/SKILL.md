---
name: os-portfolio-ui
description: Anti-slop UI system distilled from opensesh/OS-Portfolio (the BOS design system). Warm neutrals, one accent used sparingly, borders that support not dominate, editorial typography, two-system motion tiers, work front-and-center. Use when building, reviewing, or restyling any DOM UI in george-mind (homepage chrome, laptop screen UI, overlays, drawers, pills, labels) — especially when output risks reading as generic AI-generated UI.
metadata:
  source: "opensesh/OS-Portfolio .claude/reference/design-system.md + docs/home-page-audit.md"
  adapted: "Tokens mapped to george-mind globals.css"
---

# OS-Portfolio UI System (anti-slop)

Distilled from Open Session's BOS design system. The goal: UI that looks
decided, not generated. Most "AI slop" tells are specific and fixable —
see `references/anti-slop-audit.md` for the checklist.

## When to use

- Building or restyling any DOM surface: homepage chrome, laptop screen UI,
  reading overlay, drawers, pills, buttons, labels, empty states.
- Reviewing a screenshot and asking "why does this look generated?"
- Choosing colors, radii, shadows, motion, or type sizes.

## Core principles

1. **Warm neutrals, never harsh black/white.** Charcoal `#191919`-family
   grounds, vanilla `#FFFAEE`-family ink. (Ours: `--background #100e0c`,
   `--foreground #f4eee3` — already correct, keep.)
2. **One accent, used sparingly.** Brand color for primary CTAs, active
   states, badges, focus — **never for borders**, never as decoration on
   every label. If everything is accented, nothing is. (Ours: `--accent
   #e0522c` ≈ Aperol `#FE5102`.)
3. **Borders support, do not dominate.** Containers: subtle secondary
   border (`border-line`). Hover: one step stronger (`border-line-strong`).
   Focus: visible ring, not harsh.
4. **Typography is the design.** One sans family, consistent. No separate
   monospace for chrome (mono inside a fictional laptop OS window is
   diegetic, not chrome). Editorial weight comes from size + tight
   tracking on display text, not from more labels. Eyebrows/labels are
   seasoning: small, quiet, and **not** in the accent color by default.
5. **Work front and center; cut redundant sections.** One strong proof
   moment beats stats + marquee + comparison table. No generic
   process/stats filler. (Full audit method: `references/anti-slop-audit.md`.)
6. **Restraint in chrome.** Solid surfaces over glass blur. Glass is for
   modal backdrops, not for every pill. Radii: `rounded-lg` (8px) /
   `rounded-xl` (12px) for containers; full-round only for true pills,
   segmented controls, and icon buttons. Nested radii: child ≤ parent.
7. **Shadows are warm and layered.** Charcoal-tinted, ≥2 layers
   (ambient + direct), never pure-black single blur. On dark scenes over
   3D, prefer no shadow + a hairline border.

## Tokens (george-mind mapping)

| Role | BOS token | Ours (`globals.css`) |
|---|---|---|
| Page bg | Charcoal `#191919` | `--background #100e0c` |
| Elevated surface | `--bg-secondary` | `--surface #1a1714` / `--surface-raised #241f1a` |
| Primary text | Vanilla `#FFFAEE` | `--foreground #f4eee3` |
| Secondary text | fg-secondary | `--ink-secondary #d3cabd` |
| Metadata | fg-tertiary/quaternary | `--ink-tertiary #9a9082` / `--ink-muted #6d6458` |
| Accent | Aperol `#FE5102` | `--accent #e0522c` (sparingly!) |
| Container border | border-secondary | `--line` (rgba warm 0.09) |
| Hover border | border-primary | `--line-strong` (0.18) |

Rules: never put opacity modifiers on CSS-variable colors
(`bg-[var(--surface)]/50` silently fails) — use mapped classes or literal
colors. Never accent-colored borders. Contrast: vanilla-on-charcoal is
AAA (18.5:1); keep body text there, metadata at tertiary is decoration-only.

## Motion: two systems, tiered durations

- **CSS tokens** for micro-interactions and overlays; **Framer Motion
  springs** (stiffness ~400, damping ~30) for gesture/layout/flight.
  Never mix overlay lifecycles across systems.
- Duration tiers: micro 100ms (hover/focus) · quick 150ms (toggles) ·
  standard 200ms (exits/swaps) · moderate 300ms (entrances/drawers) ·
  page 350ms. Ours maps to `--duration-fast/normal/slow` + `--ease-out-expo`.
- Prefer `transform`/`opacity`/`filter`. Never `transition: all`. Never
  animate width/height/margin/padding.
- Respect `prefers-reduced-motion` (zero the tiers; framer-motion does
  this natively).
- Loader indicators that must survive main-thread blocks (WebGL compile)
  should be compositor-driven (CSS transform animation), and must read as
  an "alive light", never as a progress bar.

## Component patterns

- **Buttons:** primary = solid accent (rare); secondary = solid surface +
  subtle border; tertiary = text-only with hover underline. Min hit
  target 44px on touch, 24px desktop.
- **Cards:** `bg-surface border border-line`, `rounded-xl`, hover lifts
  surface one step — no glow, no gradient border.
- **Labels/eyebrows:** 11px, weight 600, tracking ≤0.14em, tertiary ink.
  Accent-colored only when the label *is* the action/status.
- **Inputs:** ≥16px font (no iOS zoom), hint text below, errors adjacent,
  never pre-disable submit.
- **Icons:** one library (ours: lucide). No icons before section headers.
  No sparkles/wand decoration icons. Icon-only buttons get aria-labels.

## Anti-slop checklist (quick pass)

Before shipping any UI change, scan for:

- [ ] Glassmorphism (`backdrop-blur` + translucent bg) on anything that
      isn't a modal backdrop → replace with solid surface.
- [ ] Accent color on >2 elements per viewport → demote to tertiary ink.
- [ ] Uppercase tracked labels on every block → keep max ~2 per screen
      region; make the rest sentence-case microcopy or remove.
- [ ] `rounded-full` on containers/cards → `rounded-lg/xl`.
- [ ] Gradient text, gradient borders, glow shadows → delete.
- [ ] Monospace for non-diegetic chrome → sans.
- [ ] Identical card grids with identical shadows → vary by hierarchy:
      one hero, the rest quiet rows.
- [ ] Generic filler sections (stats/readme-process) → cut or merge.
- [ ] `transition-all` or animating layout props → targeted transform/opacity.
- [ ] Color as the only signal (state) → add text/icon.

Full method: `references/anti-slop-audit.md`. Token tables:
`references/design-system.md`.

## Applying in george-mind

- **Homepage header/footer:** solid surfaces, neutral labels; accent only
  on the active wire tab and the loader sweep. Triad labels
  (Feeling/Thinking/Working on) are tertiary ink — the *values* carry the
  color (aura/BPM), not the labels.
- **Laptop screen (canvas):** system sans throughout; mono only as
  unicode-free tabular numerals if needed. Row hierarchy by size/weight,
  accent only on selected row + strain bars (data color-coding is allowed
  — it's information, not chrome decoration).
- **Reading overlay / drawer:** solid `#0c0e11`-family surface, hairline
  border, `rounded-xl` buttons, backdrop blur only on the scrim.
- **Cavern HUD / FaceLab:** same label discipline; expression bars are
  data, keep their colors.

## Verification

1. `npx tsc --noEmit` + `npm run build` clean.
2. Screenshot the surface; run the anti-slop checklist against the image.
3. Check focus-visible is visible on interactive elements (global rule
   already in `globals.css` — don't override it away).
