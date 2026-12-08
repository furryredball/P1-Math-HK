#!/usr/bin/env python3
"""Lint rule: reject Simplified Chinese characters in zh-HK files.

Checks all CJK Unified Ideographs in HTML and Markdown files against the
Big5-HKSCS character set (Traditional Chinese + Hong Kong Cantonese).
"""

from pathlib import Path
import sys

COMMON_FIXES = {
    "题": "題",
    "数": "數",
    "个": "個",
    "这": "這",
    "为": "為",
    "们": "們",
    "发": "發/髮",
    "经": "經",
    "动": "動",
    "样": "樣",
    "学": "學",
    "对": "對",
    "会": "會",
    "时": "時",
    "说": "說",
    "还": "還",
    "进": "進",
    "过": "過",
    "实": "實",
    "关": "關",
    "机": "機",
    "现": "現",
    "业": "業",
    "见": "見",
    "体": "體",
    "无": "無",
    "开": "開",
    "长": "長",
    "门": "門",
    "问": "問",
    "间": "間",
}

REPO_ROOT = Path(__file__).resolve().parent.parent


def iter_target_files(args):
    if args:
        return [Path(p) for p in args]
    return sorted(
        p
        for p in REPO_ROOT.rglob("*")
        if p.is_file()
        and p.suffix in {".html", ".md", ".js"}
        and ".git" not in p.parts
    )


def check_file(path: Path) -> list[str]:
    violations = []
    text = path.read_text(encoding="utf-8")
    rel = path.relative_to(REPO_ROOT) if path.is_relative_to(REPO_ROOT) else path
    for line_no, line in enumerate(text.splitlines(), 1):
        for col_no, ch in enumerate(line, 1):
            if "\u4e00" <= ch <= "\u9fff":
                try:
                    ch.encode("big5hkscs")
                except UnicodeEncodeError:
                    suggestion = COMMON_FIXES.get(ch)
                    fix_hint = (
                        f"replace '{ch}' with '{suggestion}'"
                        if suggestion
                        else f"replace '{ch}' with its Traditional Chinese (zh-HK) character"
                    )
                    violations.append(
                        f"{rel}:{line_no}:{col_no}: non-zh-HK (Big5-HKSCS) character '{ch}' — {fix_hint}"
                    )
    return violations


def main(argv: list[str]) -> int:
    files = iter_target_files(argv)
    violations: list[str] = []
    for path in files:
        violations.extend(check_file(path))
    if violations:
        print("\n".join(violations), file=sys.stderr)
        print(
            f"\nFound {len(violations)} non-zh-HK character(s) across {len(files)} file(s).",
            file=sys.stderr,
        )
        return 1
    print(f"OK: {len(files)} file(s) passed zh-HK (Big5-HKSCS) check.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
