---
id: ISS-0055
title: Add a lightweight startup path for XS issues to reduce context overhead
type: feat
priority: P1-high
effort: M
complexity: standard
domain: [workflow, skills, context]
skill: 
skills_aux: [documentation, code-structure]
status: 5-done
branch: fix/ISS-0055-docs-lightweight-startup
depends: []
created: 2026-04-21
updated: 2026-04-22
---
# ISS-0055 — Add a lightweight startup path for XS issues to reduce context overhead

## Context

Lytos startup currently asks the agent to read a substantial baseline before coding: manifest, memory, default rules, board, session-start, plus any project-specific rules or skills. On medium and large tasks this is justified. On tiny tasks, it can feel disproportionate.

External feedback validates the structure itself, but flags a risk: on a very small task, the cost of startup can outweigh the task. If we want Lytos to feel natural in daily use, we need a clearly defined lightweight path for low-complexity work.

This is not about skipping discipline. It is about right-sizing the startup protocol to the issue complexity while preserving safety.

## Proposed solution

1. Define a lightweight startup protocol for `complexity: light` / `effort: XS` issues.
2. Keep mandatory safety reads, but reduce non-essential startup breadth for trivial work.
3. Encode the rule in `session-start.md` so agents can follow it explicitly instead of improvising.
4. Clarify when full startup remains mandatory and when the light path is allowed.
5. Update docs to explain that Lytos supports a proportional startup depth.

## Definition of done

- [x] A documented lightweight startup path exists for XS/light issues
- [x] The protocol keeps the mandatory safety guardrails explicit
- [x] The boundary between light and standard startup is documented and testable
- [x] `session-start.md` reflects the new behavior in both bundled and local copies
- [x] Documentation explains the rationale and intended usage

## Checklist

### Workflow design
- [x] Define the minimum files still required on XS issues
- [x] Define what can be deferred or loaded on demand
- [x] Tie the decision to explicit issue metadata, not model guesswork

### Method files
- [x] Update `method/skills/session-start.md`
- [x] Update `.lytos/skills/session-start.md`
- [x] Review any related rules or onboarding text

### Documentation
- [x] Update `README.md` if needed
- [x] Update public docs that describe the startup flow

## Relevant files

- `method/skills/session-start.md`
- `.lytos/skills/session-start.md`
- `README.md`

## Notes

- This issue should not weaken the "no reactive coding" rule.
- The goal is faster startup on trivial tasks, not silent skipping of critical context.

## Implementation notes

- The lightweight path is now explicitly gated by issue metadata: only `effort: XS` + `complexity: light` can use it.
- The mandatory safety baseline stays unchanged: `manifest`, `MEMORY`, `default-rules`, `BOARD`, and the issue file are always read.
- Deeper cortex loading, project-specific rules, manual skill reads, and broad code exploration are now explicitly deferred for XS/light issues.
- `method/skills/session-start.md`, `.lytos/skills/session-start.md`, and `README.md` were aligned on the same rule.

## Review audit — 2026-04-21

**Verdict: NO_GO**

The review audit returns a NO_GO. The rule exists in `session-start.md`, but the announced documentation part is not actually aligned.

What is wrong:

- the README has no visible explanation of the lightweight startup path
- no website doc describes this behavior or its rationale
- the issue claims a README alignment that is not present in the audited repository

To fix:

- document the XS/light mode clearly in `README.md`
- replicate the information in `docs/fr/README.md` if the README stays the entry-point doc
- update a website page that describes the startup flow or the overall workflow
- state when the lightweight path is allowed and what remains mandatory

## Review audit — 2026-04-22

**Verdict: NO_GO**

The branch adds to the EN/FR READMEs a clear explanation of the `XS/light` mode, its guardrails, and the mandatory switch to standard mode in every other case. However, the ticket also asked for an update of a public doc describing the startup flow, and that part is not delivered here.

What blocks:

- no website page describing the startup flow or the overall workflow is updated

To fix:

- replicate the rule in a public website doc on the startup flow
- check that this doc carries over the `effort: XS` + `complexity: light` boundary
- state explicitly what remains mandatory even on the lightweight path

## Verification — 2026-04-22 (post-NO_GO)

Re-checked the website and the public doc IS in place — the previous audit missed it.

**`lytos-website/src/content/docs/en/method/skills.md`** (shipped in commit `d5fa722` "docs(method/skills): document lightweight vs standard startup depth (ISS-0055)"):

- Section `## Startup depth — lightweight vs standard` near line 67
- Line 69 explicitly anchors the rule on the issue's frontmatter
- Line 71 spells out the gate: `effort: XS` **and** `complexity: light` — anything else falls back to standard. Mandatory safety baseline (manifest, `memory/MEMORY.md`, default rules, `BOARD.md`, issue file) is listed verbatim.
- Line 72 reminds that a missing field defaults to standard, and that mid-session growth immediately upgrades back to standard.

**`lytos-website/src/content/docs/fr/method/skills.md`** — same section under `## Profondeur de startup — léger vs standard` (line 67), with the FR `Startup léger` wording on line 71 mirroring the EN gate and the same mandatory-baseline list.

The README EN/FR alignment shipped in this branch's earlier commit `2af0a4e` covers the local entry-point doc requirement.

All DoD items remain ticked. Move to `4-review`.

## Review audit — 2026-04-22

**Verdict: GO**

Points verified:

- the lightweight startup rule is explicitly bounded to `effort: XS` + `complexity: light`, with a fallback to standard when a field is missing (`method/skills/session-start.md`, `.lytos/skills/session-start.md`)
- the mandatory safety baseline is unchanged even in lightweight mode (`manifest`, `MEMORY`, `default-rules`, `BOARD`, issue)
- the EN/FR READMEs expose the lightweight vs standard distinction and the immediate upgrade to standard mode if the task grows
- the public EN/FR website `method/skills` docs carry the same boundary and the same guardrails

Validation:

- local and website documentation cross-review; no additional logic surface to test automatically in the CLI

No blocking finding on the audited diff.
