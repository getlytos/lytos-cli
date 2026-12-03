---
id: ISS-0199
title: Make the README demo GIF lighter
type: chore
priority: P2-normal
effort: XS
complexity: light
domain: [docs]
skill: documentation
skills_aux: []
status: 4-review
depends: []
created: 2026-12-03
schema_version: 2
risk: low
assignee: fredericgalline
updated: 2026-12-03
started_at: 2026-12-03
ai_reviewer:
  model: gpt-6.1-terra
  session: "codex:01a23c3d-a2a4-76b3-9347-4f921f887570"
  prompt_ref: skills/code-review/SKILL.md
---
# ISS-0199 — Make the README demo GIF lighter

## Context

The demo at the top of the README, `docs/screenshots/lytos.gif`, weighs 6.2 MB. It is a
1920×1080 screen recording at about 30 frames per second: 1,249 frames over 41.7 s. It is the
first thing the repository page loads, and the French README shows it too.

## What to do

Re-encode the same recording with gifsicle, keeping its content and its duration, and replace the
file. The READMEs keep the same path, so their markup does not change.

Measured on this GIF (gifsicle 1.99, every variant re-encoded from the full frames, no lossy
option; sizes in decimal MB, the original being 6.22 MB):

| Width | Frames kept | Size |
|---|---|---|
| 1920 | all | 6.02 MB |
| 1920 | 1 in 2 | 4.90 MB |
| 1920 | 1 in 3 | 4.38 MB |
| 1440 | 1 in 3 | 3.40 MB |
| 1280 | 1 in 3 | 2.99 MB |

Two things that look like they should help make this GIF larger: `--lossy` (120 gave 14.6 MB at
1440 wide) and a smaller palette (48 colours gave 12.1 MB at 1920). The source has 153 colours and changes a little
at every frame; the noise those options add defeats the reuse of unchanged pixels from one frame
to the next.

## Relevant files

- `docs/screenshots/lytos.gif`
- `README.md` and `docs/fr/README.md` reference it (unchanged)

## Ready

- **Out of scope** — re-recording the demo; another format (an animated WebP or a video would be
  several times smaller, but needs another tool and a decision on where each renders); the other
  screenshots.
- **Solution** — full frames (`gifsicle -U`), one frame in three with a 10 cs delay (the same
  41.7 s), 1280 wide (`--resize-method lanczos3`), `-O3`.

## Definition of done

- [x] The GIF is at most half its former size and lasts the same 41.7 s (±1 s) — verify: auto
- [x] The text of the terminal and of the chat panel stays readable at full size — verify: reviewer
- [x] CI passes on the pull request — verify: auto
- [x] The demo still reads well at the top of the README on GitHub — verify: human:product-intent

## Evidence — 2026-12-03

- Size: 6,219,276 bytes before, 2,993,627 after (48 %). `gifsicle --info`: 1280×720, 402 frames
  (gifsicle merges identical consecutive frames and adds up their delays), 4,170 cs in total
  against 4,167 cs for the original.
- Readability: a frame of the new file (`lyt board` in the terminal, the agent's steps in the
  chat panel) was compared by eye with the original. The board, the issue ids in grey and the
  chat text read at full size; they are softer than in the 1920 original.
- The full frames gifsicle rebuilds from the original (`-U`) are pixel-identical to it (0
  differing pixels on frame 900), so the frames kept are the original's.
- CI: `ci (22)` and `ci (24)` passed on #104, merged as cf97bca. `raw.githubusercontent.com` then
  served the 2,993,627-byte file from `main`.
- Human item: the maintainer approved the lighter demo on 2026-12-03, after the merge.

## Audit — 2026-12-03

**Verdict:** GO

### Checks
- [ ] Tests pass (not run independently; the issue records passing CI on Node 22 and 24)
- [x] Machine-verifiable DoD items (`verify: auto`) complete
- [x] Rules respected (file/fn size, params, coverage as defined in default-rules.md)
- [x] Documentation aligned

### Notes
This audit applies to the current working tree, including HEAD at `2074bb0`; ISS-0199 declares no implementation branch. The recorded CI result and maintainer approval were not independently checked against GitHub because external access was prohibited.

`docs/screenshots/lytos.gif` is 2,993,627 bytes, below half the previous 6,219,276 bytes, and its frame delays total 41.70 seconds. In the inspected full-size frame, terminal and chat text remained readable. Both READMEs retain the correct image path. No production code was changed.
