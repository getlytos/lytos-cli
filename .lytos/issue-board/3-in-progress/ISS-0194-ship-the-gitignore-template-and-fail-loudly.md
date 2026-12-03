---
id: ISS-0194
title: Ship the .gitignore template inside the npm package, and make init fail loudly
type: fix
priority: P0-critical
effort: S
complexity: standard
domain: [cli, packaging, security]
skill: security
skills_aux: []
status: 3-in-progress
depends: []
created: 2026-12-02
schema_version: 2
risk: high
assignee: fredericgalline
updated: 2026-12-03
started_at: 2026-12-02
ai_reviewer:
  model: gpt-6.1-terra
  session: "codex:01a23c45-a6a6-7830-8432-ff6f1ba68899"
  prompt_ref: skills/code-review/SKILL.md
---
# ISS-0194 — Ship the .gitignore template inside the npm package, and make init fail loudly

## Context — measured

Found on 2026-12-02 by installing the **published** `lytos-cli@1.7.0` in an empty repository and
running `lyt init --yes`:

```
! Could not read bundled file .gitignore: ENOENT: no such file or directory, open '.../dist/method/.gitignore'
✓ 57 files created
```

1. **npm never packs a file named `.gitignore`.** It is dropped from every tarball, whatever the
   `files` field says. `method/.gitignore` exists in the repository, so every test passes (they run
   against the checkout), but it is absent from the published package: `npm pack` lists no
   `.gitignore` at all.
2. **The consequence is a safety rule that silently does not exist for users.** That file is what
   keeps `.lytos/issue-board/6-private-notes/` out of Git (ISS-0049), ignores the derived
   `BOARD.md` (ISS-0080) and the transient `review/` folder. With a fresh install, a note dropped in
   `6-private-notes/` is ready to be committed (checked: `git add -n` lists it).
3. **`lyt upgrade` has the same hole, silently.** It iterates `UPGRADEABLE_FILES`, which contains
   `.gitignore`, and does `if (!existsSync(bundledPath)) continue`: a missing bundled file is
   skipped without a word, so an existing project never receives it either.
4. **The failure is a warning followed by a success banner.** A missing bundled file means the
   package itself is broken, yet `init` prints `✓ N files created` and exits 0. The count was also
   wrong (57 announced, 56 on disk).

Same session, a neighbouring defect in the same command: with **no terminal and no `--yes`**
(a script, a pipe, a CI job without `--yes`), `lyt init` printed its first question, created nothing,
and **exited 0**. `canPrompt()` (real terminal, outside CI) already exists and is honoured by the
design question and by `lyt upgrade`, but not by the language, profile, name and tool questions.
`cli-rules.md` says it plainly: no interactive prompts in CI, use defaults.

## What to do

- Ship the template under a name npm keeps (`gitignore.template`) and give it its real name when it
  is copied into a project. One helper, `bundledName()`, next to the list of shipped files, used by
  `init` and by `upgrade`.
- Make a missing bundled file **fatal** in `init`: say what is wrong, say how to fix it
  (reinstall), exit 2, and never print the success banner.
- Make `lyt upgrade` say so, out loud, when a file it should ship is missing from the package.
- Honour `canPrompt()` for every question of `init`.
- Add the tests that were missing: one that reads the **tarball** `npm pack` would publish and
  checks that every file `init` needs is in it, and one that runs `init` from that tarball.

## Relevant files

- `method/.gitignore` → `method/gitignore.template`
- `src/lib/method-files.ts`, `src/lib/scaffold.ts`, `src/commands/upgrade.ts`, `src/commands/init.ts`
- `tests/` (a new packaging test; the init and upgrade tests)

## Ready

- **Out of scope** — publishing 1.7.1 (a separate decision: a version published to npm cannot be
  taken back); changing what the `.gitignore` template contains; the other `method/` files.
- **Solution** — a rename plus one mapping function, instead of a build step that generates the
  file: the mapping is visible in the code and covered by a test, and the build stays a plain copy.
- `risk: high` — it is the scaffold every new user runs, and the fix is only real once it is
  tested against the packed artifact and not against the checkout.

## Definition of done

- [x] `npm pack --dry-run` lists `dist/method/gitignore.template`, and a test fails if any file `init` reads from `dist/method/` is missing from the tarball — verify: auto
- [x] From the packed tarball, `lyt init --yes` creates `.lytos/.gitignore`, prints no warning, and a file dropped in `6-private-notes/` is ignored by Git — verify: auto
- [x] `init` exits 2 with a message that says how to fix it when a bundled file is missing, and prints no success line — verify: auto
- [x] `lyt upgrade` adds a missing `.gitignore` to a project, and reports a missing bundled file instead of skipping it — verify: auto
- [x] With no terminal, or in CI, and no `--yes`, `lyt init` asks nothing, uses the defaults, creates the scaffold and exits 0 — verify: auto
- [x] `npm run format:check`, `lint`, `typecheck`, `secrets:scan`, `build` and `test` pass — verify: auto
- [x] The count `init` announces equals the number of files it created — verify: auto

## Audit — 2026-12-03

**Verdict:** NO_GO

### Checks
- [x] Tests pass: 73 test files, 1,517 tests.
- [ ] Machine-verifiable DoD items (`verify: auto`) complete
- [ ] Rules respected (file/fn size, params, coverage as defined in default-rules.md)
- [x] Documentation aligned

### Notes
This audit applies to the current working tree at HEAD `2074bb0`; ISS-0194 declares no implementation branch.

`format:check`, `lint`, `typecheck`, `secrets:scan`, `build`, and `test` passed. `npm pack --dry-run` listed `dist/method/gitignore.template`.

[CRITICAL] `src/lib/scaffold.ts:264`  
With `init --yes --tool claude --dry-run`, a missing bundled task skill causes an uncaught `ENOENT`, exit 1, and no reinstall guidance. This was reproduced with the bundled `code-review` skill removed.

[WARNING] `src/lib/scaffold.ts:464`  
In a fresh Git repository with an existing `.gitattributes`, init announced 57 files created when it created 56. The existing attributes file was updated but counted as created.

[WARNING] `tests/packaging.test.ts:94`  
The tarball completeness test enumerates files present under `method/`, so it cannot detect an init dependency that has disappeared from both the source directory and the tarball. The packed init test also does not exercise every optional bundled file.

### To fix before next review
- [ ] Handle missing bundled task skills during Claude dry runs with exit 2 and reinstall guidance; add a regression test.
- [ ] Count created files separately from updated files, and test init in a repository with an existing `.gitattributes`.
- [ ] Make the packaging test check every bundled path init can read, including optional paths, against the tarball even when a source file is absent.
