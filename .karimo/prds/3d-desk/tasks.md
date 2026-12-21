# Execution plan: 3d-desk

| Task | Title | Complexity | Priority | Depends on | Wave |
|------|-------|-----------|----------|-----------|------|
| 1a | Homepage shell + responsive gate + extract flat profile | 5 | must | — | 1 |
| 1b | Three.js dedupe (turbopack resolveAlias) | 2 | must | — | 1 |
| 1c | Awards shelf data + certificate texture helper | 3 | must | — | 1 |
| 1d | Brand identity: editorial serif + Geist + dot-matrix tokens | 4 | must | — | 1 |
| 2a | Refactor DeskStage into modules + awards shelf | 8 | must | 1a, 1c | 2 |
| 3a | 3rd-person over-shoulder camera rig | 7 | must | 2a | 3 |
| 3b | Readable high-res screen + expanding desktop workspace + keyboard | 7 | must | 2a, 1d | 3 |
| 3c | Realism materials + lighting pass | 6 | must | 2a | 3 |
| 3d | "Me" personalization — avatar presence, gaze/expression, mind constellation | 6 | must | 2a, 1d | 3 |
| 3f | Desk lighting switch — Studio/Dusk/Night sky dial | 5 | must | 3c, 2a, 1d | 4 |
| 4b | Mobile 2D browser + a11y/reduced-motion audit | 5 | must | 1a, 3b, 1d | 4 |
| 3e | Mind telemetry — instrument-grade analytics (chimera-inspired) | 6 | must | 3b, 1d, 3d | 5 |
| 4a | Postprocessing + atmosphere + perf budget | 6 | should | 3a, 3b, 3c | 5 |

**Waves:** 6 (incl. inspect/merge) · **Total points:** 70 · **High-risk (7+):** 3 (2a, 3a, 3b)

## Inference (deterministic)
- Integration cadence: **worktree** (8 ≤ task_count=13 < 15, points 70 < 200).
  Feature branch `feature/3d-desk`; task worktrees merge into it; one final PR.
- Review cadence: **per-task / pr-diff** (provider = none → manual + gates).
- Gate placement: **wave 3** (wave_count=6 incl. inspect, midpoint round(6/2)=3).
- Gate model: **conditional** (high_risk_count=3 ≥ 1 → auto-pass if build/typecheck/lint green, else pause).

## References (see reference-*.md)
- `reference-sen.md` — sen-3d-resume (camera/DOF composer recipe).
- `reference-chimera-sagar-julia.md` — chimera.audio (instrument analytics), codeofsagar (lighting sky dial), juliaalvarenga (personal world + open-desktop workspace).

## File-ownership guard (no parallel same-file edits)
- Wave 1: 1a→page/ProfileSections/DeskHero · 1b→next.config · 1c→profile.ts/awards.ts · 1d→layout/globals/tailwind/brand.ts (disjoint).
- Wave 2: 2a sole owner of DeskStage.tsx (refactor) — shelf/camera/screen/props/face extracted to desk/* modules.
- Wave 3: 3a→CameraRig · 3b→ScreenBrowser/screenUi/DesktopScreen/DeskStage composition · 3c→DeskProps/StageEnvironment/materials · 3d→MePresence/FaceBust/MindFace/gaze (disjoint).
- Wave 4: 3f→lighting.ts/LightingSwitch/StageEnvironment/DeskProps/DeskStage(overlay mount) · 4b→MobileBrowser/DeskHero/DesktopScreen(a11y+mobile)/a11y helpers (disjoint).
- Wave 5: 3e→telemetry.ts/MindTelemetry/ScreenBrowser/screenUi/DesktopScreen(telemetry panel) · 4a→DeskStage(canvas composer)/Effects/Atmosphere (disjoint).
- Wave 6: inspect-merge (sole owner of integration).

## Wave gate
A wave completes only when all its tasks pass validation and merge to
`feature/3d-desk`. Propagate `findings.md` into the next wave's briefs.
