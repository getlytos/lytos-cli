---
id: ISS-0152
title: "Drop end-of-life Node 20: CI matrix 22/24, engines >=22"
type: fix
priority: P1-high
effort: XS
complexity: light
domain: [devops, security]
skill: ""
skills_aux: []
status: 3-in-progress
branch: fix/ISS-0152-drop-node-20
depends: []
created: 2026-10-29
updated: 2026-12-03
ai_reviewer:
  model: gpt-6.1-terra
  session: "codex:01a23c48-cab5-7be0-b94f-9362ed727e56"
  prompt_ref: skills/code-review/SKILL.md
schema_version: 2
---
# ISS-0152 — Drop end-of-life Node 20: CI matrix 22/24, engines >=22

## Context

Node.js security release of 2026-10-21: CVE-2026-111497 ("Node2Shell", Brotli decoder out-of-bounds write, remote code execution; on CISA KEV since 2026-10-27) plus nine other CVEs. Fixed in 22.23.4, 24.22.1 and 26.12.1. Node 20 and older are end of life and get no fix.

## Change

- CI matrix: Node 20, 22 → 22, 24.
- `engines.node`: `>=20.0.0` → `>=22.0.0` (package.json and package-lock.json). Users still on Node 20 get an engine warning on install.
- Manifest and stack docs: Node.js 22+.

## Checklist

- [x] Version bump, `actionlint` clean on the modified workflows
- [ ] CI green

## Audit — 2026-12-03

**Verdict:** NO_GO

### Checks
- [x] Tests pass: 409 tests passed locally.
- [ ] Machine-verifiable DoD items (`verify: auto`) complete
- [ ] Rules respected (file/fn size, params, coverage as defined in default-rules.md)
- [x] Documentation aligned

### Notes
The diff was not scoped to this issue by `Refs: ISS-0152`; it falls back to the branch diff. The requested CI matrix, engine declarations, manifest and stack documentation are aligned.

The collected evidence for PR #55 reports successful CI checks on Node 22 and 24. `actionlint` passed locally. The local test run used Node 26 and dependencies from the audit workspace rather than the branch’s locked installation. Lint and typecheck passed; the local format check reported three existing source files with formatting differences, so that result is not sufficient to contradict the recorded CI success. Coverage was not measured.

[WARNING] `.lytos/issue-board/4-review/ISS-0152-drop-node-20.md:32`  
The checklist marks a version bump complete, but `package.json:3` remains at 1.5.2, the same version as the branch’s parent. The checklist does not specify whether it means the package version or the Node requirement; the latter was raised to 22.

### To fix before next review
- [ ] Resolve the version-bump checklist item: bump the package version if that was intended, or clarify that it refers to the Node requirement.
