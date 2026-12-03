---
id: ISS-0051
title: Replace auto-archive in lyt board with a manual lyt archive command
type: feat
priority: P2-normal
effort: M
complexity: standard
domain: [cli, board]
skill: 
skills_aux: []
status: 5-done
branch: fix/ISS-0051-finalize-archive
depends: []
created: 2026-04-21
updated: 2026-04-22
---
# ISS-0051 — Replace auto-archive in `lyt board` with a manual `lyt archive` command

## Context

Today, every invocation of `lyt board` calls `archiveIssues(boardDir)` at [src/commands/board.ts:88-89](src/commands/board.ts#L88-L89), which immediately moves every file from `5-done/` to `archive/<quarter>/`. There is no buffer time, no preview, and no opt-out.

Two problems:

1. **No retrospective window.** Once an issue is closed, the next `lyt board` makes it disappear from the live board into the archive. Reviewers, leads, or the dev themselves often want to see recently closed work for a few days — to write a sprint retro, link from a PR, double-check a checklist, or roll back if something turns out broken.
2. **Implicit destructive side-effect.** `lyt board` reads as "regenerate the kanban markdown" — but it also moves files. That violates the Lytos principle of *explicit, no-magic* operations.

The target behavior:

- `lyt board` should be **read-only on the file system**, only regenerating `BOARD.md` and `archive/INDEX.md` counters.
- A new explicit `lyt archive` command should drive the archival, with a time threshold so that fresh closures stay visible.

## Proposed solution

### 1. Strip auto-archive from `lyt board`

Remove the `archiveIssues(boardDir)` call from [src/commands/board.ts](src/commands/board.ts). Keep `countArchived(boardDir)` for the BOARD.md "archived" counter.

### 2. New command `lyt archive`

New file `src/commands/archive.ts`. Behavior:

| Invocation | Effect |
|---|---|
| `lyt archive` | Archive every issue in `5-done/` whose `updated` date is **≥ 7 days** old (default threshold). |
| `lyt archive --older-than <N>d` | Override the threshold (e.g. `--older-than 0d` to archive everything immediately, `--older-than 30d` for a monthly cadence). Accepts `d` (days) suffix; reject other units in v1. |
| `lyt archive --dry-run` | Print which issues would be moved and which would stay (with their age in days), without touching the filesystem. |
| `lyt archive --all` | Equivalent shortcut for `--older-than 0d`. |

After moving files, the command must:
- Update `archive/<quarter>/` (compute current quarter from the `updated` date of each issue, *not* today's date — so an issue closed in March 2026 archives to `2026-Q1` even if archived in April).
- Update `archive/INDEX.md` (existing helper `readArchiveIndex` / write logic in `archiveIssues`).
- Re-run the `BOARD.md` regeneration so counts stay consistent.

### 3. Git hook adjustment (lytos-method side)

The `branch-per-issue` pre-commit hook currently blocks any commit on `main` without an issue branch. Archive operations don't fit this model. Extend the hook to allow commits whose diff is **purely** a rename `5-done/ISS-*.md` → `archive/*/ISS-*.md` plus updates to `BOARD.md` and `archive/INDEX.md`.

This change lives in `lytos-method` (where the hook is installed), not in `lytos-cli` proper, but it's a hard prerequisite for the workflow to be usable end-to-end. Track as a sub-step here, or open a follow-up `chore` issue on `lytos-method`.

### 4. Documentation

- Update `/cli/overview` to add `lyt archive` to the command table.
- New page `/cli/archive` (en + fr) describing the threshold logic, defaults, and rationale (why 7 days).
- Update `/method/issue-board` to describe the lifecycle: `0-icebox → … → 5-done → archive` with the manual archive step.
- README (en + fr) — update commands section.

## Definition of done

- [x] `lyt board` no longer moves any files — verified by integration test that runs `lyt board` and confirms `5-done/` is unchanged.
- [x] `lyt archive` is registered in `src/cli.ts` and visible in `lyt --help`.
- [x] Default threshold of 7 days is enforced — issue closed today stays in `5-done/` after `lyt archive`, an issue with `updated: 2026-04-13` (8 days old) gets moved.
- [x] `--older-than 0d` and `--all` archive everything in `5-done/`.
- [x] `--dry-run` prints planned moves without touching the filesystem.
- [x] Quarter computation uses each issue's `updated` field, not the archive run date.
- [x] Tests cover: default threshold, custom `--older-than`, `--dry-run`, `--all`, empty `5-done/`, mixed (some old enough, some not).
- [x] Coverage ≥ 80% on `src/commands/archive.ts`.
- [x] Doc updated: `/cli/overview`, `/cli/archive` (en + fr), `/method/issue-board`, README en + fr.
- [x] Git hook on `lytos-method` updated to allow archive-only commits (or follow-up issue opened).

## Checklist

### Source code
- [x] Strip `archiveIssues()` call from `src/commands/board.ts`
- [x] Create `src/commands/archive.ts`
- [x] Refactor `archiveIssues()` in `src/lib/board-generator.ts` to accept an `olderThanDays` parameter (default `Infinity` for backwards compat in unit tests, but default `7` from the CLI)
- [x] Use issue's `updated` field for quarter computation
- [x] Register the new command in `src/cli.ts`

### Tests
- [x] `tests/commands/archive.test.ts` — unit tests on the command surface
- [x] `tests/lib/board-generator.test.ts` — extend existing tests for the new threshold logic
- [x] Update existing `lyt board` tests to assert no file movement

### Documentation
- [x] `src/content/docs/{en,fr}/cli/overview.md` — add row in commands table
- [x] `src/content/docs/{en,fr}/cli/archive.md` — new pages
- [x] `src/content/docs/{en,fr}/method/issue-board.md` — lifecycle update
- [x] `README.md` (en + fr) — commands section
- [x] `astro.config.mjs` (website) — add sidebar entry for `/cli/archive`

### Git hook (likely follow-up issue on lytos-method)
- [x] Pre-commit hook accepts diffs that are purely archive renames + INDEX/BOARD updates *(follow-up [lytos-method ISS-0021](https://github.com/getlytos/lytos-method/blob/main/.lytos/issue-board/1-backlog/ISS-0021-hook-allow-archive-only-commits.md))*

## Relevant files

- `src/commands/board.ts` — strip auto-archive
- `src/commands/archive.ts` — new
- `src/lib/board-generator.ts` — `archiveIssues()` refactor
- `src/cli.ts` — command registration
- `tests/commands/archive.test.ts` — new
- `tests/commands/board.test.ts` — adjust assertions

## Notes

- **Why 7 days as default?** Sprint retros, async PR reviews, and end-of-week summaries are the typical contexts where someone wants to revisit recently closed work. A weekly cadence covers all three. The flag exists for teams who want different behavior.
- **Why not a config knob (`.lytos/config.yml`)?** Lytos avoids hidden config; the explicit flag in the command is sufficient. If multiple projects need different defaults, that's a follow-up.
- **Backwards compatibility.** Some users currently rely on `lyt board` archiving. Communicate the change in the release notes — and document the equivalent: `lyt board && lyt archive --all` reproduces the old behavior.
- **Trigger for this issue:** archival behavior surfaced as a friction during the 2026-04-21 conversation about home page restructuring. See the post-task feedback in MEMORY (when added) for the original framing.

## Review audit — 2026-04-21

**Verdict: NO_GO**

The review audit returns a NO_GO. The CLI foundation exists, but several explicit criteria of the feature are not finished.

What is wrong:

- `lyt archive` does not regenerate `BOARD.md` after archiving; it still asks the user to run `lyt board` manually
- `README.md` and `docs/fr/README.md` do not list `lyt archive`
- the website docs have no `cli/archive` page, no sidebar entry, and no update to `cli/overview`
- `method/issue-board` does not yet document the manual move to the archive
- the git hook does not allow the "archive-only" case and no dedicated follow-up has been opened here

To fix:

- make `lyt archive` regenerate `BOARD.md` automatically
- add `lyt archive` to the local CLI docs and the website
- create the EN/FR `cli/archive` pages and the `astro.config.mjs` entry
- update `method/issue-board` to document `5-done -> archive`
- handle the archive-only hook in the right repo, or open the follow-up issue explicitly

## Review audit — 2026-04-22

**Verdict: NO_GO**

The branch fixes the main point of the previous audit: `lyt archive` now regenerates `BOARD.md` automatically, and the local EN/FR READMEs list the command. However, an explicit part of the DoD remains undelivered outside the CLI repo itself.

What blocks:

- the website docs `cli/overview`, `cli/archive`, `method/issue-board` and the sidebar are still not updated
- the "archive-only" git hook item in `lytos-method` is neither delivered here nor replaced by a clearly opened follow-up

To fix:

- deliver the promised website updates for `lyt archive`
- document the `5-done -> archive` step in the public method docs
- handle the hook in `lytos-method`, or open and explicitly reference the follow-up issue

## Verification — 2026-04-22 (post-NO_GO finalization)

Cross-repo deliverables verified present — the previous audit only inspected `lytos-cli` and missed work shipped on the sibling repos.

**Website (`lytos-website`)** — commit [`e128363`](https://github.com/getlytos/lytos-website/commit/e128363):

- `src/content/docs/{en,fr}/cli/archive.md` — new pages (73 lines each), command + flags + 7-day rationale + relationship to `lyt board`
- `src/content/docs/{en,fr}/cli/overview.md` — `lyt archive` row added, `lyt board` annotated as read-only on the filesystem
- `src/content/docs/{en,fr}/method/issue-board.md` — lifecycle now covers `5-done → archive`
- `astro.config.mjs` — `lytos archive` sidebar entry under the CLI group
- `src/components/PageTitle.astro` — breadcrumb label `archive` → `lytos archive` (EN + FR)

**Method (`lytos-method`)** — `[ISS-0021](https://github.com/getlytos/lytos-method/blob/main/.lytos/issue-board/1-backlog/ISS-0021-hook-allow-archive-only-commits.md)` open in `1-backlog/` — explicit follow-up for the pre-commit hook exception that lets `lyt archive` commit archive-only diffs on `main` without `--no-verify`.

**Local code/tests verified by**:

- `npm run build` — clean
- `npx vitest run tests/commands/archive.test.ts tests/commands/board.test.ts` — 20/20 green
- `src/lib/board-generator.ts:161` confirms `quarter` is derived from `fm.updated`, not from `Date.now()`

**Side note — auto-archive bug observed during this session**: running `npx lyt board` on `main` still archived 6 freshly-closed issues. Root cause is a stale globally-installed `lytos-cli` binary that predates this fix; the fix in `src/commands/board.ts` is correct on this branch. Once this branch lands and the binary is republished, the bug disappears.

## Regression fix bundled — 2026-04-22

While verifying the BOARD output on this branch, found a second-order bug introduced by the auto-archive removal: `STATUS_FOLDERS` in `src/lib/board-generator.ts` never included `5-done`, so `collectIssues()` skipped that folder entirely. The result was that recently-closed issues vanished from `BOARD.md` immediately on close — exactly defeating the 7-day retention window this issue exists to provide.

Fix in this branch:

- Added `"5-done"` to `STATUS_FOLDERS` and a matching `STATUS_LABELS` entry (`"recently completed"`).
- Renamed the trailing summary section from `### Done` to `### Archive` so the new `### 5-done` table and the archive counter coexist cleanly.
- New regression test in `tests/commands/archive.test.ts` (`BOARD.md lists issues still in 5-done/`) — closes a freshly-completed issue and asserts both `5-done` and the issue id appear in BOARD.md.
- Updated `tests/commands/board.test.ts` JSON-columns assertion from 5 → 6 to match the new pipeline length.
- Full suite green: `124 passed`.

## Review audit — 2026-04-22

**Verdict: GO**

Points verified:

- `lyt board` no longer triggers an implicit archive; it only regenerates `BOARD.md` (`src/commands/board.ts`, `tests/commands/archive.test.ts`)
- `lyt archive` covers the 7-day default threshold, `--older-than`, `--all` and `--dry-run`, and regenerates `BOARD.md` after the move (`src/commands/archive.ts`, `src/lib/board-generator.ts`, `tests/commands/archive.test.ts`)
- the board now explicitly keeps the `5-done` column and shows the issues still inside the retention window (`src/lib/board-generator.ts`, `tests/commands/archive.test.ts`, `tests/commands/board.test.ts`)
- the EN/FR website docs `cli/archive`, `cli/overview`, `method/issue-board` and the sidebar are present; the hook follow-up on the `lytos-method` side exists as `ISS-0021`

Local validation:

- `npm run build`
- `npx vitest run tests/commands/upgrade.test.ts tests/commands/archive.test.ts tests/commands/init.test.ts`

No blocking finding on the audited diff.
