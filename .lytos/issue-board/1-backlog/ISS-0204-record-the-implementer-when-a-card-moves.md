---
id: ISS-0204
title: "Record the implementer when a card is started or moved to review"
type: feat
priority: P2-normal
effort: M
complexity: standard
domain: [cli, review, audit]
skill: code-structure
skills_aux: [testing]
status: 1-backlog
branch: ""
depends: []
related: [ISS-0081, ISS-0166]
created: 2026-12-28
updated: 2026-12-28
schema_version: 2
risk: medium
---

# ISS-0204 — Record the implementer when a card is started or moved to review

## Context

Reviewer independence (ADR-0010) is computed from `ai_implementer` and `ai_reviewer`. `lyt review`
writes the reviewer (`--ai-model`, `--ai-session`), but no lifecycle verb writes the implementer:
only `lyt absorb` does, from a wrapper journal, and no producer of that journal is required. The
card templates ask not to edit the field by hand.

Field case in a private project: most cards waiting for review did not say which model built them.
Their review then counts as weak independence, and whoever picks a reviewer cannot tell which model
to avoid.

## Proposed solution

Let the two transitions the implementer already runs take the identity, and say so when it is
missing.

- `lyt start` and `lyt move <id> 4-review` accept `--ai-model <id>` and `--ai-session <id>`, the
  same flag names as `lyt review`, and write `ai_implementer`.
- `lyt move <id> 4-review` on a card with no implementer model succeeds and warns, with the command
  that records it (`--json` carries the warning).
- The task skills and the reference loop tell the agent to pass the flags.

| Option | Build cost | Run and maintenance cost | Robustness floor |
|---|---|---|---|
| A. Flags on `start` and `move`, plus a warning | low | low | visible when missing, works with any tool |
| B. Wait for journal producers (ISS-0081 and its siblings) | high | one hook per tool | silent when a tool has no hook |

**Decision:** A. The journal stays the richer source (tokens, cost) and is not replaced.

## Ready

- **Scope** — record the implementer from the two verbs, warn when it is missing.
- **Constraints** — no new dependency; a card without the field keeps working.
- **Out of scope** — guessing the model; refusing a transition; backfilling old cards; the hooks.
- **Solution** — option A.
- `risk: medium` — the field feeds the review gate.

## To settle at the start

What a second `lyt start` or a second move does when another model already signed the card: keep
the first, replace it, or keep both. Independence has to stay honest when two models built it.

## Definition of done

- [ ] `lyt start <id> --ai-model X --ai-session Y` writes `ai_implementer` with both values — verify: auto
- [ ] `lyt move <id> 4-review --ai-model X` does the same — verify: auto
- [ ] Moving to `4-review` with no implementer model warns, in text and in `--json`, and still moves the card — verify: auto
- [ ] An implementer already recorded is never erased silently — verify: auto
- [ ] `--help`, the README, the task skills and the shipped card templates say how the field is filled — verify: reviewer

## Relevant files

- `src/commands/start.ts`, `src/commands/move.ts`
- `src/lib/independence.ts` (`ai_implementer` reading)
- `method/` (skills and card templates)
