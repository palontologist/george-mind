# Branding direction: interactive type, color & motion identity

**PRD:** 3d-desk · **Phase:** research-grounded design direction
**Method:** telem web research (session d4532baf), 5 facets, ~40 sources.
**Discipline:** os-portfolio-ui (warm neutrals, ONE accent, restraint, anti-slop).

## What the best brands actually do (observed)

### Typography — "typography has become identity itself"
- The converged premium roster: **Inter / Inter Display** (Linear), **Geist
  Sans/Mono/Pixel/Serif** (Vercel), **Söhne** (Stripe, Anthropic). Custom type is
  the brand (Cursor Gothic, Mozilla Sans, Figma Sans, Mona Sans, OpenAI Sans).
- **One family + a mono**, systemic scale/weight/spacing. No display-font mixing
  for flair in product UI. A *deliberate second voice* for editorial headlines:
  **Geist Serif** (high-contrast, saw-toothed serifs, fashion/editorial —
  Rolling Stone / Harper's Bazaar homage), Stripe's bespoke serif, Notion Lyon.
- **Nothing** = NType 82 + **Ndot (dot-matrix)** + Geist Mono; raw, industrial,
  glyph patterns, monochrome. Website as a continuation of the product, not packaging.
- Geist is SIL OFL, self-hosted via the `geist` npm (`geist/font`), no external
  request, no layout shift. Geist Mono / Berkeley Mono / JetBrains Mono for code.
- Sources: brainy.ink marketing-site-stack-2026; mantlr typography-stack;
  emblematic.dev/sites/{nothing.tech,figma.com}; vercel.com/blog/introducing-geist-serif;
  plinthstudio.dev; fullstop360 SaaS typography playbook.

### Color — warm near-black + ONE rationed accent
- Top tier moved away from `#000` and skeuomorphic gradients to **warm near-black
  surfaces, restrained monochrome, one carefully rationed accent** (Anthropic).
- This is exactly our system: ground `#100e0c`, ink `#f4eee3`, ember `#e0522c`
  (≈ Aperol `#FE5102`). It is on-trend AND distinct from the robotics crowd
  (NVIDIA green `#76B900`, Arduino teal `#00979D`, Raspberry Pi raspberry) — good.
- Same accent behaves differently in dark mode; ration it (≤2 elements/viewport).
- Sources: nebutra AI-SaaS blog design 2026; colorsense State of SaaS Color 2026;
  gradiently tech-color-palettes; pikka AI palettes.

### Motion — two philosophies (the key interactive insight)
- **Linear: motion to reward attention.** Fast, spring-dominant, physically
  grounded. Hover 100–150ms, micro 200ms, view transitions ≤350ms. Signature
  spring easing. Feels immediate.
- **Vercel: silence to signal confidence.** Minimal motion.
- For an interactive 3D desk, **Linear's spring language is the right model** —
  it matches our framer-motion springs (stiffness ~400, damping ~30) and the
  game-like camera. Nothing/Teenage Engineering add an industrial, dot-matrix,
  functional hardware signature.
- Sources: designmd.co/blog/linear-vs-vercel-motion; rauno.me/craft/vercel;
  Nothing concept redesign (shrutishankarnarayanan); Teenage Engineering Design DNA.

## Recommended direction for George (Physical AI · silicon · community · podcast)

**Thesis:** the website is the product, not packaging. A warm, editorial "mind"
voice meets a raw hardware/firmware signature, animated with Linear-style springs.

1. **Body/UI:** move to **Geist Sans** (OFL, self-host, the converged premium
   roster) — cleaner and more "decided" than the current Hanken Grotesk. Keep a
   warm ink palette. (Alternative: keep Hanken if we want warmer humanist feel.)
2. **Display voice (the brand fork — see question):**
   - **A · Editorial serif:** Geist Serif for the hero name + display lines →
     warm, human, "mind" personality; pairs with the serif-italic thoughts.
   - **B · Hardware dot-matrix:** a dot/pixel display (Geist Pixel / Ndot-style)
     for name + section markers → Nothing/TE "silicon" personality.
   - **C · Hybrid (recommended):** Geist Sans display + a dot-matrix glyph motif
     reserved for diegetic laptop/metrics/section markers — hardware nod without
     shouting; editorial serif kept for the italic "thought" quotes.
3. **Mono:** **Geist Mono** for diegetic laptop UI, metrics, tabular numerals,
   labels-as-data. Mono is diegetic here (allowed), never chrome decoration.
4. **Color:** keep ground + single ember accent for chrome. Add **diegetic**
   warmth only: phosphor screen glow (warm amber) on the laptop, ember particle
   flow. Optional one muted "signal" data hue (e.g. `#5fb3b3`) strictly for
   diegetic data viz, never borders/chrome. No gradient text/borders/glow slop.
5. **Interactive motion identity (Linear-style):**
   - Spring micro-interactions: hover 100–150ms, micro 200ms, transitions 300–350ms.
   - Magnetic buttons + pointer-parallax (already in DeskStage), cursor-aware.
   - Kinetic hero name (subtle weight/tracking settle on load).
   - **Signature mark:** a Nothing-style dot-matrix glyph cursor follower /
     section markers — the memorable interactive brand element.
   - `prefers-reduced-motion` → all of it stands still.

## LOCKED DECISION (Plan interview + sen reference)
**Blend wins:** Cormorant Upright editorial serif (display) + Geist Sans (body/UI)
+ Geist Mono (diegetic/metrics) + a restrained dot-matrix glyph motif; keep the
ember accent `#e0522c` on warm charcoal `#100e0c`. Mansalva handwritten available
for sparing accent use. Motion identity = Linear-style springs (hover ~120ms,
micro 200ms, transitions ~320ms; stiffness 400 / damping 30). Implemented by task
1d via next/font/google (no new deps). This honors both the hardware/silicon
identity (dot-matrix, mono) and the editorial warmth the architect admired in
sen-3d-resume (Cormorant). See reference-sen.md.

## Anti-slop guardrails (unchanged)
- One accent, ≤2 accented elements/viewport; never accent borders.
- One family + mono + one deliberate display voice; no decorative font mixing.
- Solid surfaces over glass; hairline borders; warm layered shadows.
- Realism/interactivity ≠ glow spam. The 3D desk is the hero moment; chrome stays quiet.

## Sources (telem session d4532baf-6722-47ce-abe5-a00146c04df7)
brainy.ink/paper/marketing-site-stack-2026 · mantlr.com typography-stack &
premium-ui · emblematic.dev/sites (nothing.tech, figma.com) · vercel.com/blog/
introducing-geist-serif · designmd.co/blog/linear-vs-vercel-motion · rauno.me/
craft/vercel · nebutra.com AI-SaaS blog design 2026 · colorsense State of SaaS
Color 2026 · plinthstudio.dev best-fonts · fullstop360 saas-typography-playbook ·
Nothing concept redesign (shrutishankarnarayanan.com) · Teenage Engineering Design DNA.