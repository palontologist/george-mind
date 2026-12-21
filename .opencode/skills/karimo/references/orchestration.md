# Orchestration: cadence, gates, loops, branch lifecycle

Deterministic inference (no guessing). Inputs from the execution plan:
`task_count`, `wave_count`, `total_points` (sum of complexity),
`high_risk_count` (complexity 7+), `require_review_files`, `review_provider`.

## Integration cadence

```
IF task_count < 8:        cadence = "feature"   # small: per-task visibility
ELIF task_count >= 15 OR total_points >= 200:
                          cadence = "wave"      # large: wave-level checkpoints
ELSE:                     cadence = "worktree"  # medium: standard
```

In OpenCode, "feature" cadence = one feature branch, task worktrees merge into
it, one final PR to main. This is the default and recommended model.

## Review cadence

```
IF review_provider = "none":     trigger = per-task,  scope = pr-diff   # manual
ELIF greptile:                   task_count>=15 ? per-wave : per-task
ELIF code-review:                total_points>=200 ? per-gate(cumulative)
                                 : task_count>=10 ? per-wave : per-task
```

Default here is `none` → you review each task diff + the build/typecheck/lint
gates. Wire Greptile/Code Review only if the user has it.

## Gate placement

```
IF wave_count < 4:   gates = []                      # small: no gates
ELIF wave_count >= 8: gates every min(max_per_gate, wave_count/2)
ELSE:                gates = [round(wave_count/2)]   # midpoint checkpoint
```

## Gate model

```
IF high_risk_count >= 3:        model = "pause"        # human oversight required
ELIF high_risk_count >= 1:      model = "conditional"  # auto-pass if green
ELIF require_review_files > 0:  model = "conditional"
ELSE:                           model = "skip-on-pass"
```

A gate = pause after the wave, run validation, and (per model) either auto-pass
when build/typecheck/lint/tests are green, or wait for the human.

## Wave execution rules

- A task's wave = 1 + max(wave of `depends_on`). Independent tasks share a wave.
- Spawn all tasks in a wave as parallel `general` subagents, each in its own
  worktree (`worktree_create {slug}-{id}`).
- A wave is done only when every task passes validation and merges to the
  feature branch. Then write `findings.md` and feed it into the next wave.
- Never let two parallel tasks edit the same file — split the task or move one
  to a later wave.

## Branch identity (non-negotiable)

Before EVERY commit, in the worktree:
```bash
CURRENT=$(git branch --show-current)
EXPECTED="worktree/{slug}-{id}"
[ "$CURRENT" = "$EXPECTED" ] || { echo "FATAL: expected $EXPECTED got $CURRENT"; exit 1; }
```
On mismatch: STOP, do not commit, surface to the user. Parallel contamination
is unacceptable.

## Branch lifecycle

| Event | Action |
|-------|--------|
| Task merges to feature branch | remove task worktree + branch (`worktree_remove`) |
| Final PR merges to main | delete feature branch |
| Merge command completes | clean any remaining worktrees/branches (safety net) |

Naming: feature `feature/{slug}`; task `worktree/{slug}-{id}`.

## Loop detection & escalation

A loop = one attempt (code → validate → commit/retry). Track per task in
`status.json` (`loops`, `fingerprints`).

Two stall signals:
1. **Action loop:** same shell command run 3+ times.
2. **Semantic loop:** different actions, same state. Fingerprint ≈
   hash(action_type + sorted files_touched + git HEAD + normalized errors).
   If it matches any of the last 5 → stalled.

Circuit breaker:
- After 3 loops: raise effort / escalate model, reset loop count to 1.
- Still stuck at the top tier: mark `needs-human-review`, notify the user.
- Hard limit: 5 loops total → human required.
- Never repeat an identical failing call with unchanged input.

## Complexity → effort/model

- Complexity 1–4: efficient execution (straightforward, single-file).
- Complexity 5–10: deeper reasoning, multi-file coordination.
- Borderline (4–5) task that stalls: upgrade.
- Only pin a specific model id if the user explicitly asked for one.

## Recovery / reconciliation (parallel & restarted sessions)

On resume: read `status.json`, `git worktree list`, and branch state. Reconcile
— a task marked running whose worktree is gone or whose branch already merged
is actually done; update status. Don't open duplicate worktrees or repeat
completed tasks. Keep `findings.md` current so a fresh session can continue.