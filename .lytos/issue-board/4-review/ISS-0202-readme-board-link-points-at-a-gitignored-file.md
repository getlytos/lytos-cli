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
