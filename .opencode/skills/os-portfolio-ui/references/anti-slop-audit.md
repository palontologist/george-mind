# Anti-slop audit — method

Generalized from OS-Portfolio `docs/home-page-audit.md` (Open Session's
own structure audit) plus the BOS design rules. Use on any surface before
shipping, and when a screenshot "feels generated".

## 1. Structure audit (does the page say one thing?)

Ask of each section/block: *what job does this do, and is another block
already doing it?*

- **Redundancy:** two sections/chrome elements saying the same thing
  (their "What We Do" vs "Services") → merge into one.
- **Triple proof:** stats + logos + comparison table all saying
  "credible" → consolidate to one moment of proof; let work speak.
- **Generic filler:** process diagrams, stat counters, FAQ on the home
  page — patterns every template ships → cut or reimagine around POV.
- **Work buried:** if proof appears after section 4, move it up. The
  first screen after the hero should be the work itself.
- **CTA discipline:** one primary action per view. Two competing CTAs in
  a hero is transactional/agency behavior; let the experience be the CTA.

Award-site pattern (theirs): bold statement → show work → philosophy →
one proof moment → open door. Fewer sections, more impact per section.

## 2. Visual slop tells (instant recognition)

| Tell | Why it reads generated | Fix |
|---|---|---|
| Glass pills everywhere (`backdrop-blur` + translucent bg + hairline border on every chip) | Default "premium SaaS" recipe | Solid surface tokens; blur only on modal scrims |
| Accent eyebrow label on every block, accent-colored | Decoration masquerading as hierarchy | Labels in tertiary ink; accent only for active/action |
| `rounded-full` containers/cards | Pill everything = template | `rounded-lg/xl`; full-round only for pills/icon buttons/segmented controls |
| Gradient text / gradient borders / glow shadows | Stock AI-portfolio move | Delete; hierarchy via size, weight, spacing |
| Monospace chrome (labels, buttons, captions) | Hacker cosplay | One sans family; mono only diegetically (inside the fictional laptop) |
| Identical cards in a row, identical shadows | Grid filler | One hero + quiet rows; vary by hierarchy |
| Emoji/sparkle icons, icon before every heading | BOS explicitly bans both | No icons on headings; lucide only when functional |
| Pure-black shadows, single-layer blur | Default shadow | Warm charcoal, layered, or none + hairline |
| `transition-all`, animated width/height | Janky + layout thrash | Targeted transform/opacity, tiered durations |
| Centered everything, uniform section padding | Template rhythm | Asymmetric editorial layout; generous but varied spacing |

## 3. Typography reset

- Display: tight tracking (−0.03em), large, `text-wrap: balance`.
- Labels: ≤11px, weight 600, tracking ≤0.14em, tertiary ink. If a label
  is in the accent color it must be naming a live state/action.
- Body: 15–17px, secondary ink for supporting text, tertiary for metadata.
- Numbers that align in columns: tabular-nums.

## 4. George-mind specifics (from the 2026 audit pass)

- Homepage triad labels (Feeling/Thinking/Working on): tertiary ink;
  accent reserved for active wire tab, loader sweep, selected row.
- Header chrome: solid `--surface` fills, no `backdrop-blur` on pills;
  segmented tab group keeps its pill shape (it's a control, not decor).
- Laptop screen canvas: sans throughout (titles already sans; header/
  footer/index/bpm switched off mono). Data colors (strain bars, per-item
  accents) stay — they're information.
- Reading overlay + drawer: solid dark surfaces, hairline borders,
  `rounded-xl` buttons, blur only on the scrim behind.
- Cavern/FaceLab labels: same discipline; expression bars are data-viz,
  keep their colors.
