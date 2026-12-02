---
id: ISS-0193
title: Pin the workflow actions to commits and trim references to private repos
type: chore
priority: P1-high
effort: S
complexity: standard
domain: [ci, security]
skill: security
skills_aux: []
status: 4-review
depends: []
created: 2026-12-02
schema_version: 2
risk: medium
assignee: fredericgalline
updated: 2026-12-02
started_at: 2026-12-02
---
# ISS-0193 — Pin the workflow actions to commits and trim references to private repos

## Context — measured

A security audit of the `getlytos` organization on 2026-12-02 (settings, workflows, a full
`gitleaks` scan of every repo's history) found no leaked secret. It left three small, concrete
gaps in this repository:

1. **Mutable action references.** `ci.yml` and `release.yml` use `actions/checkout@v4` and
   `actions/setup-node@v4`. A tag can move; a commit cannot. `release.yml` is the workflow
   with the largest blast radius — it publishes to npm — so it is the one that must not
   depend on a tag somebody else can re-point.
2. **No automated update path for those pins.** The repo has Dependabot *security* updates
   but no `dependabot.yml`, so a pinned action would silently age.
3. **Public files that point at private things.** `ADR-0002` links to an ADR in the private
   `lytos-app` repository (a 404 for every reader outside the org), and one archived issue
   carries an absolute path from the maintainer's machine.

Product decision recorded the same day: only `lytos-cli`, `lytos-method` and `lytos-learn`
stay public. Nothing a stranger can read here should depend on, or leak from, the others.

## What to do

Pin every `uses:` to a full commit SHA (keeping the tag as a comment), add a grouped monthly
`dependabot.yml` for the `github-actions` and `npm` ecosystems, replace the dead private link
with plain text, and strip the local absolute path.

## Relevant files

- `.github/workflows/ci.yml`, `.github/workflows/release.yml`
- `.github/dependabot.yml` (new)
- `.lytos/adr/ADR-0002-board-md-derived-artifact.md`
- `.lytos/issue-board/archive/2026-Q2/ISS-0016-clarify-method-structure.md`

## Ready

- **Out of scope** — changing what the workflows do (triggers, matrix, gates); bumping action
  major versions; the npm publishing flow (Trusted Publishing is already in place).
- **Solution** — pin to the commit each `v4` tag points at today, so behavior is identical;
  Dependabot proposes later bumps as one grouped monthly PR (the Actions-minutes budget rule).
- `risk: medium` — the release workflow is touched; the DoD carries a machine-verifiable item.

## Definition of done

- [x] Every `uses:` in `.github/workflows/*.yml` is a 40-character commit SHA followed by a `# vN` comment — verify: auto
- [ ] `.github/dependabot.yml` exists, covers `github-actions` and `npm`, runs monthly and groups updates — verify: human
- [x] No file under `.lytos/` links to the private `lytos-app` repository — verify: auto
- [x] No tracked file contains the maintainer's absolute home path (grep on the account name) — verify: auto
- [x] `npm run format:check`, `lint`, `typecheck`, `secrets:scan`, `build` and `test` pass — verify: auto
- [ ] The CI check passes on the pull request with the pinned actions — verify: auto
