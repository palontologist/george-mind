# PRD folder & templates

## Folder layout

```
.karimo/prds/{slug}/
  research.md        # Phase 1 findings (patterns, libraries, gaps, risks, refs)
  PRD.md             # Phase 2 product requirements (below)
  tasks.md           # Phase 3 execution plan: waves, complexity, risk
  tasks/
    1a.md            # one self-contained brief per task (task-brief.md)
    1b.md
    2a.md
  status.json        # live execution state (below)
  findings.md        # wave findings propagated forward
  assets/            # mockups / reference images (optional)
```

## PRD.md template

```markdown
# PRD: {Feature Title}

**Slug:** {slug}
**Status:** draft | approved | executing | merged
**Owner:** {human architect}
**Created:** {date}

## One-liner
{What ships, in one sentence.}

## Narrative
{The problem, who it's for, why now. 2–4 paragraphs. Reference research.md.}

## Requirements
- R1: {must-have}
- R2: {must-have}
- R3: {should-have}

## Success criteria
- [ ] {observable, verifiable outcome}
- [ ] {…}

## Non-goals
- {explicitly out of scope}

## Design / references
- {inspo URLs, mockups, assets/ paths}

## Boundaries
### never_touch
- {migrations, lock files, .env*, generated files}
### require_review
- {shared/core files that need a human flag if modified}

## Constraints
- {perf budget, a11y, mobile fallback, reduced-motion, browser support}

## Execution summary
- Tasks: {n} · Waves: {w} · Complexity sum: {points} · High-risk (7+): {k}
- Integration cadence: {feature|wave|worktree} · Review: {manual|greptile|code-review}
```

## status.json template

```json
{
  "prd": "{slug}",
  "mode": "feature",
  "feature_branch": "feature/{slug}",
  "review_provider": "none",
  "waves": [
    { "wave": 1, "tasks": ["1a", "1b"], "status": "pending" }
  ],
  "tasks": {
    "1a": {
      "title": "…",
      "complexity": 4,
      "model": "default",
      "status": "pending",
      "branch": "worktree/{slug}-1a",
      "loops": 0,
      "fingerprints": [],
      "pr": null
    }
  }
}
```

Task status flow: `pending → running → in-review → merged` (or `blocked` /
`needs-human-review`). Update on every transition. Record `model` and `loops`
on completion.

## tasks.md (execution plan) template

```markdown
# Execution plan: {slug}

| Task | Title | Complexity | Priority | Depends on | Wave |
|------|-------|-----------|----------|-----------|------|
| 1a | … | 3 | must | — | 1 |
| 1b | … | 4 | must | — | 1 |
| 2a | … | 6 | must | 1a,1b | 2 |

Waves: {w} · Total points: {sum} · High-risk (7+): {k}
Cadence: {…} (see orchestration.md inference)
```