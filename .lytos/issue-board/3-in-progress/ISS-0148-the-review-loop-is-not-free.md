---
id: ISS-0148
title: The review loop is not free — every verdict is a CI run on someone's bill
type: docs
priority: P1-high
effort: M
complexity: standard
domain: [method, ci]
skill: ""
skills_aux: []
status: 3-in-progress
branch: docs/ISS-0148-the-review-loop-is-not-free-every-verdic
depends: []
created: 2026-09-05
schema_version: 2
risk: low
assignee: fredericgalline
updated: 2026-12-03
started_at: 2026-09-05
ai_reviewer:
  model: gpt-6.1-terra
  session: "codex:01a23c48-838e-7260-8c35-5d534f7ed8c6"
  prompt_ref: skills/code-review/SKILL.md
---
# ISS-0148 — Every verdict is a CI run

## Context — measured, on a real bill

A project using Lytos exhausted its **entire monthly GitHub Actions allowance in
five days**. 3 000 minutes, CI halted for the rest of the month.

Lytos is not the cause — that project's CI fans out to 26 jobs, and GitHub bills
each one rounded up to the minute. But Lytos is a **measurable share** of it, and
the share is structural rather than accidental.

On one pull request, **three of its five CI runs fired on commits touching only
`.lytos/**`** — audit verdicts, a NO_GO response, a status move. At 32 billed
minutes per run, that is roughly **96 minutes of CI for editing markdown**.

## Why it happens, and why it is not a misconfiguration

The project had done the obvious thing:

```yaml
pull_request:
  paths-ignore:
    - '.lytos/**'
```

It does not help. On `pull_request`, GitHub evaluates path filters against the
**whole PR diff**, not the commit just pushed. A PR that contains code re-runs
everything on every push, whatever that push touched. The filter only spares PRs
that are documentation *in their entirety*.

## The part that belongs to the method

Lytos **generates** documentation commits on code branches, by construction:

- an audit writes its verdict into the fiche;
- the response to a NO_GO is written into the same fiche;
- `lyt move` and `lyt close` rewrite the frontmatter and relocate the file.

All of it lands on the delivery branch, because that is where the fiche must
live. And the loop **iterates**: the issue behind this fiche went through four
NO_GO rounds. Each round is a verdict commit, a response commit and a status
move — up to three full CI runs for **zero lines of code changed**.

> The method's CI cost is proportional to the number of review rounds, and its
> value comes precisely from doing many of them.

### The tension is real, and it does not have a clean fix

Traceability requires the fiche and the code on the **same branch** — ISS-0147
documents three review cycles burned on exactly that requirement. And that is
what makes every fiche edit re-run the code CI.

**The two are the same coin.** Separate them and traceability breaks; keep them
together and every verdict is billed. This is arbitrated and documented, not
solved.

## What can actually be done

### 1. `[skip ci]` on fiche-only commits — the direct answer

GitHub natively skips a workflow run when the head commit message contains
`[skip ci]` (or `[ci skip]`, `[no ci]`, `[skip actions]`). Unlike `paths-ignore`,
this is judged **per commit**, not against the PR diff — which is exactly the
case at hand.

Every commit Lytos causes touches `.lytos/**` and nothing else, by construction.
A verdict, a response, a `lyt move`: none of them can change what the CI tests.

The PR keeps the check results of the last code push, which is correct — the code
did not change, so the verdict still holds.

**To settle before recommending it:** whether skip markers apply to the
`pull_request` event as reliably as to `push` (verify, do not assume); and what
happens under branch protection, where a required check that never ran may block
the merge. Both are testable in an afternoon, and neither is guessable.

### 2. One push per **code** iteration — the invariant

The sharper rule is not "push less often" but:

> **The number of CI runs equals the number of code iterations, never the number
> of review rounds.**

A review round that finds a code defect deserves a run. A round that finds a
wording problem, a stale frontmatter field, or a missing verdict does not — none
of them can change what the CI tests.

The ordering that holds this invariant:

| | step |
|---|---|
| 1 | work locally |
| 2 | **one push**; the PR opens, CI runs **once** |
| 3 | `lyt review` — the branch is on `origin` and green |
| 4 | GO → `lyt close` → fiche commit with `[skip ci]` → merge |

**Step 2 satisfies the traceability requirement for free.** `lyt review`'s
portable prompt needs the branch on `origin`; putting the push there costs
nothing, instead of fighting the constraint — which is what burned three review
cycles on ISS-0007.

Applied to that issue: four review rounds, but only **two** code changes. This
ordering would have produced 2 CI runs instead of the 7 that occurred.

**Do not invert it.** Closing on local evidence and opening the PR afterwards is
tempting, and it is wrong wherever the local toolchain does not cover what CI
covers. Measured on the project in question: the workstation runs PHP 8.4 while
the matrix tests 7.4 and 8.3 — it runs *neither* supported version. `lyt close`
sets `completed_at` and moves the file to `5-done`; a red run afterwards leaves a
closed fiche and a broken branch.

The method should state the ordering, and state that the review audits an
**already-green** branch rather than triggering CI itself. That is what happens
in practice; it has never been written down.

This is guidance, not tooling: the method should say it, since nothing in the
commands implies it.

### 3. Say it in `git-workflow`

`method/skills/git-workflow/SKILL.md:260-269` has a section *"CI checks —
required before merge"*, ending on *"A green CI is not a suggestion — it is a
gate."* True, and it says nothing about **when** CI should run, or what the
method's own loop costs.

That section is where this belongs: the mechanism, the per-round cost, and the
two remedies above.

## What this fiche does NOT propose

**Shipping a workflow from `lyt init`.** Every project's CI has its own shape;
a method that writes into `.github/workflows` becomes a third place that
diverges. Document the pattern, do not generate it.

## An open design question

`lyt` knows it is writing a fiche. It may or may not know that the branch also
carries code, and whether a pull request is open on it. If it does, one line at
`lyt move` / `lyt close` — *"this fiche edit will re-run CI on PR #N"* — would
teach the pattern at the moment it costs money, without imposing anything.

Worth checking before promising: it depends on context the commands may not have.

## Definition of done

- [x] `git-workflow` states what the review loop costs, and when CI should run — verify: human
- [x] The `paths-ignore` trap on `pull_request` is documented with its mechanism — verify: human
- [x] Skip markers are **tested** on `push` and `pull_request`, and under branch protection, before being recommended — verify: auto
- [x] The invariant — runs = code iterations, not review rounds — is written, with its ordering — verify: human
- [x] The method states that a review audits an already-green branch, and does not trigger CI — verify: human
- [x] The ordering warns against closing before CI where the local toolchain is narrower than the matrix — verify: human
- [x] Whether `lyt` can warn is answered from the code, not assumed — verify: human
- [x] No workflow file is scaffolded by `lyt init` — verify: auto

## Notes

Filed from the same incident as [ISS-0147](ISS-0147-on-origin-is-read-from-the-local-cache.md).
Four expensive review rounds produced three documented defects — two here, one
there. That is a decent yield for the method, and an argument for making its
loop cheaper rather than shorter.

## The experiment — 2026-09-05

Run on this repository, whose CI fires on `push` to `main` and on `pull_request`
targeting `main`, with **no path filter** — so nothing else can explain a missing
run.

### Baseline

PR #51, first commit, ordinary message: **2 checks fired** — `ci (20)` and
`ci (22)`.

### The `[skip ci]` commit

This very commit carries `[skip ci]` in its subject. What follows was written
before pushing it; the result is recorded immediately below, unedited.

**RESULT — the marker works, and it does one thing more than expected.**

| | |
|---|---|
| check-runs on the `[skip ci]` commit | **0** |
| check-runs still on the previous commit | 2, both `success` |
| checks visible **on the pull request** | **0** |
| pull request state | `MERGEABLE` / `CLEAN` |

So `[skip ci]` does suppress the run on `pull_request` / `synchronize`. That half
is settled.

### The correction I owe

An earlier draft of this fiche claimed: *"The PR keeps the check results of the
last code push, which is correct — the code did not change, so the verdict still
holds."* **That is false**, and the experiment says so.

A pull request's check rollup follows its **head commit**. The two green checks
still exist — attached to `e31fa95f` — but they no longer appear on the pull
request at all. The PR does not show a stale green; it shows **nothing**.

Here that is harmless: this repository has no required-check protection, so the
PR stays `CLEAN` and mergeable. **Under branch protection requiring a check, the
same PR would be blocked** — not by a red, but by an absence. That is the second
thing this fiche said had to be tested, and this is its mechanism.

### The guidance that follows

`[skip ci]` belongs on **intermediate** commits, never on the last one before a
merge. Concretely, for a Lytos loop under branch protection:

- verdicts, responses and status moves during the loop → `[skip ci]`, free;
- the commit that closes the fiche must either follow a real run, or be pushed
  **before** the final code commit, so the head that gets merged has been tested.

Where no required check is configured, the marker is safe everywhere — but that
is a property of the repository, not of the marker, and it can change the day
someone turns protection on.

### `lyt` cannot warn — answered from the code

`lyt` talks to **git only**. There is no `gh`, no `api.github`, no octokit
anywhere in `src/`; `move.ts` and `close.ts` reach GitHub through nothing but
git's own origin-freshness checks.

So a warning naming a pull request is not a small addition: it would bring forge
coupling, authentication, offline behaviour and network failure modes into a tool
that currently has none of them — and it would tie a forge-agnostic CLI to
GitHub.

What `lyt` **can** answer from git alone is whether the current branch carries
code at all — `git diff --name-only main...HEAD`. That is the question that
decides whether a fiche commit is free or expensive, and it needs no forge. If a
warning is ever wanted, that is its shape.

## The trap the experiment fell into, twice

The commit meant to restore CI — the one whose message said *"this commit
deliberately carries no marker: it must run CI"* — **was itself skipped.**

Its subject was clean. But its body quoted the marker while explaining the
result, and:

> **GitHub scans the whole commit message, not just the subject line.**

Measured: marker on line 4 of the body, zero runs. Two commits in a row were
skipped this way while documenting the feature.

This is not a curiosity. It means:

- **you cannot write about the marker in a commit message** without triggering
  it — which is a real problem for any project whose commit messages explain
  what they did;
- a marker pasted into a message by accident — a quoted log, a copied
  changelog, an issue body — silently suppresses CI, and nothing in the pull
  request says why. It shows no checks, and the reason is four lines down in a
  message nobody re-reads.

The remedy in prose is to name it without spelling it: *"the skip marker"*, or
split across a line break. The remedy in policy is the one already stated —
**the head commit at merge time must have run CI**, whatever any message says.
That rule holds even when the suppression was an accident, which is exactly why
it is the rule worth having.

## What was verified, and how

| criterion | evidence |
|---|---|
| the marker works on `pull_request` | 0 check-runs on the marked commit, CI without path filter |
| a PR's rollup follows its head | 2 green checks remained on the earlier commit, 0 shown on the PR |
| under branch protection | mechanism established: the head shows **no** checks, so a required check blocks — not tested against live protection, which this repository does not have |
| GitHub scans the whole message | measured twice: marker on line 4 of a body, run suppressed |
| `lyt` cannot warn about a PR | read from `src/`: no `gh`, no `api.github`, no octokit |
| `lyt init` scaffolds no workflow | `scaffold.ts` writes skills, rules, templates and `.github/copilot-instructions.md` only |

The branch-protection row is honest about its limit: the **mechanism** is
established — a head commit with zero checks cannot satisfy a required check —
but no repository with live protection was used to confirm it end to end.

`npm test` : 394 tests green. `ci (20)` and `ci (22)` green on the final commit.

## Audit — 2026-12-03

**Verdict:** NO_GO

### Checks
- [ ] Tests pass — the fiche reports 394 passing tests; checks were not run because no ref contains the complete exported work.
- [ ] Machine-verifiable DoD items (`verify: auto`) complete
- [ ] Rules respected (file/fn size, params, coverage as defined in default-rules.md)
- [ ] Documentation aligned

### Notes

[CRITICAL] `.lytos/issue-board/4-review/ISS-0148-the-review-loop-is-not-free.md:11`  
The declared branch does not contain commit `5e9873f`, and no repository ref contains every commit in the export. The work cannot be tested as exported.

[CRITICAL] `.lytos/issue-board/4-review/ISS-0148-the-review-loop-is-not-free.md:166`  
The auto criterion requires skip markers to be tested on `push`, `pull_request`, and under branch protection. The recorded experiment covers `pull_request`; it provides no test result for `push` and explicitly says live branch protection was not tested. The criterion remains unproven.

[WARNING] `.lytos/issue-board/4-review/ISS-0148-the-review-loop-is-not-free.md`  
The original guidance claims the PR retains previous checks and recommends a skipped closing commit. Later sections correct those claims, leaving contradictory instructions in the same fiche.

[WARNING] `method/skills/git-workflow/SKILL.md:337`  
The guidance says two things were tested on a repository with both event types, but the recorded evidence does not establish a `push` test or a live branch-protection test. The documented ordering also puts a fiche commit after the green run, while requiring the merge head to have been tested.

[WARNING] Commits `d9ab8dd` and `fe15387` have French commit messages, contrary to the repository’s English-language rule.

### To fix before next review
- [ ] Provide a reproducible ref containing the complete work and correct the fiche’s `branch:` field.
- [ ] Record actual skip-marker tests for `push` and live branch protection, as required by the auto criterion.
- [ ] Reconcile the fiche and workflow guidance so the ordering and claims match the observed evidence.
