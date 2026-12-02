/**
 * Packaging tests (ISS-0194) — they look at the artifact users install, not at the checkout.
 *
 * Why this file exists: every other test runs the binary built from the repository, where
 * `method/.gitignore` exists. npm never packs a file named `.gitignore`, so that file was missing
 * from the published 1.7.0 and `lyt init` quietly installed no `.lytos/.gitignore` for anyone:
 * the rule that keeps `6-private-notes/` out of Git did not exist for users, and every test was
 * green. Here the tarball is the thing under test: it is packed for real, unpacked, and run.
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { execFileSync, spawnSync } from "child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "fs";
import { tmpdir } from "os";
import { join, relative, resolve } from "path";

const ROOT = resolve(__dirname, "..");

/** Every file under `dir`, as a path relative to it. */
function walk(dir: string, base = dir): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full, base));
    else out.push(relative(base, full));
  }
  return out;
}

let work: string;
let pkgDir: string;
let packed: string[];

beforeAll(() => {
  work = mkdtempSync(join(tmpdir(), "lyt-pack-"));
  const out = execFileSync(
    "npm",
    ["pack", "--pack-destination", work, "--json", "--ignore-scripts"],
    { cwd: ROOT, encoding: "utf-8" }
  );
  const info = JSON.parse(out)[0] as {
    filename: string;
    files: { path: string }[];
  };
  packed = info.files.map((f) => f.path);
  execFileSync("tar", ["xzf", join(work, info.filename), "-C", work]);
  pkgDir = join(work, "package");
  // The tarball carries no node_modules; the dependency is resolved from the checkout.
  symlinkSync(join(ROOT, "node_modules"), join(pkgDir, "node_modules"));
}, 120_000);

afterAll(() => {
  if (work) rmSync(work, { recursive: true, force: true });
});

/** Run a command of the packed CLI in `cwd`, the way a script does: no terminal, CI set. */
function runPacked(
  pkg: string,
  args: string[],
  cwd: string
): { stdout: string; stderr: string; exitCode: number } {
  const r = spawnSync("node", [join(pkg, "dist", "cli.js"), ...args], {
    cwd,
    encoding: "utf-8",
    input: "",
    env: { ...process.env, CI: "1" },
    timeout: 60_000,
  });
  return {
    stdout: r.stdout ?? "",
    stderr: r.stderr ?? "",
    exitCode: r.status ?? 1,
  };
}

function freshProject(): string {
  const dir = mkdtempSync(join(tmpdir(), "lyt-proj-"));
  execFileSync("git", ["init", "-q"], { cwd: dir });
  return dir;
}

describe("the npm tarball (ISS-0194)", () => {
  it("contains every file of method/, under the name it has there", () => {
    // npm drops `.gitignore` and `.npmignore` from any tarball: a method file with one of those
    // names is lost without a sound. Naming such a file differently is the whole fix.
    const missing = walk(join(ROOT, "method")).filter(
      (rel) => !packed.includes(`dist/method/${rel}`)
    );
    expect(missing).toEqual([]);
  });

  it("ships the .gitignore template under a name npm keeps", () => {
    expect(packed).toContain("dist/method/gitignore.template");
    expect(packed.filter((p) => /(^|\/)\.gitignore$/.test(p))).toEqual([]);
  });

  it("scaffolds .lytos/.gitignore from the packed artifact, with no warning", () => {
    const proj = freshProject();
    try {
      const r = runPacked(
        pkgDir,
        ["init", "--yes", "--name", "Demo", "--tool", "claude", "--lang", "en"],
        proj
      );
      expect(r.stderr + r.stdout).not.toMatch(/Could not read bundled file/);
      expect(r.exitCode).toBe(0);
      const gitignore = join(proj, ".lytos", ".gitignore");
      expect(existsSync(gitignore)).toBe(true);
      expect(readFileSync(gitignore, "utf-8")).toContain("6-private-notes");
    } finally {
      rmSync(proj, { recursive: true, force: true });
    }
  }, 60_000);

  it("keeps a private note out of Git in a project scaffolded from the packed artifact", () => {
    const proj = freshProject();
    try {
      expect(
        runPacked(
          pkgDir,
          ["init", "--yes", "--name", "Demo", "--tool", "none", "--lang", "en"],
          proj
        ).exitCode
      ).toBe(0);
      const notes = join(proj, ".lytos", "issue-board", "6-private-notes");
      mkdirSync(notes, { recursive: true });
      writeFileSync(join(notes, "note.md"), "private\n");
      const ignored = spawnSync(
        "git",
        ["check-ignore", "-q", ".lytos/issue-board/6-private-notes/note.md"],
        { cwd: proj }
      );
      expect(ignored.status).toBe(0);
    } finally {
      rmSync(proj, { recursive: true, force: true });
    }
  }, 60_000);

  describe("when the package is incomplete", () => {
    let broken: string;

    beforeAll(() => {
      broken = join(work, "broken");
      cpSync(pkgDir, broken, { recursive: true, verbatimSymlinks: true });
      rmSync(join(broken, "dist", "method", "gitignore.template"));
    });

    it("init exits 2, says how to fix it, and prints no success line", () => {
      const proj = freshProject();
      try {
        const r = runPacked(
          broken,
          ["init", "--yes", "--name", "Demo", "--tool", "none", "--lang", "en"],
          proj
        );
        expect(r.exitCode).toBe(2);
        expect(r.stderr).toMatch(/incomplete/i);
        expect(r.stderr).toMatch(/npm install -g lytos-cli@latest/);
        expect(r.stderr + r.stdout).not.toMatch(/files created/);
      } finally {
        rmSync(proj, { recursive: true, force: true });
      }
    }, 60_000);

    it("upgrade reports the missing file and exits 2, instead of skipping it", () => {
      const proj = freshProject();
      try {
        // A healthy package builds the project, then the broken one is asked to upgrade it.
        expect(
          runPacked(
            pkgDir,
            [
              "init",
              "--yes",
              "--name",
              "Demo",
              "--tool",
              "none",
              "--lang",
              "en",
            ],
            proj
          ).exitCode
        ).toBe(0);
        const r = runPacked(broken, ["upgrade", "--dry-run"], proj);
        expect(r.exitCode).toBe(2);
        expect(r.stderr).toMatch(/\.gitignore/);
        expect(r.stderr).toMatch(/npm install -g lytos-cli@latest/);
      } finally {
        rmSync(proj, { recursive: true, force: true });
      }
    }, 60_000);
  });
});
