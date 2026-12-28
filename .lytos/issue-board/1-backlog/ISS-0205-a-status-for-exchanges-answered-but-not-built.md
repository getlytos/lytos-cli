---
id: ISS-0205
title: "Add a design exchange status for entries answered but not yet built"
type: feat
priority: P2-normal
effort: S
complexity: standard
domain: [cli, design]
skill: code-structure
skills_aux: [testing]
status: 1-backlog
branch: ""
depends: []
related: [ISS-0169]
created: 2026-12-28
updated: 2026-12-28
schema_version: 2
risk: low
---

# ISS-0205 — Add a design exchange status for entries answered but not yet built

## Context

A design exchange is `open` until it is answered, then `resolved` (ADR-0009 §4). An answer often
asks the code to do something: the question is settled, the work is not. With two statuses, either
the entry stays `open` and hides the real questions, or it is `resolved` and the work to do leaves
the index.

Field case in a private project: its team added an unofficial "to implement" status on a large
share of the entries. `lyt exchanges` reports each of them as malformed and leaves them out of the
index.

## Proposed solution

Add one status, `to-implement`: answered, waiting to be built. `lyt exchanges` lists those entries
apart from the open ones (and `--json` gives them their own key), so both lists stay short and true.
The entry becomes `resolved` once built.

Kept the simplest option that passes the robustness floor: one more value in a closed list. A link
from each entry to a card was set aside, because it asks for a card before the work is planned.

## Ready

- **Scope** — the status, its listing, the exchange guide.
- **Constraints** — existing `open` and `resolved` entries read as before; the `open` key of
  `--json` keeps its meaning.
- **Out of scope** — reading other unofficial statuses as aliases; rewriting anyone's entries;
  linking entries to cards.
- **Solution** — one value added to the closed list.
- `risk: low`.

## Definition of done

- [ ] An entry with `status: to-implement` is accepted, not reported as malformed — verify: auto
- [ ] `lyt exchanges` lists it apart from the open entries, in text and in `--json` — verify: auto
- [ ] `open` and `resolved` entries behave as before — verify: auto
- [ ] The shipped exchange guide says when to use each of the three statuses — verify: reviewer

## Relevant files

- `src/lib/exchanges.ts` (`EXCHANGE_STATUSES`), `src/lib/exchanges-scan.ts`
- `src/commands/exchanges.ts`
- `method/design/exchanges/README.md`
