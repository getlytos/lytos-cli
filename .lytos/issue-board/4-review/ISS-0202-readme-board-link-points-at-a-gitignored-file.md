---
id: ISS-0202
title: The README board link points at a gitignored file
type: fix
priority: P2-normal
effort: XS
complexity: light
domain: [docs]
skill: documentation
skills_aux: []
status: 4-review
depends: []
created: 2026-12-03
schema_version: 2
risk: low
assignee: fredericgalline
updated: 2026-12-03
ai_reviewer:
  model: gpt-6.1-terra
  session: "codex:01a23c3c-10d0-7713-96b2-b8e5d7cb180f"
  prompt_ref: skills/code-review/SKILL.md
---
# ISS-0202 — The README board link points at a gitignored file

## Context

The section "Built with Lytos" of the README ends with "Browse the issue board →", which links to
`.lytos/issue-board/BOARD.md`; the French README does the same. `BOARD.md` is derived and never
committed (ADR-0002), so on GitHub the link is a 404: the one link meant to show the method at
work on this repository. Found on 2026-12-03 by a link check of the public READMEs.

## What to do

Link to the folder, `.lytos/issue-board/`. GitHub shows its `README.md`, which explains the
board and its stages, above the stage folders.

## Relevant files

- `README.md`
- `docs/fr/README.md`

## Ready

- **Out of scope** — the rest of the READMEs; `lyt lint` requiring `BOARD.md` (ISS-0201).
- **Solution** — the two link targets, nothing else.

## Definition of done

- [x] Both READMEs link to `.lytos/issue-board/`, which exists on `main` — verify: auto
- [x] A link check of `README.md` and `docs/fr/README.md` finds no broken relative link — verify: auto

## Audit — 2026-12-03

**Verdict:** GO

### Checks
- [ ] Tests pass — not run; dependencies are not installed.
- [x] Machine-verifiable DoD items (`verify: auto`) complete
- [x] Rules respected (file/fn size, params, coverage as defined in default-rules.md)
- [x] Documentation aligned

### Notes
The findings apply to the current working tree at HEAD, not to a declared implementation branch. The two links at `README.md:279` and `docs/fr/README.md:261` resolve to `.lytos/issue-board/`; its README exists on local `main`. A local check found no missing relative file links or in-page anchors in either README. The change is limited to documentation links; the test suite was not run.
