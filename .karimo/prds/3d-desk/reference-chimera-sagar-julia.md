# Reference teardown: chimera.audio · codeofsagar.in · juliaalvarenga.com

Studied 2026-12-21 from public HTML/CSS/JS bundles (normal web research).

## 1) chimera.audio — instrument-grade "analytics" UI
A WASM (Rust) physically-modelled voice synthesizer. UI is a retro **scientific
instrument console** (Hershey Simplex stroke font + Archivo; amber `#ffb340` /
blue `#4fb6f2` on black; grid of CRT "screen-body" panels).

Details worth borrowing for our **mind telemetry**:
- **Live instrument canvases** drawn in 2D (`instrument-canvas`): area function
  of the vocal tube lit by pressure, glottal fold vibration, output spectrum
  (harmonics/formants), vowel map (F1/F2 log-space). Each canvas has an
  `aria-label`/`role="img"` describing the data.
- **Caliper measurement overlays**: tick rulers, small measured readouts like
  `PEN 64%`, `12.3 MM²`, `F3` harmonic markers; hairline strokes, no fills.
- **Instrument labels**: uppercase, letter-spaced, narrow/condensed; numeric
  readouts tabular.
- **Honest empty states**: "MAKE A SOUND TO SEE THEM VIBRATE" — the instruments
  are quiet until there is real data from the engine.
- **Layout**: composed grid of panels (`act / tube / folds / spec / vowels /
  voice / keys`), each panel a titled "screen", dense but disciplined.

**Application for us (task 3e):** a `MindTelemetry` instrument panel on the
laptop screen + inside the desktop workspace — neural signal waveform, focus/
emotion caliper, thought→build→proof flow, reading progress and counts, drawn
from **real state** (selected item, phase, reading progress, brain-points
cloud), with ember-on-charcoal strokes (single accent preserved, no blue), Geist
Mono `.dot-matrix` labels, and an honest empty state ("select a thought to see
it move"). Do not fake random analytics.

## 2) codeofsagar.in — the lighting "switch" (Day / Sunset / Night sky dial)
Next.js + React + Three.js/R3F + GSAP ScrollTrigger + Lenis. Hero is a WebGL
scene with a **Day / Sunset / Night sky dial** (`data-sky-dial`): three
`aria-pressed` buttons with icons + a track/progress line, driving a `skyClock`.

Observed preset data (exact values from bundle):
- `day`: ambient `#d8e7fb` 1.0 · key `#fff0d6` 3.5 · fill `#cfe0f5` 1.25 ·
  env warm 4.2 cool 2 dim 0.7 (toD -0.83)
- `sunset`: ambient `#e7d3cc` 0.85 · key `#ffb070` 3.1 · fill `#9fb2d2` 1.05 ·
  env warm 3.3 cool 1.1 dim 0.45 (toD -1.22)
- `night`: ambient `#9db3d6` 1.25 · key `#c6d6f2` 2.3 · fill `#7d93ba` 1.15 ·
  env warm 1.35 cool 1.6 dim 0.62 (toD -2.0)
- Blend: `skyEase = smoothstep(0..1)`; hex colors and intensities lerped
  independently; `skyLightsAt` crossfades day→sunset→night by a solar curve;
  `nearestSkyTime` picks the active label from the dial position; the dial
  auto-turns slowly (`SKY_TURN_SECONDS = 150`, `SKY_RUSH_SECONDS = 2.4`).
- Magnetic buttons (`data-magnetic`), rolling letter nav hover (`RollText`),
  click sound toggle, sticky scroll laptop showcase.

**Application for us (task 3f):** a **desk lighting switch** with three presets
tuned to our warm world — *Studio* (day), *Dusk* (default, current warm look),
*Night* — blending ambient/key/fill colors + intensities and IBL env
warm/cool/dim with smoothstep (~800ms, instant under reduced-motion), persisted
in localStorage; a small accessible sky-dial in the hero chrome + a diegetic
lamp toggle on the desk. Screen/lamp emissive respond to the preset.

## 3) juliaalvarenga.com — personal daily world + "open desktop"
A café-counter "world": a photographic scene with **normalized hotspot buttons**
(`cx, cy, w, h` in %): "go here for coffee", "say cheese" (webcam booth),
"what's in my cup", "press play", "the pastry case", "what's on the table",
"say hi", a napkin note (`napkin no. 59`). Floating personal object icons
(croissant, latte, coffee bean, receipt, ticket) parallax in the hero; playful
first-person copy ("Probably drinking a vanilla latte right now"); multiple
warm editorial/hand fonts (Instrument Serif, Satoshi, Geist Mono, Patrick Hand,
Special Elite, Permanent Marker, Pacifico…); a small WebGL canvas using
three.js `RoomEnvironment` + metal materials; draggable brand stickers.

**Key interaction the architect asked for:** the café counter has a computer
screen hotspot → `aria-label="Open Julia's desktop"` → **the screen opens into a
full-viewport desktop workspace** (`mac-os`): a top menu bar (app name, menus,
status icons, clock/date), desktop folder icons, movable app windows
(`mac-win`: title bar with traffic lights, drag handle, content per project),
and a bottom dock (`mac-dock`: Finder, Safari, Chrome, etc., with live/
attention states). It is a "screen of the desktop" — diegetic OS chrome over
the scene, not a dashboard.

**Application for us:**
- **Task 3b:** opening a project expands the 3D laptop screen into a
  full-viewport **DesktopScreen** workspace: top status bar (brand mark,
  path, clock, lighting indicator), project files/icons, a focused project
  window (title bar, serif title, thought/build/proof, metrics, media, links),
  bottom dock for Projects / Writing / Awards / Podcast / Contact; Esc closes
  and camera pulls back to the over-shoulder desk. Phone-first responsive and
  keyboard accessible; reduced-motion = instant open/close.
- **Task 3d ("Me" personalization, from the architect's ask):** the facecap
  head (`me.glb`) is "me" at the desk — seated/present in the over-shoulder
  framing, eyes/gaze track the pointer, expression responds to the active
  project's mood, and a restrained constellation from `brain-points.json`
  pulses with selection/reading; subtle diegetic hover labels (julia-style
  hotspots) for laptop / awards / lamp / avatar. Restraint: one presence, one
  constellation, nothing else added to the hero — interactive at every stage
  (rest → hover → click → reading → exit).
