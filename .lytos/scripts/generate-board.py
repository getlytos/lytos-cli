#!/usr/bin/env python3
"""
Generate BOARD.md from the YAML frontmatter of the issues.

Usage:
    python .lytos/scripts/generate-board.py
    python .lytos/scripts/generate-board.py --board-dir .lytos/issue-board

The script reads every .md file in the issue-board subfolders, extracts the
YAML frontmatter, and regenerates BOARD.md.

No external dependency — only the Python standard library.
"""

import os
import re
import sys
from datetime import date
from pathlib import Path


def parse_frontmatter(filepath):
    """Extract the YAML frontmatter from a markdown file.

    Return a dict with the frontmatter fields, or None if there is no frontmatter.
    """
    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()

    match = re.match(r"^---\s*\n(.*?)\n---", content, re.DOTALL)
    if not match:
        return None

    frontmatter = {}
    for line in match.group(1).strip().split("\n"):
        if ":" not in line:
            continue
        key, value = line.split(":", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        # Handle simple YAML lists [item1, item2]
        if value.startswith("[") and value.endswith("]"):
            value = [v.strip().strip('"').strip("'") for v in value[1:-1].split(",") if v.strip()]
        frontmatter[key] = value

    frontmatter["_filepath"] = str(filepath)
    return frontmatter


def find_issues(board_dir):
    """Find all issues in status subdirectories. Uses frontmatter status as source of truth."""
    issues = []
    status_dirs = ["0-icebox", "1-backlog", "2-sprint", "3-in-progress", "4-review", "5-done"]

    for status_dir in status_dirs:
        dir_path = board_dir / status_dir
        if not dir_path.exists():
            continue
        for filepath in sorted(dir_path.glob("ISS-*.md")):
            fm = parse_frontmatter(filepath)
            if fm:
                fm["_folder"] = status_dir
                fm["_filename"] = filepath.name
                # Frontmatter status is the source of truth
                fm_status = fm.get("status", "")
                if fm_status and fm_status != status_dir:
                    print(f"  Warning: {filepath.name} is in {status_dir}/ but frontmatter says status: {fm_status}")
                fm["_status_dir"] = fm_status if fm_status else status_dir
                issues.append(fm)

    return issues


def generate_board(issues, board_dir):
    """Generate the content of BOARD.md."""
    # Work out the next number
    max_num = 0
    for issue in issues:
        issue_id = issue.get("id", "")
        match = re.search(r"ISS-(\d+)", issue_id)
        if match:
            max_num = max(max_num, int(match.group(1)))
    next_num = f"ISS-{max_num + 1:04d}"

    today = date.today().isoformat()

    lines = []
    lines.append("# Issue Board")
    lines.append("")
    lines.append("> This file is generated automatically by `scripts/generate-board.py`.")
    lines.append("> The source of truth is the YAML frontmatter of each issue.")
    lines.append(">")
    lines.append(f"> **Last generated**: {today}")
    lines.append(f"> **Next number**: {next_num}")
    lines.append("")
    lines.append("---")
    lines.append("")

    # Columns
    status_config = [
        ("0-icebox", "ideas"),
        ("1-backlog", "prioritized"),
        ("2-sprint", "committed"),
        ("3-in-progress", "in dev"),
        ("4-review", "review/test"),
        ("5-done", "recently completed"),
    ]

    lines.append("## Issue index")
    lines.append("")

    for status_dir, label in status_config:
        lines.append(f"### {status_dir} ({label})")
        lines.append("")

        status_issues = [i for i in issues if i["_status_dir"] == status_dir]

        if not status_issues:
            lines.append("_No issues._")
            lines.append("")
            continue

        if status_dir == "5-done":
            lines.append("| # | Title | Completed |")
            lines.append("|---|-------|---------|")
            for issue in status_issues:
                issue_id = issue.get("id", "?")
                title = issue.get("title", "?")
                updated = issue.get("updated", "?")
                rel_path = f"{status_dir}/{issue['_filename']}"
                lines.append(f"| [{issue_id}]({rel_path}) | {title} | {updated} |")
        else:
            has_depends = any(issue.get("depends") for issue in status_issues)
            if has_depends:
                lines.append("| # | Title | Priority | Effort | Depends |")
                lines.append("|---|-------|----------|--------|---------|")
            else:
                lines.append("| # | Title | Priority | Effort |")
                lines.append("|---|-------|----------|--------|")

            for issue in status_issues:
                issue_id = issue.get("id", "?")
                title = issue.get("title", "?")
                priority = issue.get("priority", "?")
                effort = issue.get("effort", "?")
                depends = issue.get("depends", [])
                rel_path = f"{status_dir}/{issue['_filename']}"

                if has_depends:
                    depends_str = ", ".join(depends) if isinstance(depends, list) and depends else "—"
                    lines.append(f"| [{issue_id}]({rel_path}) | {title} | {priority} | {effort} | {depends_str} |")
                else:
                    lines.append(f"| [{issue_id}]({rel_path}) | {title} | {priority} | {effort} |")

        lines.append("")

    # Footer
    lines.append("---")
    lines.append("")
    lines.append("*Generated by `scripts/generate-board.py` — do not edit by hand.*")
    lines.append("*The source of truth is the YAML frontmatter of each issue.*")
    lines.append("")

    return "\n".join(lines)


def main():
    # Find the issue-board directory
    if "--board-dir" in sys.argv:
        idx = sys.argv.index("--board-dir")
        board_dir = Path(sys.argv[idx + 1])
    else:
        # Look in .lytos/issue-board/ or issue-board/
        cwd = Path.cwd()
        candidates = [
            cwd / ".lytos" / "issue-board",
            cwd / "issue-board",
        ]
        board_dir = None
        for c in candidates:
            if c.exists():
                board_dir = c
                break
        if board_dir is None:
            print("Error: no issue-board/ directory found.")
            print("Use --board-dir to specify the path.")
            sys.exit(1)

    issues = find_issues(board_dir)
    content = generate_board(issues, board_dir)

    board_path = board_dir / "BOARD.md"
    with open(board_path, "w", encoding="utf-8") as f:
        f.write(content)

    print(f"BOARD.md generated: {board_path}")
    print(f"  {len(issues)} issues found")


if __name__ == "__main__":
    main()
