# PRD: Realistic 3D Desk — laptop project browser + awards shelf

**Slug:** 3d-desk
**Status:** approved
**Owner:** George Karani (architect)
**Created:** 2026-12-21

## One-liner
The homepage becomes a realistic 3D desk: projects browsable on a laptop
screen, CMX awards on a shelf above, and a 3rd-person game-like camera that
pushes into the screen to read a project.

## Narrative
George wants his portfolio to tell the story of how things flow from his mind
into real life, inspired by anushhkathakur.com's 3D room and three.js realism.
The existing `DeskStage.tsx` already builds a laptop-on-desk project browser
with a camera flight and reactive face — this PRD evolves it into the homepage
hero, adds an awards shelf, a true over-the-shoulder camera, and a full realism
pass, while keeping a fast 2D fallback for mobile.

## Decisions (Plan interview, locked)
- **Placement:** desk is the homepage hero at `/`; the flat profile card stays
  below as a quiet scroll section / fallback.
- **Camera:** 3rd-person over-the-shoulder; **click-to-focus** (selecting a project
  pushes into the enlarged screen) + **scroll gently orbits/settles** the desk.
- **Realism:** full, staged — PBR, soft shadows, ACES, screen glow, autofocus DOF +
  subtle bloom + SMAA + grain (sen-3d-resume composer recipe) — across waves.
- **Mobile:** 2D fallback (flat profile + simplified 2D project browser, no canvas).
- **Branding (blend):** Cormorant Upright editorial serif (display) + Geist Sans
  (body) + Geist Mono (diegetic) + a restrained dot-matrix glyph motif; keep the
  ember accent on warm charcoal. Motion identity = Linear-style springs.
- **Reference:** sen-3d-resume techniques (baked-camera feel, autofocus DOF,
  eye-follow, composer recipe) adapted; our differentiator = emotions (facecap
  morphs) + brain activity (brain-points), which sen lacks. See reference-sen.md.
- **Desktop screen expansion (from juliaalvarenga.com's "Open desktop"):** opening
  a project expands the laptop screen into a full-viewport desktop workspace
  (menu bar, project files, focused project window, dock) — the screen fills up
  like a screen of the desktop. See reference-chimera-sagar-julia.md §3.
- **Mind telemetry (from chimera.audio):** instrument-grade analytics of real
  mind state — signal waveform, focus caliper, thought→build→proof flow,
  reading progress — rendered in ember/ink hairlines with Geist Mono labels and
  honest empty states; no fake data. See reference-chimera-sagar-julia.md §1.
- **Lighting switch (from codeofsagar.in's sky dial):** three desk lighting
  presets — Studio (day), Dusk (default), Night — blending ambient/key/fill
  lights, IBL warmth and lamp/screen glow; accessible sky-dial + diegetic lamp
  toggle; persisted. See reference-chimera-sagar-julia.md §2.
- **"Me" personalization (from the architect + juliaalvarenga.com):** the
  facecap head (`me.glb` via MindFace) is "me" at the desk in the over-shoulder
  framing, with cursor gaze, mood expressions, a restrained brain-points
  constellation, and a few diegetic hover labels. Restraint rule: one presence,
  one constellation, one telemetry strip — never a cluttered screen; interactive
  at every stage (rest, hover, select, reading, exit).

## Requirements
- R1: `/` renders the 3D desk hero on capable desktops; flat profile below.
- R2: Laptop screen browses projects (raycast rows); selecting one pushes the
  camera in and renders the project readable on the screen.
- R3: A wood shelf above the desk holds the 2 CMX awards as framed, clickable
  certificates → open full image.
- R4: 3rd-person over-shoulder camera with smooth spring motion; reduced-motion
  → static framing.
- R5: Realism pass — PBR materials, soft contact shadows, ACES tone mapping,
  screen emissive glow, subtle DOF/bloom within a frame budget.
- R6: Mobile/small screens get the 2D fallback (no heavy canvas); keyboard nav
  of screen rows; focus-visible preserved.
- R7: One consolidated PR; build/typecheck/lint green; no `never_touch` touched.
- R8: Branding blend applied — Cormorant Upright display + Geist Sans body + Geist
  Mono diegetic + dot-matrix motif; ember stays the single chrome accent;
  Linear-style spring motion identity.
- R9: Opening a project expands the laptop screen into a full-viewport desktop
  workspace (menu bar, project files, project window, dock); Esc/close returns
  to the 3D desk. Keyboard accessible; reduced-motion = instant.
- R10: Mind telemetry — live instrument panel drawn from real state (signal,
  focus/emotion caliper, flow stage, reading progress, counts) on the laptop
  screen and in the desktop workspace; honest empty state; no fabricated data.
- R11: Desk lighting switch — Studio/Dusk/Night presets smoothly blend ambient/
  key/fill lights, IBL warmth and lamp/screen glow; persisted; accessible
  sky-dial + diegetic lamp toggle; reduced-motion instant.
- R12: "Me" personalization — avatar at the desk with cursor gaze, mood
  expressions, restrained brain-points constellation and minimal diegetic hover
  labels; interactive at all stages; nothing else crowding the hero.

## Success criteria
- [ ] `/` shows the desk hero (desktop) and flat profile section; mobile shows 2D fallback.
- [ ] Clicking a project row flies the camera over-the-shoulder into an enlarged, readable screen.
- [ ] Opening a project expands the laptop screen into a full desktop workspace (menu bar, files, window, dock); Esc/close returns to the desk.
- [ ] Awards shelf renders both CMX certificates; clicking opens the full image.
- [ ] Realism pass visible (soft shadows, PBR, ACES, screen glow) at ≥50fps desktop.
- [ ] Mind telemetry panel renders from real state (no fake numbers); honest empty state.
- [ ] Lighting switch cycles Studio/Dusk/Night with smooth blend; persists; accessible.
- [ ] "Me" avatar present at the desk with gaze + emotion + constellation; restrained, interactive at all stages.
- [ ] `prefers-reduced-motion` → static camera, no autoplay; keyboard can browse rows.
- [ ] `npx tsc --noEmit`, `npm run build`, `npm run lint` all clean.
- [ ] Three.js multiple-instances warning resolved (dedupe).

## Non-goals
- Rebuilding the face/morph system (reuse MindFace/facecap.glb).
- Photoreal scanned assets / external HDRI (procedural IBL stays).
- The immersive cavern/brain walk (separate /mind heritage; not this PRD).
- Backend/CMS for projects (data stays in connectome.json).

## Design / references
- anushhkathakur.com (room), gd3.kr (chrome/IBL), Split82 No Flat Ground.
- sen-3d-resume (camera/DOF composer) — reference-sen.md.
- chimera.audio (instrument analytics), codeofsagar.in (lighting sky dial),
  juliaalvarenga.com (personal daily world, hotspots, open-desktop workspace) —
  reference-chimera-sagar-julia.md.
- os-portfolio-ui skill (warm tokens, one accent, restraint, anti-slop).
- Assets: public/certificates/*.png, public/models/facecap.glb, brain-points.json.

## Boundaries
### never_touch
- package-lock.json, .env*, src/data/connectome.json (data edits need separate approval)
- public/models/*.glb (binary assets)
### require_review
- src/components/DeskStage.tsx (core scene; flag any change)
- src/components/MindFace.tsx, src/lib/useMindDriver.ts (face rig)
- next.config.ts (build config)

## Constraints
- Next 16: `ssr:false` dynamic imports only in Client Components.
- Perf: one canvas, dpr cap ≤1.75, pause offscreen, lazy-load; postprocessing
  optional/subtle; mobile avoids the canvas entirely.
- a11y: keyboard row nav, reduced-motion static, focus-visible, aria on raycast UI.
- Realism ≠ slop: no gratuitous glow/gradient; warm charcoal + one ember accent.

## Execution summary
- Tasks: 13 · Waves: 6 (incl. inspect/merge) · Complexity sum: 70 · High-risk (7+): 3 (2a, 3a, 3b)
- Integration cadence: worktree (feature branch `feature/3d-desk`, one final PR)
- Review: manual + build/typecheck/lint gates · Gate: conditional at wave 3