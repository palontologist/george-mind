# Execution plan: 3d-desk

| Task | Title | Complexity | Priority | Depends on | Wave |
|------|-------|-----------|----------|-----------|------|
| 1a | Homepage shell + responsive gate + extract flat profile | 5 | must | — | 1 |
| 1b | Three.js dedupe (turbopack resolveAlias) | 2 | must | — | 1 |
| 1c | Awards shelf data + certificate texture helper | 3 | must | — | 1 |
| 1d | Brand identity: editorial serif + Geist + dot-matrix tokens | 4 | must | — | 1 |
| 2a | Refactor DeskStage into modules + awards shelf | 8 | must | 1a, 1c | 2 |
| 3a | 3rd-person over-shoulder camera rig | 7 | must | 2a | 3 |
| 3b | Readable high-res screen + keyboard nav + reading overlay | 6 | must | 2a | 3 |
| 3c | Realism materials + lighting pass | 6 | must | 2a | 3 |
| 4a | Postprocessing + atmosphere + perf budget | 6 | should | 3a, 3b, 3c | 4 |
| 4b | Mobile 2D browser + a11y/reduced-motion audit | 5 | must | 1a, 3b | 4 |

**Waves:** 5 · **Total points:** 52 · **High-risk (7+):** 2 (2a, 3a)

## Inference (deterministic)
- Integration cadence: **worktree** (8 ≤ task_count=10 < 15, points 52 < 200).
  Feature branch `feature/3d-desk`; task worktrees merge into it; one final PR.
- Review cadence: **per-task / pr-diff** (provider = none → manual + gates).
- Gate placement: **wave 3** (wave_count=5, midpoint round(5/2)=3).
- Gate model: **conditional** (high_risk_count=2 ≥ 1 → auto-pass if build/typecheck/lint green, else pause).

## File-ownership guard (no parallel same-file edits)
- Wave 1: 1a→page/ProfileSections/DeskHero · 1b→next.config · 1c→profile.ts/awards.ts · 1d→layout/globals/tailwind/brand.ts (disjoint).
- Wave 2: 2a sole owner of DeskStage.tsx (refactor) — shelf/camera/screen/props extracted to desk/* modules.
- Wave 3: 3a→CameraRig · 3b→ScreenBrowser/screenUi · 3c→DeskProps/StageEnvironment/materials (disjoint modules).
- Wave 4: 4a→DeskStage composition/Effects · 4b→MobileBrowser/DeskHero (disjoint).

## Wave gate
A wave completes only when all its tasks pass validation and merge to
`feature/3d-desk`. Propagate `findings.md` into the next wave's briefs.