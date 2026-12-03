# CLAUDE.md

This project uses **Lytos** — a human-first method for working with AI agents.

This is the CLI tool for Lytos. It is built using Lytos itself.

## First session

Read these files to understand the project:
1. .lytos/manifest.md — what this CLI is, why it exists, stack, principles
2. .lytos/LYTOS.md — the method itself (how manifest, memory, skills, rules, issues work together)

## Every session

Read in order:
1. .lytos/manifest.md — project constitution
2. .lytos/memory/MEMORY.md — accumulated knowledge (then load relevant cortex/ sections)
3. .lytos/rules/default-rules.md — quality criteria
4. .lytos/rules/cli-rules.md — CLI-specific rules

## Task skills
<!-- lytos:task-skills -->

Task skills live in `.lytos/skills/<name>/SKILL.md`. Do not assume your tool loads that folder on its own: read them yourself, on a small task too.

- Read the `SKILL.md` of every skill the issue names, in `skill` or `skills_aux`
- List `.lytos/skills/`, read the frontmatter of each `SKILL.md`, then read in full every other skill whose `description` matches the task

Claude Code also lists them as `lytos-<name>`, through the pointers in `.claude/skills/`. A pointer holds no instructions: read the file it names.

## To work on a task

5. .lytos/issue-board/BOARD.md — current board state
6. .lytos/sprint.md — current sprint
7. .lytos/skills/session-start.md — full start and end-of-task procedure

## Key info

- Source code is in `src/` (TypeScript)
- Tests are in `tests/`
- The CLI entry point is `src/cli.ts`
- Each command is a separate file in `src/commands/`
- Published on npm as `lytos-cli`

## Rules

- The YAML frontmatter of issues is the source of truth
- Don't interpret silently — ask if an instruction is ambiguous
- At end of task: update frontmatter, move the issue file, update BOARD.md
- Every commit references its issue: `Refs: ISS-XXXX`

## Cloud / mobile sessions (Claude Code web)

A session launched from the cloud or mobile works on **a single auto-named branch** (`claude/<slug>-<id>`) — its unit of work is the session, not the issue. That is incompatible with "one branch per issue". In this mode:

- keep **one commit per issue** with a `Refs: ISS-XXXX` trailer;
- **move the issues on the board** and keep their `status` in sync as usual;
- at the end, the human **lands the branch as one sprint PR** (a deliberate exception) **or** splits it back into one PR per issue;
- do not invent `type/ISS-XXXX` branches that the platform prevents you from creating — accept the single branch and document it.
