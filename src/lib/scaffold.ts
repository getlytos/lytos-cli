/**
 * Scaffolding logic for `lytos init`.
 *
 * Creates the .lytos/ directory structure and all essential files.
 * Downloads skills, rules, and LYTOS.md from the Lytos GitHub repo.
 */

import { mkdirSync, writeFileSync, existsSync, readFileSync } from "fs";
import { join, dirname, relative } from "path";
import { fileURLToPath } from "url";
import {
  manifestTemplate,
  memoryTemplate,
  cortexTemplate,
  getCortexFiles,
  boardTemplate,
  claudeTemplate,
  codexTemplate,
  cursorRulesTemplate,
  copilotTemplate,
  geminiTemplate,
  windsurfTemplate,
} from "./templates.js";
import type { DetectedStack } from "./detect-stack.js";
import { installPreCommitHook } from "./hooks.js";
import { installMergeDriver } from "./merge-driver.js";
import {
  bundledName,
  DESIGN_EXCHANGES_FILES,
  QUALITY_LIBRARY_FILES,
} from "./method-files.js";
import { symlinkOnPath } from "./safe-write.js";
import { pointerWarnings } from "./pointer-warnings.js";
import { syncSkillPointers } from "./skill-pointers.js";
import { DEFAULT_DESIGN, type DesignChoice } from "./design.js";

const METHOD_DIR = join(dirname(fileURLToPath(import.meta.url)), "method");

// session-start is a Lytos bootstrap protocol, kept as a flat file at
// .lytos/skills/session-start.md and read at the start of every session.
const SESSION_SKILL = "session-start";

// Kanban folders that must always exist under issue-board/. Each one
// gets a .gitkeep on init and on upgrade so the structure is preserved
// even when a column is empty (and so .gitignore rules on private-notes
// have a real folder to apply to).
export const KANBAN_DIRS = [
  "0-icebox",
  "1-backlog",
  "2-sprint",
  "3-in-progress",
  "4-review",
  "5-done",
  "6-private-notes",
];

// Task skills follow the agentskills.io format: a folder containing a
// SKILL.md with `name` + `description` frontmatter. No tool is assumed to
// scan `.lytos/skills/`: the bridges and session-start order the agent to read
// them, and the Claude Code bridge also gets pointer skills (ISS-0191).
const TASK_SKILLS = [
  "code-review",
  "testing",
  "documentation",
  "git-workflow",
  "code-structure",
  "deployment",
  "security",
  "api-design",
  // The reference loop wrapper (ISS-0168): a skill plus the contract of what any wrapper must do
  "reference-loop",
];

const REMOTE_FILES = [
  { remote: `skills/${SESSION_SKILL}.md`, local: `skills/${SESSION_SKILL}.md` },
  ...TASK_SKILLS.map((s) => ({
    remote: `skills/${s}/SKILL.md`,
    local: `skills/${s}/SKILL.md`,
  })),
  { remote: "rules/default-rules.md", local: "rules/default-rules.md" },
  { remote: "rules/README.md", local: "rules/README.md" },
  { remote: "rules/team-and-loop.md", local: "rules/team-and-loop.md" },
  { remote: "LYTOS.md", local: "LYTOS.md" },
  // Gitignore that protects 6-private-notes/ from accidental commits
  { remote: ".gitignore", local: ".gitignore" },
  { remote: "templates/sprint.md", local: "templates/sprint.md" },
  // The milestone template and the epic template: the intent layer (ADR-0009)
  { remote: "templates/milestone.md", local: "templates/milestone.md" },
  // README orienting GitHub visitors now that BOARD.md is gitignored (ADR-0002)
  { remote: "issue-board/README.md", local: "issue-board/README.md" },
  {
    remote: "issue-board/templates/issue-feature.md",
    local: "issue-board/templates/issue-feature.md",
  },
  {
    remote: "issue-board/templates/issue-task.md",
    local: "issue-board/templates/issue-task.md",
  },
  {
    remote: "issue-board/templates/issue-epic.md",
    local: "issue-board/templates/issue-epic.md",
  },
  // Quality kit — executable Standards pillar (ADR-0005/0007, ISS-0107)
  { remote: "quality/kit.md", local: "quality/kit.md" },
  { remote: "quality/stack.md", local: "quality/stack.md" },
  // The rubrics and checklists the kit's `rubric:` / `checklist:` pointers resolve to
  ...QUALITY_LIBRARY_FILES.map((path) => ({ remote: path, local: path })),
];

export type LytosTool =
  | "claude"
  | "cursor"
  | "codex"
  | "copilot"
  | "gemini"
  | "windsurf"
  | "none";

/**
 * Every tool that produces a bridge file (i.e. `none` excluded). Used as
 * the expansion target for `--all-tools` and to validate CLI input.
 */
export const ALL_BRIDGE_TOOLS: readonly LytosTool[] = [
  "claude",
  "cursor",
  "codex",
  "copilot",
  "gemini",
  "windsurf",
];

export interface ScaffoldOptions {
  projectName: string;
  /**
   * AI tools to generate bridges for. Each one writes its convention file
   * (`CLAUDE.md`, `.cursor/rules/lytos.mdc`, `AGENTS.md`, …) so mixed teams
   * can adopt Lytos without one member forcing a single tool on others.
   * `none` in the list is a no-op for that slot.
   */
  tools: LytosTool[];
  lang: "en" | "fr";
  profile: "vibe-coder" | "developer" | "lead";
  stack: Partial<DetectedStack>;
  cwd: string;
  dryRun: boolean;
  overwriteBridges: boolean;
  /**
   * The design answer (ISS-0158), recorded in config.yml. Only `claude-design`
   * writes a file; absent means `none`.
   */
  design?: DesignChoice;
}

export interface ScaffoldResult {
  filesCreated: string[];
  filesSkipped: string[];
  warnings: string[];
  /**
   * Files `init` had to ship that are not in the installed package (ISS-0194). A package that
   * lacks a file it is supposed to carry is broken, not merely unlucky: the caller treats a
   * non-empty list as a failure instead of a warning followed by a success line.
   */
  missingBundled: string[];
}

/** Read a method file from the package. `relativePath` is the name it has in a project. */
function readBundled(relativePath: string): string {
  return readFileSync(join(METHOD_DIR, bundledName(relativePath)), "utf-8");
}

/** Record a bundled file that could not be read; only a missing one means a broken package. */
function noteUnreadable(
  result: ScaffoldResult,
  rel: string,
  err: unknown
): void {
  result.warnings.push(
    `Could not read bundled file ${rel}: ${err instanceof Error ? err.message : String(err)}`
  );
  if ((err as NodeJS.ErrnoException)?.code === "ENOENT") {
    result.missingBundled.push(rel);
  }
}

function ensureDir(dir: string, dryRun: boolean): void {
  if (!dryRun && !existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}

function writeFile(
  path: string,
  content: string,
  dryRun: boolean,
  result: ScaffoldResult
): void {
  if (dryRun) {
    result.filesCreated.push(path);
    return;
  }
  ensureDir(join(path, ".."), false);
  writeFileSync(path, content, "utf-8");
  result.filesCreated.push(path);
}

function writeBridgeFile(
  path: string,
  content: string,
  options: Pick<ScaffoldOptions, "cwd" | "dryRun" | "overwriteBridges">,
  result: ScaffoldResult
): void {
  if (existsSync(path) && !options.overwriteBridges) {
    result.filesSkipped.push(path);
    const displayPath = relative(options.cwd, path) || path;
    const existing = readFileSync(path, "utf-8");
    if (existing === content) {
      result.warnings.push(
        `Kept existing AI bridge ${displayPath} (already matches generated content).`
      );
    } else {
      result.warnings.push(
        `Preserved existing AI bridge ${displayPath} — use --overwrite-bridges to replace it.`
      );
    }
    return;
  }

  writeFile(path, content, options.dryRun, result);
}

/**
 * Write one bundled design file, never over one that exists and never through a
 * symbolic link. `owner` names the file in the message that says it was kept.
 */
function writeDesignFile(
  rel: string,
  owner: string,
  ctx: { lytosDir: string; options: ScaffoldOptions; result: ScaffoldResult }
): void {
  const { lytosDir, options, result } = ctx;
  const path = join(lytosDir, rel);
  const shown = relative(options.cwd, path);
  const link = symlinkOnPath(path, lytosDir);
  if (link) {
    result.warnings.push(
      `${shown} not written: ${relative(options.cwd, link)} is a symbolic link, and init does not write through one.`
    );
  } else if (existsSync(path)) {
    result.warnings.push(
      `Kept existing ${shown} — ${owner} is yours, init never overwrites it.`
    );
  } else {
    try {
      writeFile(path, readBundled(rel), options.dryRun, result);
    } catch (err) {
      noteUnreadable(result, rel, err);
    }
  }
}

/**
 * The Claude Code half of the bridge: one pointer skill per task skill on disk
 * (ISS-0191). A dry run has written nothing yet, so it is told what would ship.
 */
function writeSkillPointers(
  options: Pick<ScaffoldOptions, "cwd" | "dryRun">,
  result: ScaffoldResult
): void {
  const pending = options.dryRun
    ? new Map(TASK_SKILLS.map((s) => [s, readBundled(`skills/${s}/SKILL.md`)]))
    : undefined;
  const pointers = syncSkillPointers(options.cwd, {
    dryRun: options.dryRun,
    pending,
  });
  result.filesCreated.push(
    ...[...pointers.added, ...pointers.refreshed].map((p) =>
      join(options.cwd, p)
    )
  );
  result.warnings.push(...pointerWarnings(options.cwd, pointers));
}

export function scaffold(options: ScaffoldOptions): ScaffoldResult {
  const result: ScaffoldResult = {
    filesCreated: [],
    filesSkipped: [],
    warnings: [],
    missingBundled: [],
  };

  const lytosDir = join(options.cwd, ".lytos");
  const today = new Date().toISOString().slice(0, 10);
  const ctx = {
    projectName: options.projectName,
    date: today,
    stack: options.stack,
    lang: options.lang,
  };

  // Create directory structure
  const dirs = [
    "memory/cortex",
    "rules",
    "skills",
    "scripts",
    "templates",
    "issue-board/0-icebox",
    "issue-board/1-backlog",
    "issue-board/2-sprint",
    "issue-board/3-in-progress",
    "issue-board/4-review",
    "issue-board/5-done",
    "issue-board/6-private-notes",
    "issue-board/archive",
    "issue-board/templates",
  ];

  for (const dir of dirs) {
    ensureDir(join(lytosDir, dir), options.dryRun);
  }

  // Create .gitkeep files in empty Kanban folders
  for (const dir of KANBAN_DIRS) {
    writeFile(
      join(lytosDir, "issue-board", dir, ".gitkeep"),
      "",
      options.dryRun,
      result
    );
  }

  // Generate local files from templates
  writeFile(
    join(lytosDir, "manifest.md"),
    manifestTemplate(ctx),
    options.dryRun,
    result
  );
  writeFile(
    join(lytosDir, "memory", "MEMORY.md"),
    memoryTemplate(ctx),
    options.dryRun,
    result
  );
  writeFile(
    join(lytosDir, "issue-board", "BOARD.md"),
    boardTemplate(ctx),
    options.dryRun,
    result
  );
  writeFile(
    join(lytosDir, "issue-board", "archive", "INDEX.md"),
    `# Archive Index\n\n| # | Title | Tags | Completed | Quarter |\n|---|-------|------|-----------|---------||\n\n*Generated by \`lyt board\`.*\n`,
    options.dryRun,
    result
  );

  // Generate cortex files with examples
  for (const cortexFile of getCortexFiles(options.lang)) {
    writeFile(
      join(lytosDir, "memory", "cortex", cortexFile.name),
      cortexTemplate(cortexFile, options.lang),
      options.dryRun,
      result
    );
  }

  // Write config.yml with user preferences
  writeFile(
    join(lytosDir, "config.yml"),
    `# Lytos configuration\nlanguage: ${options.lang}\nprofile: ${options.profile}\ndesign: ${options.design ?? DEFAULT_DESIGN}\n`,
    options.dryRun,
    result
  );

  // Copy bundled method files (skills, rules, LYTOS.md, templates)
  for (const file of REMOTE_FILES) {
    try {
      const content = readBundled(file.remote);
      writeFile(join(lytosDir, file.local), content, options.dryRun, result);
    } catch (err) {
      noteUnreadable(result, file.remote, err);
    }
  }

  // The design files — only for a project that said it uses Claude Design
  // (ISS-0158, ISS-0169). Both are the project's own once written, so an
  // existing one is never overwritten, not even by `init --force`.
  if (options.design === "claude-design") {
    const ctx = { lytosDir, options, result };
    writeDesignFile("design/registry.md", "the design register", ctx);
    for (const guide of DESIGN_EXCHANGES_FILES) {
      writeDesignFile(guide, "the design exchanges guide", ctx);
    }
  }

  // Create AI tool config at project root for each requested tool.
  // Each tool has a well-established file-name convention; see the bridge
  // table in README.md / the website compatibility page. Mixed-team repos
  // can request several tools to have every bridge ready from day one.
  const uniqueTools = Array.from(new Set(options.tools));
  for (const tool of uniqueTools) {
    if (tool === "claude") {
      writeBridgeFile(
        join(options.cwd, "CLAUDE.md"),
        claudeTemplate(ctx),
        options,
        result
      );
      writeSkillPointers(options, result);
    } else if (tool === "cursor") {
      // Modern Cursor convention: per-rule .mdc file under .cursor/rules/
      // (the legacy `.cursorrules` flat file is still read but is on the way
      // out; the new format supports scoping and activation metadata).
      writeBridgeFile(
        join(options.cwd, ".cursor", "rules", "lytos.mdc"),
        cursorRulesTemplate(ctx),
        options,
        result
      );
    } else if (tool === "codex") {
      writeBridgeFile(
        join(options.cwd, "AGENTS.md"),
        codexTemplate(ctx),
        options,
        result
      );
    } else if (tool === "copilot") {
      // Copilot expects `.github/copilot-instructions.md` (nested — writeFile
      // creates parent dirs).
      writeBridgeFile(
        join(options.cwd, ".github", "copilot-instructions.md"),
        copilotTemplate(ctx),
        options,
        result
      );
    } else if (tool === "gemini") {
      writeBridgeFile(
        join(options.cwd, "GEMINI.md"),
        geminiTemplate(ctx),
        options,
        result
      );
    } else if (tool === "windsurf") {
      writeBridgeFile(
        join(options.cwd, ".windsurfrules"),
        windsurfTemplate(ctx),
        options,
        result
      );
    }
    // `none` is a no-op — keeps CSV parsing simple for mixed lists.
  }

  // Install git pre-commit hook (branch naming guard)
  const hookResult = installPreCommitHook(options.cwd, options.dryRun);
  if (hookResult === "installed" || hookResult === "dry-run") {
    result.filesCreated.push(join(options.cwd, ".git/hooks/pre-commit"));
  } else if (hookResult === "updated") {
    result.filesCreated.push(join(options.cwd, ".git/hooks/pre-commit"));
  } else if (hookResult === "no-git") {
    result.warnings.push(
      "No .git/ directory found — pre-commit hook not installed. Run `git init` first."
    );
  }

  // Install the lytos-issue merge driver (.gitattributes + git config) so
  // two branches appending to the same fiche stop producing merge conflicts.
  const mergeResult = installMergeDriver(options.cwd, options.dryRun);
  if (mergeResult === "installed" || mergeResult === "dry-run") {
    result.filesCreated.push(join(options.cwd, ".gitattributes"));
  } else if (mergeResult === "error") {
    result.warnings.push(
      "Could not install the lytos-issue merge driver — check .gitattributes and `git config merge.lytos-issue.driver` by hand."
    );
  }
  // "no-git" already warned above for the hook; "already" is silent.

  return result;
}
