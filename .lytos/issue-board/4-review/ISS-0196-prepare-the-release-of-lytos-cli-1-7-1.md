---
id: ISS-0196
title: Prepare the release of lytos-cli 1.7.1
type: chore
priority: P0-critical
effort: XS
complexity: light
domain: [release, packaging]
skill: deployment
skills_aux: []
status: 4-review
depends: [ISS-0194]
created: 2026-12-02
schema_version: 2
risk: medium
assignee: fredericgalline
updated: 2026-12-03
started_at: 2026-12-02
ai_reviewer:
  model: gpt-6.1-terra
  session: "codex:01a23c49-8f6e-7a71-be0e-a76e4f723d9a"
  prompt_ref: skills/code-review/SKILL.md
---
# ISS-0196 — Prepare the release of lytos-cli 1.7.1

## Context

`lytos-cli@1.7.0`, the version on npm today, ships without the `.gitignore` template (ISS-0194):
`lyt init` installs no `.lytos/.gitignore`, so a note dropped in `6-private-notes/` is ready to be
committed, and `lyt upgrade` never adds it. The fix is merged only once it reaches a published
version, and a version published to npm cannot be taken back, so the release is its own step.

## What to do

Bump to 1.7.1, and nothing else: no feature, no docs, no board change in this commit. The release
commit of 1.7.0 carried the bump, the docs and its card; this one carries the bump and its card.

The release itself is the maintainer's: pushing the tag `v1.7.1` runs `release.yml` (npm Trusted
Publishing, provenance, no stored token). That step is deliberately not done by an assistant.

## Relevant files

- `package.json`, `package-lock.json`

## Ready

- **Out of scope** — the tag and the publication; GitHub release notes (a draft is in the pull request);
  any other change shipped in the same version (the English-only pass and the docs ride along
  because they are merged, but are not part of this commit).
- **Solution** — `npm version 1.7.1 --no-git-tag-version`, so the version and the lockfile agree and
  no tag is created here.
- **Order matters**: this pull request must be merged **after** the fix of ISS-0194. Tagging a version
  that does not contain it would publish 1.7.1 with the same defect.

## Definition of done

- [x] `package.json` and `package-lock.json` both say 1.7.1 — verify: auto
- [ ] On the commit to be tagged, `npm pack --dry-run` lists `dist/method/gitignore.template` and only `dist/` and the files npm imposes — verify: auto
- [ ] The release commit carries nothing beyond the version bump and this card — verify: reviewer:over-engineering
- [ ] The tag `v1.7.1` is pushed by the maintainer, `release.yml` succeeds, and `npm view lytos-cli version` answers 1.7.1 with its provenance — verify: human
- [ ] From the published 1.7.1, `lyt init` in an empty repository creates `.lytos/.gitignore` and prints no warning — verify: human

## Audit — 2026-12-03

**Verdict:** GO_PENDING_HUMAN

### Checks
- [x] Tests pass: 73 test files, 1,517 tests.
- [x] Machine-verifiable DoD items (`verify: auto`) complete.
- [x] Rules respected (file/fn size, params, coverage as defined in default-rules.md).
- [x] Documentation aligned.

### Notes

This audit applies to the current working tree at `2074bb0`; the issue declares no implementation branch. The release commit `fca822a` contains only the version bump and the issue card, and the ISS-0194 fix precedes it.

Both package files report 1.7.1. A clean build and `npm pack --dry-run` include `dist/method/gitignore.template`; the only files outside `dist/` are `LICENSE`, `README.md`, and `package.json`. The locally present `v1.7.1` tag points to `cf97bca`; an isolated build and pack of that commit produced the same packaging result.

Build, typecheck, lint, formatting, and secrets scan passed. The release diff adds no production functions or dependencies. The online dependency audit, remote tag push, publication workflow, npm version and provenance could not be verified without network access.

### Awaiting human judgment
- [ ] The tag `v1.7.1` is pushed by the maintainer, `release.yml` succeeds, and `npm view lytos-cli version` answers 1.7.1 with its provenance — verify: human
- [ ] From the published 1.7.1, `lyt init` in an empty repository creates `.lytos/.gitignore` and prints no warning — verify: human
