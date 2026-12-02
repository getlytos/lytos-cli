---
id: ISS-0195
title: Translate the French still left in public English-facing files
type: chore
priority: P1-high
effort: S
complexity: standard
domain: [docs, method]
skill: documentation
skills_aux: []
status: 3-in-progress
depends: []
created: 2026-12-02
schema_version: 2
risk: low
assignee: fredericgalline
updated: 2026-12-02
started_at: 2026-12-02
---
# ISS-0195 — Translate the French still left in public English-facing files

## Context

`.lytos/rules/cli-rules.md` ("Language — everything in the repo is English") says that everything
a stranger can read in this public repository is written in English, with two deliberate
exceptions: the French variants that `lyt init --lang fr` generates (`src/commands/init.ts`,
`src/lib/templates.ts`) and the French documentation (`docs/fr/**`, `README-fr*`, `*.fr.*`,
`method/*/fr/**`).

A scan of the repository found French that is neither of those, in files a stranger lands on:

1. **`.lytos/scripts/generate-board.py`** — docstrings, comments and the messages and labels it
   prints and writes into `BOARD.md` are in French. The TypeScript generator that replaced it
   (`src/lib/board-generator.ts`) already uses English labels.
2. **`skills/documentation/SKILL.md`** — the code examples use French identifiers and docstrings
   (`calculer_ttc`, "prix TTC / HT"). The copy under `method/` is **shipped to users inside the
   npm package**; the copy under `.lytos/` is identical.
3. **Archived and done issue files** — French review-audit blocks ("Audit de review",
   "Ce qui bloque", "Points à corriger", ...), and a few French notes.
4. **`CLAUDE.md`** — the "Sessions cloud / mobile" section is French.

## What to do

Translate the French to natural, accurate English, keeping the meaning, the structure, the
headings, the code and the links.

- Quoted French that is the subject of the file, not its prose, stays as quoted: a French website
  heading, a French prompt entry, a French hook line, a French quotation from a conversation
  that a card is *about*. Each is kept in a code span or in quotation marks.
- No frontmatter key, id, status, date, branch or other machine-read value changes in any issue
  file. Nothing in `src/` or `tests/` changes.
- The French heading `## Audit de review — <date>` becomes `## Review audit — <date>`, **not**
  `## Audit — <date>`: the review code parses the second form (`src/lib/review.ts`), and an
  archived card must not start being read as an audited one.

## Relevant files

- `.lytos/scripts/generate-board.py`
- `.lytos/skills/documentation/SKILL.md`, `method/skills/documentation/SKILL.md`
- `.lytos/issue-board/archive/2026-Q2/ISS-0039-*`, `ISS-0049-*` to `ISS-0055-*`, `ISS-0058-*`,
  `ISS-0061-*`
- `.lytos/issue-board/5-done/ISS-0079-gitignore-board-md.md`
- `.lytos/issue-board/1-backlog/ISS-0131-closing-summary-and-durable-sprints.md`
- `CLAUDE.md`
- Found by the final scan, outside the list the card started from (second commit):
  `.lytos/adr/ADR-0001-frontmatter-schema-v2.md`,
  `.lytos/issue-board/5-done/ISS-0080-*`, `ISS-0103-*`, `ISS-0113-*`,
  `.lytos/issue-board/4-review/ISS-0114-*`, `ISS-0124-*`

## Ready

- **Out of scope** — `src/commands/init.ts`, `src/lib/templates.ts` and
  `src/lib/manifest-sections.ts` (the French variants are the product); `docs/fr/**`,
  `README-fr*`, `*.fr.*`, `method/*/fr/**`; the French fixtures under `tests/**`; `package.json`;
  `.github/**`; French branch names and the title of an already-open pull request; the slug of
  `ISS-0097-le-cli-est-l-interface-declaree.md` (a file rename is its own change); French in the
  history of past commits.
- **Solution** — a straight translation. The labels the Python generator writes into `BOARD.md`
  take the same wording as `src/lib/board-generator.ts`. The documentation-skill example becomes
  a price including and excluding tax, in the four languages it already shows (Python,
  JavaScript, Go, PHP).

## Definition of done

- [ ] `.lytos/scripts/generate-board.py` has no French left, byte-compiles, and on this repo's board writes the same `BOARD.md` as before apart from the translated labels — verify: auto
- [ ] `.lytos/skills/documentation/SKILL.md` and `method/skills/documentation/SKILL.md` are identical and their examples use English identifiers and docstrings — verify: auto
- [ ] The archived and done issue files listed above, and `CLAUDE.md`, have no French left outside quoted subject matter — verify: auto
- [ ] No frontmatter line of any touched issue file changed, and no file under `src/`, `tests/`, `docs/fr/`, `.github/` or `package.json` changed — verify: auto
- [ ] `lyt lint` reports no more errors than before, and `npm test`, `format:check`, `lint`, `typecheck`, `secrets:scan` and `build` pass — verify: auto
- [ ] Every French hit left by the final scan is intentional French, quoted subject matter, or a false positive — verify: human
- [ ] The translations keep the meaning of the originals and read as natural English — verify: human
- [ ] The CI check passes on the pull request — verify: auto
