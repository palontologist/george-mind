# Reference teardown: dayinji/sen-3d-resume (about.senbuzy.com)

**Source:** github.com/dayinji/sen-3d-resume (761★, MIT code; personal assets
copyrighted — replace, don't copy). Studied via raw source (normal repo analysis).
**Why relevant:** the architect's former head/mind idea, with great fonts/branding.
It LACKS emotions + brain activity — exactly our differentiator (facecap 52 ARKit
morphs + brain-points.json).

## Thesis
"Scrolling is the camera move. Your résumé, living inside a 3D scene." One fixed
3D background (a character head that reacts to scroll) + scrollable HTML in front
(About → résumé → works). The scrollbar wipes through a camera timeline.

## Stack (observed)
Vite 5 + React 18 + @react-three/fiber 8 + drei 9 + postprocessing 2 + three 0.169
+ zustand + framer-motion + react-markdown. (We're on Next 16 + R3F 9 + drei 10 +
three 0.187 — newer; techniques port directly.)

## Techniques worth adopting
1. **Baked camera path in the GLB.** A `CameraAction` clip (@24fps) authored in
   Blender is the camera move; scroll/progress sets `mixer.time`. Frame 0 = home,
   frame 50·k = timeline node k, last = works. `focus-*` empty objects are camera
   anchors; `focusPoints.ts` is the single source of truth mapped to entries.
   → For our desk: author a desk→over-shoulder→screen camera path; drive by scroll
   or selection. More cinematic than a coded lerp. (Task 3a reference.)
2. **Auto-focus DepthOfField.** EffectComposer = Bloom + DepthOfField + SMAA.
   A `focusRef` Vector3 follows the active focus anchor (lerp between anchors);
   per-anchor `dofBokeh` / `dofFocusRange` / `dofEnabled` live in GLB userData.
   → Our realism pass + reading zoom: focus racks to the laptop screen. (Task 4a.)
3. **Eye-follows-cursor.** Eye objects (`/eye/i`) keep base quaternion + x; a
   smoothed mouse (`smouse`) drives gaze; coarse-pointer fallback. → Add reactive
   gaze to our face (facecap has eye-look groups). (Task 3b/2a.)
4. **Real HDRI IBL.** `env.hdr` via RGBELoader → scene.environment; optional visible
   background; environmentRotation/Intensity, backgroundBlurriness. → Option for
   max realism vs our procedural studio (licence/asset tradeoff). (Task 3c/4a.)
5. **Canvas recipe.** shadows PCFShadowMap, dpr [1,1.5], ACESFilmicToneMapping,
   antialias:false (SMAA instead), fov ~39. NoiseOverlay film grain on top.
   → Matches our realism target; adopt SMAA + ACES + PCF + grain. (Task 4a.)
6. **Loading screen + brand logo + social icons + markdown works** as DOM UI over
   the fixed canvas. → Our profile sections / reading overlay pattern.

## Branding (the part the architect loves)
- **Display:** Cormorant Upright (high-contrast editorial serif) for titles;
  **Mansalva** (handwritten brush) for accent headings.
- **Body:** Helvetica Neue → **Chiron GoRound TC** (warm rounded gothic) → PingFang.
- **Color:** ink `#f4f1ea` (warm vanilla ≈ our `#f4eee3`); ground `#0a0e16`
  (COOL blue-black, vs our WARM `#100e0c`); accent `#ffd9b3` (soft peach, softer
  than our ember `#e0522c`); a subtle forest-green glow `rgba(9,33,22,…)`.
- Personality: warm/cool contrast, editorial + handwritten humanity, soft glow.

## Our differentiator (keep)
- **Emotions:** facecap.glb 52 ARKit morphs + useMindDriver (sen has none).
- **Brain activity:** brain-points.json point cloud + the mind→real-life flow.
- **Concept:** a desk/laptop project browser (not a scroll-résumé); projects
  browsable on the screen, awards on a shelf, game-like camera.

## Branding tension to resolve
The architect locked **Geist Sans + hybrid dot-matrix** (hardware identity), then
admired sen's **Cormorant/Mansalva/Chiron editorial warmth**. These are different
personalities: hardware/industrial vs editorial/human. Decision needed (see question).
A blend is possible: editorial serif display (Cormorant-like) + rounded/geist body
+ a restrained dot-matrix diegetic nod + soft peach OR ember accent.

## Licence note
MIT covers code only. Do NOT copy sen's me.glb, name, copy, logos, env.hdr.
Reuse techniques (baked camera, DOF autofocus, eye-follow, composer recipe).