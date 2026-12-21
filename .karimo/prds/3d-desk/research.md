# Research: realistic 3D desk (laptop project browser + awards shelf)

**PRD slug:** 3d-desk
**Phase:** 1 — Research (foundation)
**Date:** 2026-12-21

## Goal (from the architect)
A realistic 3D desk setup with a laptop. Projects are browsable on the laptop
screen (like anushhkathakur.com). A shelf above the desk holds the CMX awards.
When browsing a project the screen grows — a 3rd-person, game-like camera —
and the project is readable on the screen. As realistic as possible.

## External reference — anushhkathakur.com (observed)
- Vite SPA (`/assets/index-*.js`, `type="module" crossorigin`), ~561 KB bundle.
- Stack hits in bundle: `three`, `pmndrs` (R3F ecosystem), `DRACOLoader`
  (Draco-compressed GLTF room model), `Environment` (IBL), `leva` (debug GUI).
- Inference: a React-Three-Fiber room scene with a Draco-compressed GLB model
  and image-based lighting. (Observed: bundle strings. Inferred: exact scene
  graph — not decompiled. REA MCP not registered this session; public-bundle
  analysis used instead, sufficient for planning.)

## What we already have (observed in repo)
- `src/components/DeskStage.tsx` (844 lines) — **already builds most of the
  vision**, explicitly "after Anushhka Thakur's room":
  - Wood desk (procedural `woodTexture`), laptop (base + screen), keyboard texture.
  - **Laptop screen = project browser**: `drawScreen()` to a `CanvasTexture`,
    rows hit-tested by raycast (hover/click without DOM projection).
  - **Camera flight already exists**: phase machine `desk → entering → reading
    → exiting`; `cam.position.lerpVectors(DESK_POS, SCREEN_POS, e)`, lookAt
    lerp, `fov` 40→52, `easeInOutCubic`. Room pointer-parallax at the desk.
  - **Reading view**: "the screen, enlarged (flies in after the dolly)".
  - Reactive face bust beside the laptop (`MindFace`), lamp (warm pointLight),
    book stack, mug, wall mesh at `[0, 3.2, -2.4]`, floor. Blue + warm lights.
- `src/components/StageEnvironment.tsx` (110) — procedural IBL: a tiny studio
  scene (gradient sphere + 2 emissive strip planes) PMREM'd into
  `scene.environment`. Reverse-engineered from gd3.kr's chrome shader. No HDRI fetch.
- `src/components/MindFace.tsx` (973) — expressive `facecap.glb` head (52 ARKit
  morphs), `useHeadModel`, `HEAD_MODEL_URL`.
- Assets: `public/models/brain-points.json` (14,481 pts), `facecap.glb`,
  `meshy-model.glb` (static hero); `public/certificates/cmx-most-active-nairobi.png`,
  `cmx-most-consistent-nairobi.png` (landscape, frame-ready), combined PDF.
- `/mind` route currently hosts DeskStage; `/` is the flat profile card.

## Gaps vs the vision (to build)
1. **Awards shelf** — wall exists but no shelf/awards. Add a wood shelf above
   the desk with the 2 CMX certificates as framed, raycast-clickable planes
   (PNG textures) → open full certificate.
2. **3rd-person game camera** — current flight is a straight dolly into the
   screen. Evolve to an over-the-shoulder / cinematic framing with spring
   smoothing, screen filling the view, desk dimming, focus on the screen.
3. **Realism pass** — PBR roughness/metalness, soft contact shadows
   (drei ContactShadows/AccumulativeShadows), ACES tone mapping, screen
   emissive glow + subtle reflection/scanline, optional DOF/bloom
   (postprocessing installed), dust motes, lamp volumetric warmth.

## Tech debt / warnings (observed)
- `ssr:false` error in dev is a **stale cache** — `ProjectFlow.tsx` source is
  already fixed (uses `MindFlowLazy` client wrapper); production build clean.
  Remedy: restart dev / clear `.next`.
- `THREE.WARNING: Multiple instances of Three.js` — caused by a nested copy at
  `node_modules/stats-gl/node_modules/three`. Fix: `turbopack.resolveAlias`
  mapping `three` → root copy (Next 16 supports resolveAlias).
- `THREE.Clock deprecated → THREE.Timer` — from @react-three/fiber internals
  (fiber 9.8.1 + three 0.187). Benign upstream warning; not our code.

## Constraints
- Next 16: `ssr:false` dynamic imports must live in Client Components.
- Perf: one canvas, dpr cap, pause offscreen, lazy-load; mobile needs a
  fallback (flat profile or simplified 2D screen) — full PBR scene is heavy.
- a11y: keyboard navigation of screen rows; `prefers-reduced-motion` → static
  camera, no autoplay video; focus-visible preserved.
- Design system: os-portfolio-ui tokens (warm charcoal, one ember accent,
  hairline borders, restraint). Realism ≠ slop: no gratuitous glow.

## Risks
- Realism vs frame budget on mobile/laptops (postprocessing DOF/bloom cost).
- CanvasTexture screen legibility at reading zoom (resolution / DPI).
- Camera motion sickness / reduced-motion compliance.
- Raycast UI vs DOM accessibility tradeoff.

## References
- anushhkathakur.com (inspo room), gd3.kr (chrome/IBL), Split82 No Flat Ground
  (lightfield rationale) — cited in StageEnvironment.tsx.
- opensesh/KARIMO (this harness), os-portfolio-ui skill (design discipline).