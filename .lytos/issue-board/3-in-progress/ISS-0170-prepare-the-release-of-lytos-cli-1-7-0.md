---
id: ISS-0170
title: Prepare the release of lytos-cli 1.7.0
type: chore
priority: P1-high
effort: S
complexity: light
skill: ""
skills_aux: []
status: 3-in-progress
branch: chore/ISS-0170-release-lytos-cli-1-7-0
depends: [ISS-0163, ISS-0164, ISS-0165, ISS-0166, ISS-0167, ISS-0168, ISS-0169]
related: [ISS-0162]
created: 2026-11-20
schema_version: 2
risk: medium
updated: 2026-12-03
ai_reviewer:
  model: gpt-6.1-terra
  session: "codex:01a23c43-40c0-70e1-a1ab-6dfadc41d567"
  prompt_ref: skills/code-review/SKILL.md
---
# ISS-0170 — Prepare the release of lytos-cli 1.7.0

## Context

The release card of 1.7, like ISS-0160 for 1.6: the version bump, the README and release notes consolidated, and the check of the tarball. The tag and the publication are done from `main` through the release workflow, never by hand.

## Proposed solution

Bump to 1.7.0 in `package.json` and the lockfile; consolidate the README (EN and FR) on the new fields and commands; write the release notes for the GitHub release; check the tarball contents.

## Ready

- **Scope** — the version, the docs, the notes.
- **Out of scope** — new features.
- **Solution** — a release commit with nothing beyond the bump and the docs.
- `risk: medium`.

## Definition of done

- [x] The version is 1.7.0 and `npm pack --dry-run` lists only `dist/` and the files npm imposes — verify: auto
- [ ] The independent review of the release branch has been run and its findings addressed — verify: reviewer:security-review
- [ ] The release commit carries nothing beyond the bump, the docs and this card — verify: reviewer:over-engineering

## Audit — 2026-12-03

**Verdict:** NO_GO

### Checks
- [ ] Tests pass
- [ ] Machine-verifiable DoD items (`verify: auto`) complete
- [ ] Rules respected (file/fn size, params, coverage as defined in default-rules.md)
- [ ] Documentation aligned

### Notes

[CRITICAL] `.lytos/issue-board/4-review/ISS-0170-prepare-the-release-of-lytos-cli-1-7-0.md:11`  
The declared branch does not contain commit `323050d`, and the packet states that no repository ref contains every exported commit. The submitted work therefore cannot be tested as exported.

[WARNING] `README.md:86` and `docs/fr/README.md:80`  
The command summaries say `--verdict` is refused whenever reviewer independence falls below the required level. The detailed sections say the default at medium risk is to record and flag the verdict; refusal applies at high risk pending a countersignature. The summaries need to reflect that distinction.

[WARNING] `tests/method/conventions.test.ts:166`  
The release commit changes a test file, although the reviewer DoD limits it to the version bump, documentation and the card. The test changes support the documentation, but they are outside the stated release-commit scope.

The diff shows version `1.7.0` in `package.json` and both lockfile locations. No checks, including `npm pack --dry-run`, were run because there is no ref containing the exported work. The supplied `.review-evidence/ISS-0170.prs.json` reports successful Node 22 and 24 CI checks for PR #79, but it does not prove the tarball contents or validate the complete exported commit set. The requested GitHub release notes and whether prior independent-review findings were addressed could not be verified from the supplied evidence.

### To fix before next review
- [ ] Make all exported issue commits reachable from one auditable ref and update the fiche’s `branch:` field to identify it.
- [ ] Correct the English and French `lyt review` summaries to describe the risk-dependent default behavior.
- [ ] Reconcile the test-file changes with the release-commit scope stated in the reviewer DoD.
- [ ] Provide the release notes and evidence that independent-review findings were addressed, then rerun the required gates, including the tarball check, against the auditable ref.
