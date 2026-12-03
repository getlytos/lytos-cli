---
id: ISS-0197
title: Gloss the French quotes in ADR-0004 for readers who do not read French
type: chore
priority: P2-normal
effort: XS
complexity: light
domain: [docs]
skill: documentation
skills_aux: []
status: 4-review
depends: [ISS-0195]
created: 2026-12-02
schema_version: 2
risk: low
assignee: fredericgalline
updated: 2026-12-03
started_at: 2026-12-02
ai_reviewer:
  model: gpt-6.1-terra
  session: "codex:01a23c4b-3d17-7c01-a97d-054ae4bf87a3"
  prompt_ref: skills/code-review/SKILL.md
---
# ISS-0197 — Gloss the French quotes in ADR-0004 for readers who do not read French

## Context

The repository is English-only (ISS-0195). The review of that translation found one place it
deliberately left alone: `ADR-0004` quotes three sentences of the `lytos-app` manifest in French,
verbatim, with no English next to them. They are the very principles the decision is built on
(human governance over AI autonomy), so a reader who does not read French misses the argument of
the ADR at the point where it matters.

## What to do

Keep each quotation exactly as written, and add its English next to it in parentheses. Four
occurrences (three in the context paragraph, one in the decision). No wording of the decision changes.

## Relevant files

- `.lytos/adr/ADR-0004-autonomous-loop-under-governance.md`

## Ready

- **Out of scope** — the decision itself; the mention of the `lytos-app` repository.
- **Solution** — a gloss in parentheses, not a replacement: the quotation is the evidence, the English is the way in.

## Definition of done

- [x] Each French quotation of the ADR is followed by its English translation, and the quotations themselves are unchanged — verify: auto
- [ ] The translations are faithful — verify: human

## Audit — 2026-12-03

**Verdict:** GO_PENDING_HUMAN

### Checks
- [x] Tests pass — 1,517 tests across 73 files
- [x] Machine-verifiable DoD items (`verify: auto`) complete
- [x] Rules respected (file/fn size, params, coverage as defined in default-rules.md)
- [x] Documentation aligned

### Notes
This audit applies to the current working tree at HEAD `2074bb0`; the issue declares no implementation branch.

The four French quotations in `.lytos/adr/ADR-0004-autonomous-loop-under-governance.md:18`–`31` are preserved and each has an adjacent English gloss. Typecheck, lint, formatting, secrets scan, and the test suite passed. The test command also built the CLI.

### Awaiting human judgment
- [ ] The translations are faithful — verify: human
