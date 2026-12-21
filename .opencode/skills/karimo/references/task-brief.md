# Task brief template

A brief is the ** entire context ** a subagent gets — it starts fresh and sees
nothing else. Make it self-contained and verifiable. Write to
`.karimo/prds/{slug}/tasks/{id}.md`.

```markdown
# Task Brief: {id}

**Title:** {title}
**PRD:** {slug}
**Priority:** {must|should|could}
**Complexity:** {n}/10
**Wave:** {wave}

## Objective
{2–3 sentences: what to build and why.}

## Context
{Background from the PRD narrative. What feature this is part of, the problem,
the user. This task is part of Wave {wave} — {wave context}.}

## Visual references
{Only if UI/visual: link mockups/assets. Omit otherwise.}

## Requirements
{Detailed, specific requirements for THIS task.}

## Success criteria
Complete ALL before marking done:
- [ ] {criterion 1 — observable}
- [ ] {criterion 2}
- [ ] {criterion 3}

## Files to modify
| File | Action | Purpose |
|------|--------|---------|
| `{path}` | create | {what it provides} |
| `{path}` | modify | {specific change} |

### File ownership notes
{Shared files / conflict risks with sibling tasks.}

## Implementation guidance
### Patterns to follow
{Specific existing patterns, with file:line references from the investigator.}
### Code style
{Project conventions: naming, structure, tokens. e.g. george-mind uses
globals.css tokens, lucide icons, framer-motion springs, os-portfolio-ui rules.}
### Edge cases
{null/empty/error states, validation.}
### Testing
{What to add; existing tests to preserve.}

## Boundaries
### MUST NOT touch
{never_touch list}
### Requires review
{require_review list — flag if touched}

## Dependencies
### Upstream
| Task | Provides | Verify before starting |
|------|----------|------------------------|
| {id} | {exports/files} | {how to confirm complete} |
### Downstream
{Tasks depending on this, or "None".}

## Git
**Branch:** `worktree/{slug}-{id}`
**Target:** `feature/{slug}` (or main in direct mode)
Verify branch identity before EVERY commit:
`[ "$(git branch --show-current)" = "worktree/{slug}-{id}" ] || { echo FATAL branch mismatch; exit 1; }`

## Commit guidelines
Conventional commits: `type(scope): description`. Atomic. No secrets.

## Validation checklist (before reporting done)
- [ ] All success criteria met
- [ ] Build passes: `npm run build`
- [ ] Typecheck passes: `npx tsc --noEmit`
- [ ] Lint passes: `npm run lint`
- [ ] No never_touch files modified
- [ ] Tests added/updated; existing tests pass
- [ ] Branch based on latest target

## Report back
Return: what changed, files touched, validation results, deviations from the
brief, anything needing human attention, and patterns worth remembering.
```

## Brief-review checklist (run before executing)

An `explore` subagent validates each brief against the real codebase:
- [ ] Every `files_affected` path exists (or is a sensible create location)
- [ ] Patterns cited actually exist where claimed
- [ ] Dependencies are real and ordered correctly (wave = 1 + max dep wave)
- [ ] Success criteria are observable/verifiable, not vague
- [ ] No brief touches `never_touch`; `require_review` flagged
- [ ] No two parallel tasks in the same wave edit the same file (split or sequence)