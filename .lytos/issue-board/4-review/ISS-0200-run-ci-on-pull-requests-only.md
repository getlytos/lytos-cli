---
id: ISS-0200
title: Run CI on pull requests only
type: chore
priority: P2-normal
effort: XS
complexity: light
domain: [ci]
skill: deployment
skills_aux: []
status: 4-review
depends: []
created: 2026-12-03
schema_version: 2
risk: medium
assignee: fredericgalline
updated: 2026-12-03
started_at: 2026-12-03
ai_reviewer:
  model: gpt-6.1-terra
  session: "codex:01a23c43-40c0-7180-a60a-2c8ae838af6e"
  prompt_ref: skills/code-review/SKILL.md
---
# ISS-0200 — Run CI on pull requests only

## Context

`ci.yml` runs on every pull request to `main` **and** on every push to `main`. The push run tests
again what the pull request has just tested: `main` only takes commits through a pull request
whose `ci (22)` and `ci (24)` checks passed (branch protection, admins included). On 2026-12-03
alone, five merges each started a second two-job run for nothing.

Actions minutes are a monthly quota shared by every repository of the account, and the
maintainer's rule for workflows says: CI on `pull_request` (plus `workflow_dispatch`), never on
`push: main`; a concurrency group per pull request that cancels the run it replaces; draft pull
requests skipped at the job level; a timeout on every job.

## What to do

In `.github/workflows/ci.yml`:

- drop `push: main`, add `workflow_dispatch`;
- list the `pull_request` types and include `ready_for_review`, so marking a draft ready runs CI;
- skip the job for a draft pull request, with a job-level `if:` (a job that does not start costs
  nothing);
- one concurrency group per pull request, `cancel-in-progress: true`;
- `timeout-minutes` on the job; `permissions: contents: read`.

The required checks keep their names, `ci (22)` and `ci (24)`: the job and its matrix do not
change.

## Relevant files

- `.github/workflows/ci.yml`

## Ready

- **Out of scope** — `paths-ignore`: both checks are required, so a pull request that skipped
  them (documentation only, for instance) would wait for them forever and could not be merged.
  The Node matrix; `release.yml`; the pinned action versions (Dependabot #94).
- **Solution** — the trigger, concurrency, draft and timeout changes above, nothing in the steps.
- `risk: medium` — this file is the merge gate; a mistake shows as checks that never report.

## Definition of done

- [x] `actionlint` reports nothing on `ci.yml` — verify: auto
- [x] `ci.yml` has no `push` trigger, and the job and matrix are unchanged — verify: auto
- [x] While the pull request is a draft, the job does not run — verify: auto
- [x] Marked ready for review, the pull request runs `ci (22)` and `ci (24)`, and both pass — verify: auto

## Evidence — 2026-12-03

- `actionlint 1.7.12` on `ci.yml`: no output. No `${{ }}` inside a `run:` block.
- The diff touches the header comment, `on:`, a new `concurrency:` and `permissions:`, and two
  lines of the job (`if:`, `timeout-minutes:`). The steps and `matrix.node-version: [22, 24]` are
  unchanged, so the checks are still named `ci (22)` and `ci (24)`.
- Draft: #105 was opened as a draft. Run 47121081652 (`pull_request`) completed with its one job,
  `ci`, skipped in 0 s; the matrix is not expanded for a skipped job, so `ci (22)` and `ci (24)`
  stayed expected, and a draft cannot be merged anyway.
- Ready: once #105 was marked ready for review, a `pull_request` run on ed54304 ran `ci (22)` and
  `ci (24)`, and both passed.

## Audit — 2026-12-03

**Verdict:** GO

### Checks
- [x] Tests pass in both required CI jobs; see local test limitation below
- [x] Machine-verifiable DoD items (`verify: auto`) complete
- [x] Rules respected (file/fn size, params, coverage as defined in default-rules.md)
- [x] Documentation aligned

### Notes
This audit applies to the current working tree at HEAD `2074bb0`; the issue declares no implementation branch.

`actionlint` passed on `.github/workflows/ci.yml`. The workflow retains the job, matrix, and steps while adding the requested triggers, draft condition, concurrency, timeout, and permissions. The recorded draft run was skipped; the supplied GitHub evidence shows a successful run after the PR was marked ready and both required checks passing on PR #105.

The local full suite had one timeout: 1,516 tests passed and one failed in `tests/commands/skill-pointers.test.ts:160`. That file passed all 17 tests when rerun separately. Both required CI jobs passed; the local timeout is recorded here as a verification limitation.
