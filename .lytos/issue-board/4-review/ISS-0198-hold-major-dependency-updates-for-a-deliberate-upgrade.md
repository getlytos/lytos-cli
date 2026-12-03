---
id: ISS-0198
title: Hold major dependency updates for a deliberate upgrade
type: chore
priority: P2-normal
effort: XS
complexity: light
domain: [ci]
skill: deployment
skills_aux: []
status: 4-review
depends: []
created: 2026-12-02
schema_version: 2
risk: low
assignee: fredericgalline
updated: 2026-12-03
started_at: 2026-12-02
ai_reviewer:
  model: gpt-6.1-terra
  session: "codex:01a23c4c-1165-7ae1-830d-f7877838df4b"
  prompt_ref: skills/code-review/SKILL.md
---
# ISS-0198 — Hold major dependency updates for a deliberate upgrade

## Context

Dependabot opens one grouped npm pull request a month (ISS-0193). The first run mixed majors
and minors in the same group: the development group (#96) wanted `eslint` 10, `vitest` 5,
`@types/node` 26 and `typescript` 7 together, and failed on `npm ci` because `typescript-eslint`
does not support TypeScript 7. A separate pull request (#95) takes `commander` to 15, which
raises its Node floor to 22.12 while `engines` still says `>=22.0.0`.

Neither is a bug to fix on a Dependabot branch. Each is a decision about what the CLI promises
(Node floor, supported toolchain), and each grouped run costs a full CI matrix.

## What to do

Keep the monthly grouping, but let it carry minor and patch updates only, and stop Dependabot
from opening version-update pull requests for majors. Majors are read by hand (`npm outdated`)
and taken one at a time, with their own issue. The `github-actions` ecosystem is unchanged:
for actions pinned by commit, a major is the normal kind of update.

Security updates are separate and keep working: GitHub documents that ignoring a semver level
applies to version updates only.

## Relevant files

- `.github/dependabot.yml`

## Ready

- **Out of scope** — taking any of the majors (commander 15, TypeScript 7, ESLint 10, vitest 5, `@types/node`); the `github-actions` block; the schedule.
- **Solution** — `update-types: [minor, patch]` on both npm groups, plus an `ignore` entry for `version-update:semver-major`.

## Definition of done

- [x] Only the npm block of `dependabot.yml` changes; the `github-actions` block is untouched — verify: reviewer
- [x] CI passes on the pull request — verify: auto
- [ ] The policy (majors by hand, minors and patches grouped) is the one the maintainer wants — verify: human:product-intent

## Evidence — 2026-12-03

- CI: `ci (22)` and `ci (24)` passed on #102, merged as 18dbcda.
- First run under the policy: Dependabot closed #95 (commander 15) and #96 (the development group
  with TypeScript 7) once #102 landed, and opened #103 with minor and patch updates only
  (`@eslint/js`, `@types/node`, `prettier`, `typescript-eslint`). Its CI failed on `format:check`:
  prettier 3.10 lays out short union types on one line. Three files were reformatted on its branch,
  then it passed and was merged as fe051f3.

## Audit — 2026-12-03

**Verdict:** GO_PENDING_HUMAN

### Checks
- [x] Tests pass: 1,517 tests across 73 files
- [x] Machine-verifiable DoD items (`verify: auto`) complete
- [x] Rules respected (file/fn size, params, coverage as defined in default-rules.md)
- [x] Documentation aligned

### Notes
This audit applies to the current working tree at HEAD `2074bb0`; the issue declares no implementation branch.

`.github/dependabot.yml:19`–`39` restricts both npm groups to minor and patch updates and ignores major version updates. The implementation commit leaves the `github-actions` block unchanged. The source changes in the supplied diff are formatting only, and `format:check` passes.

The captured PR evidence reports successful `ci (22)` and `ci (24)` checks for PR #102, whose merge commit is `18dbcda`. Coverage was not measured separately; the change adds no production functions.

### Awaiting human judgment
- [ ] The policy (majors by hand, minors and patches grouped) is the one the maintainer wants — verify: human:product-intent
