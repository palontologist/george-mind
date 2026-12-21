# BOS Design System — condensed reference

Source: opensesh/OS-Portfolio `.claude/reference/design-system.md` (BOS-3.0).
Distilled for george-mind; token names on the right are ours (`globals.css`).

## Colors

| Token | BOS hex | Role | Ours |
|---|---|---|---|
| Aperol | `#FE5102` | Primary accent: CTAs, links, badges, active states | `--accent #e0522c` |
| Charcoal | `#191919` | Warm dark bg / dark-mode text | `--background #100e0c` |
| Vanilla | `#FFFAEE` | Warm light bg / light-mode text | `--foreground #f4eee3` |

Rules: brand color sparingly (CTAs/active/badges); **never** for borders
or large backgrounds. Semantic: emerald-500 / amber-500 / red-500.
Vanilla↔Charcoal contrast 18.5:1 (AAA).

## Typography

- One family everywhere (theirs: Neue Haas Grotesk Display/Text; ours:
  Hanken Grotesk via `--font-sans`). No separate code/mono font for chrome.
- Accent/display font (theirs: Offbit): max 2 per viewport.
- Labels/captions: small text treatment of the body font.

## Borders & surfaces

- Default container border = secondary token; hover/focus = primary.
- Cards: `--bg-secondary` surface (never opacity-on-var), `border-border-secondary`,
  hover `--bg-secondary-hover`.
- Radii: `rounded-lg` 8px, `rounded-xl` 12px brand. Child radius ≤ parent.
- Shadows: charcoal-tinted (25,25,25 based), layered ≥2 (ambient + direct).

## Buttons & forms

- Buttons on React Aria (WCAG); primary brand-solid, secondary transparent
  + subtle border, tertiary text-only + hover underline.
- Inputs: subtle border at rest, brand on focus (not harsh), hint below,
  ≥16px font, errors adjacent + focus first error, don't pre-disable submit.

## Interaction

- Hit targets: ≥24px desktop, ≥44px touch.
- Loading: show-delay 150–300ms, min-visible 300–500ms, keep original label.
- Persist UI state (filters/tabs/selection) in URL where shareable.
- Destructive: confirm dialog; soft actions: undo with timeout.

## Motion

Two systems, one token set (`theme.css` ↔ `lib/motion.tsx`):

| Token | Value | Tailwind | Use |
|---|---|---|---|
| `--ease-out` | `cubic-bezier(0.4,0,0.2,1)` | `ease-motion-out` | Entrances |
| `--ease-in` | `cubic-bezier(0.4,0,1,1)` | `ease-motion-in` | Exits |
| `--ease-in-out` | `cubic-bezier(0.4,0,0.6,1)` | `ease-motion-in-out` | Toggles |
| Spring | stiffness 400, damping 30 | — | Drag/layout |

Durations: micro 100ms · quick 150ms · standard 200ms · moderate 300ms ·
page 350ms. CSS tokens for overlays/micro (React Aria lifecycle), Framer
Motion for page transitions/stagger/gesture. Reduced-motion zeroes tiers.
Animate transform/opacity/filter only; never `transition: all`.

## Accessibility

React Aria components; `:focus-visible` always; prefer APCA contrast;
never color alone; interactive states higher contrast than rest.

## Icons (BOS specifics — adapt, don't copy blindly)

Theirs: Untitled UI Pro line icons only, numbered variants (`01` default),
Font Awesome brand logos via wrapper, **never** lucide, **never** Sparkles,
no icons before section headers, named imports only. Ours (lucide) keeps
the spirit of the last three rules: one library, no sparkle/wand
decoration, no icon-before-heading filler.

## Opacity rule

`bg-[var(--x)]/30` silently fails (full opacity). Use mapped classes
(`bg-bg-secondary/30`) or literal colors (`bg-black/50`), or element-level
`opacity-*` for fades/disabled.
