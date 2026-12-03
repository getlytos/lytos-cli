---
id: ISS-0201
title: lyt lint fails on a fresh clone because BOARD.md is required and ignored
type: fix
priority: P2-normal
effort: S
complexity: standard
domain: [cli, lint]
skill: code-structure
skills_aux: [testing]
status: 1-backlog
depends: []
created: 2026-12-03
schema_version: 2
risk: low
---
# ISS-0201 — `lyt lint` fails on a fresh clone because BOARD.md is required and ignored

## Context

`BOARD.md` is a derived file (ADR-0002): `lyt board` regenerates it from the issue frontmatter,
and the `.lytos/.gitignore` that `lyt init` installs keeps it out of Git
(`method/gitignore.template`, line 7). A clone therefore never has it.

`lyt lint` still lists it among the required files (`src/lib/linter.ts`, `REQUIRED_FILES`), and a
missing required file is an error. Reproduced on 2026-12-03 on a fresh clone of lytos-learn, with
lytos-cli 1.7.1:

```
✗ Required file missing: issue-board/BOARD.md
  → Run `lyt board` to generate BOARD.md
16 files checked · 1 error
```

and exit code 1. The tutorial does not hit it, because it has the learner run `lyt board` first.
Anyone who runs `lyt lint` right after cloning a Lytos project, or in CI (the CLI help presents
it as "usable in CI"), does.

## What to do

Make `lyt lint` agree with ADR-0002: a missing `BOARD.md` is not a defect of the project. Two
candidate ways, to settle at the start:

- drop `BOARD.md` from the required files, since nothing reads it as an input; or
- keep a check, but as information ("not generated yet, run `lyt board`"), never an error.

`lyt doctor` already agrees: on the same clone, with no `BOARD.md`, it scored 100 %. It must
stay so.

## Relevant files

- `src/lib/linter.ts`
- `tests/` for lint on a project with no `BOARD.md`

## Ready

- **Out of scope** — what `lyt board` writes; the `.gitignore` template; other required files.
- **Solution** — to choose between the two above; the first is the smaller one.

## Definition of done

- [ ] On a fresh clone of a project scaffolded by `lyt init` (no `BOARD.md`), `lyt lint` exits 0 with no error about `BOARD.md` — verify: auto
- [ ] A test covers lint on a project with no `BOARD.md` — verify: auto
- [ ] `lyt doctor` still scores a fresh clone without counting the missing `BOARD.md` against it — verify: auto
