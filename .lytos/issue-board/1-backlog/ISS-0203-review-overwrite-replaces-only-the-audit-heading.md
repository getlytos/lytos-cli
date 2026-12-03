---
id: ISS-0203
title: lyt review --overwrite replaces only the heading of the old audit
type: fix
priority: P1-high
effort: S
complexity: standard
domain: [cli, review]
skill: code-structure
skills_aux: [testing]
status: 1-backlog
depends: []
created: 2026-12-03
schema_version: 2
risk: medium
---
# ISS-0203 — `lyt review --overwrite` replaces only the heading of the old audit

## Context

Found on 2026-12-03 while preparing a cross-model review of every card in `4-review/`.

`lyt review <id> --accept <file>` refuses a card that already carries an `## Audit — <date>`
block, and says to re-run with `--overwrite`. With `--overwrite`, `applyAudit`
(`src/lib/review.ts`) replaces the old block with:

```ts
/\n*##\s+Audit\s+—\s+\d{4}-\d{2}-\d{2}[\s\S]*?(?=\n##\s+(?!Audit\s+—)|$)/m
```

Under the `m` flag, `$` matches at the end of every line, so the lazy `[\s\S]*?` stops at the end
of the heading line. Only `## Audit — <date>` is replaced. The old block's body, its
`**Verdict:**` line included, stays below the new block. Reproduced with Node on a card holding a
NO_GO audit and a new GO block: the result holds the new GO block, then the old
`**Verdict:** NO_GO`, its checks and its notes, now without a heading.

So a re-audit through the CLI leaves a card whose text contradicts its new verdict, and whatever
reads "the" verdict from the body can pick the stale one.

There is also no CLI way to add a second audit while keeping the first: without `--overwrite`
the command refuses. Yet `applyAudit` can append, and several cards already hold three stacked
audits (ISS-0107, ISS-0114, ISS-0115, ISS-0124, ISS-0191). Those dated audits are the evidence of
the review loop; replacing them loses it.

## What to do

1. Make `--overwrite` replace the whole audit section: every consecutive `## Audit — …` block, up
   to the next heading that is not an audit, or the true end of the file (not `$` under `m`).
2. Give a re-audit a way to keep history: append the new dated block after the earlier ones, as an
   explicit choice (the guard exists so nobody stacks audits by accident). Settle at the start
   whether that is a new flag or the default of a re-audit.
3. Decide which block is "the" verdict when several are stacked (the last one, by date), and make
   `lyt review` (list) and `lyt report` read that one.

## Relevant files

- `src/lib/review.ts` (`applyAudit`, `hasExistingAudit`)
- `src/commands/review.ts` (the guard and the flags)
- `tests/` for review accept

## Ready

- **Out of scope** — the audit prompt; the verdict rules; `--verdict`.
- **Solution** — to settle between a flag and a default for appending (step 2); steps 1 and 3 are
  fixes.
- `risk: medium` — the review record is the evidence a card is closed on.

## Definition of done

- [ ] `--overwrite` on a card with one audit leaves exactly one audit block, the new one, and no earlier verdict line — verify: auto
- [ ] `--overwrite` on a card with three stacked audits leaves exactly one, and keeps the sections that follow them — verify: auto
- [ ] A re-audit can add a dated block after the earlier ones without removing them — verify: auto
- [ ] With stacked audits, `lyt review` and `lyt report` show the verdict of the latest block — verify: auto
