---
name: karimo
description: PRD-driven agent orchestration harness distilled from opensesh/KARIMO ("plan mode on steroids"). Use when shipping a real feature end-to-end — Research → Plan (structured interview) → Tasks (briefs) → Review → Orchestrate (wave-ordered parallel subagents in worktrees) → Inspect. The human is the architect, subagents are the builders, gates are the inspector. Use for multi-task features, coordinated releases, or any work that benefits from a PRD, task briefs, and wave execution rather than ad-hoc edits.
metadata:
  source: "opensesh/KARIMO v9.9.1 — KARIMO_RULES.md, commands/{research,plan,run}.md, skills/orchestration-inference.md, agents/brief-writer.md, docs/{RESEARCH,ORCHESTRATION,SAFEGUARDS}.md"
  adapted: "Claude Code plugin → OpenCode: subagent tool for agents, worktree_* for isolation, question for the interview, me library for compound learning, gh for PRs."
---

# KARIMO (OpenCode adaptation)

**"You are the architect, agents are the builders, the gate is the inspector."**

KARIMO turns a feature into a PRD, decomposes it into reviewed task briefs,
and executes them in dependency-ordered waves with isolated worktrees. This
skill ports that harness to OpenCode. The methodology is KARIMO's; the
mechanics are OpenCode's native tools.

## When to use

- A feature spans several files/tasks and deserves a plan before code.
- You want parallel execution with clean git history and one consolidated PR.
- The user says "plan this", "ship this feature", or invokes KARIMO.

For a one-file tweak or a quick fix, skip the harness and just edit.

## Tool mapping (Claude Code → OpenCode)

| KARIMO concept | OpenCode mechanism |
|---|---|
| `/karimo:research` | `explore` subagent + `webfetch`/`websearch` + `me` library → `research.md` |
| `/karimo:plan` interview | `question` tool (structured rounds) → `PRD.md` |
| Investigator / brief-reviewer | `explore` subagent reads codebase, validates briefs |
| PM agent (orchestrator) | **you**, the main agent |
| implementer / tester / documenter | `general` subagent, one per task, given the task brief |
| `isolation: worktree` | `tools.opencode.worktree_create` / `worktree_remove` |
| Greptile / Code Review inspector | manual review + build/typecheck/lint gates (default) |
| `/karimo:feedback`, compound learning | `tools.me.me_remember` (patterns, anti-patterns, execution-rules) |
| GitHub issues / PRs | `gh` CLI |
| `status.json` tracking | a `status.json` file in the PRD folder, kept current |

Subagents start with **fresh context** — every brief must be self-contained
(objective, files, patterns, boundaries, success criteria). Never assume a
subagent sees this conversation.

## The three loops

```
RESEARCH ─▸ PLAN ─▸ TASKS ─▸ REVIEW ─▸ ORCHESTRATE ─▸ INSPECT
   └── Loop 1 ──┘   └──── Loop 2 ────┘   └──── Loop 3 ────┘
     Foundation         Decomposition        Orchestration
```

### Phase 1 — Research (foundation)
1. Create the PRD folder: `.karimo/prds/{slug}/` (slug = kebab feature name).
2. Discover: existing patterns in the codebase (`explore` subagent), external
   references (`webfetch`/`websearch`), prior art in the `me` library
   (`me_context`/`me_search`). For a shipped artifact or live site whose
   behavior is the question, use the `reverse-engineer-anything` skill.
3. Write `research.md`: patterns found, libraries, gaps, risks, references
   (cite sources). Record durable findings to the `me` library.
4. **Gate:** research is enough to scope the feature. Don't over-research.

### Phase 2 — Plan (structured interview)
Run a short interview with the `question` tool (≈3 rounds, not an interrogation):
- **Round 1 — Scope:** what exactly ships, who it's for, success in one sentence,
  explicit non-goals.
- **Round 2 — Shape:** placement/surface, key design decisions, constraints
  (perf, a11y, mobile), references. Offer a recommended option first.
- **Round 3 — Execution:** complexity, risk, review strictness, model/effort.
Write `PRD.md` (see `references/prd-template.md`): narrative, requirements,
success criteria, boundaries (`never_touch`, `require_review`), assets.

### Phase 3 — Tasks (decomposition)
1. Break the PRD into tasks. Each task: `id` (1a, 1b, 2a…), `title`,
   `complexity` 1–10, `priority` (must/should/could), `depends_on`,
   `files_affected` (create/modify), `success_criteria`, `agent_context`.
2. **Wave assignment:** a task's wave = 1 + max(wave of its dependencies).
   Independent tasks share a wave (run in parallel); dependent tasks wait.
3. Write one brief per task in `tasks/{id}.md` using
   `references/task-brief.md`. Briefs are self-contained.
4. **Review briefs** (`explore` subagent): check each against the real codebase
   — do the files exist, are the patterns right, are dependencies real, are
   success criteria verifiable? Fix briefs before executing. Write `tasks.md`
   (the execution plan: waves, complexity sum, risk count).

### Phase 4 — Orchestrate (wave execution)
1. Create the feature branch `feature/{slug}` from latest main.
2. For each wave, for each task:
   - `worktree_create` named `{slug}-{id}`; the subagent works there.
   - Spawn a `general` subagent with the full task brief. Complexity ≥5 gets
     more reasoning effort / a stronger model; ≤4 stays efficient. (Only set a
     specific model if the user asked for one.)
   - **Branch identity check before every commit** (non-negotiable):
     `git branch --show-current` must equal the task's branch; on mismatch STOP
     and report — never commit to the wrong branch.
   - Subagent: implement → validate (build/typecheck/lint/tests) → atomic
     conventional commits → report.
3. **Wave gate:** a wave completes only when all its tasks pass validation and
   merge to `feature/{slug}`. Propagate `findings.md` (files changed, patterns
   established) into the next wave's briefs.
4. Track everything in `status.json` (task → status/loops/model). See
   `references/orchestration.md` for cadence inference, gates, loop detection.

### Phase 5 — Inspect
- Per task: review the diff against success criteria + boundaries. Default
  inspector is you + the build/typecheck/lint gates; Greptile/Code Review if configured.
- Final: `feature/{slug}` → main as **one** PR (`gh pr create`), consolidated
  review, one deployment. Clean up worktrees + task branches after merge.

### Phase 6 — Feedback (compound learning)
After merge, record to the `me` library: what worked, what was harder than the
PRD captured, what context future tasks need. These become guidance next time.

## Agent behavior rules (apply to every subagent brief)

- **Task boundaries:** touch only `files_affected`. Never touch `never_touch`
  files (migrations, lock files, env). Flag `require_review` files in the report.
- **Follow existing patterns;** match the codebase's style and naming. No `any`
  in TypeScript — narrow `unknown` or define types. Handle errors explicitly.
- **Complete the task** before stopping; if blocked, document why. Add tests for
  new code; don't break existing tests; cover edge cases.
- **Conventional commits:** `type(scope): description` (feat/fix/refactor/test/
  docs/chore/perf). Atomic commits.
- **Pre-PR validation:** build + typecheck + lint pass, no `never_touch` modified,
  branch based on latest target.
- **Never commit secrets.** Validate external input. Fail closed.

## Loop awareness & escalation

A loop = one attempt (code → validate → commit/retry). Track per task in
`status.json`. After **3 stalled loops** (same command 3×, or same state
fingerprint across different actions): escalate effort/model and reset; if still
stuck, mark `needs-human-review` and surface to the user. **Hard limit: 5 loops**
before a human is required. Don't repeat an identical failing call unchanged.

## Safeguards

- Verify branch identity before every commit (parallel execution contamination
  is unacceptable).
- Worktree per task; clean up immediately after its merge.
- Gates pause for human oversight when high-risk tasks (complexity 7+) exist.
- Keep `status.json` and `findings.md` current so parallel/restarted sessions
  can reconcile git state and resume.

## Verification (george-mind commands)

- Typecheck: `npx tsc --noEmit`
- Build: `npm run build`
- Lint: `npm run lint`
- Smoke: start server, curl routes, screenshot + anti-slop pass (see `os-portfolio-ui`).

## References

- `references/prd-template.md` — PRD.md + status.json + folder layout
- `references/task-brief.md` — the self-contained task brief template
- `references/orchestration.md` — wave/cadence inference, gates, loop detection, branch lifecycle