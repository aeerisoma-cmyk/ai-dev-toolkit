"""Remove duplicate examples from a chat fine-tuning JSONL file.

Two lines are duplicates when their `messages` lists are equal after
trimming whitespace and (optionally) ignoring case. The first copy is kept.
Invalid JSON lines are reported and skipped, never silently dropped.
"""
from __future__ import annotations
import argparse
import json
import sys


def _key(obj, ignore_case: bool):
    msgs = obj.get("messages") if isinstance(obj, dict) else None
    if not isinstance(msgs, list):
        return None
    parts = []
    for m in msgs:
        if not isinstance(m, dict):
            return None
        content = str(m.get("content", "")).strip()
        parts.append((m.get("role"), content.lower() if ignore_case else content))
    return tuple(parts)


def dedupe_lines(lines, ignore_case: bool = False):
    """Return (kept_lines, duplicate_line_numbers, invalid_line_numbers)."""
    seen, kept, dups, bad = set(), [], [], []
    for n, line in enumerate(lines, 1):
        if not line.strip():
            continue
        try:
            key = _key(json.loads(line), ignore_case)
        except json.JSONDecodeError:
            key = None
        if key is None:
            bad.append(n)
            continue
        if key in seen:
            dups.append(n)
            continue
        seen.add(key)
        kept.append(line.rstrip("\n"))
    return kept, dups, bad


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("src")
    p.add_argument("dst")
    p.add_argument("--ignore-case", action="store_true")
    a = p.parse_args(argv)
    with open(a.src, encoding="utf-8") as f:
        kept, dups, bad = dedupe_lines(f, a.ignore_case)
    with open(a.dst, "w", encoding="utf-8") as f:
        f.write("\n".join(kept) + ("\n" if kept else ""))
    print(f"kept {len(kept)}, duplicates removed {len(dups)}, invalid skipped {len(bad)}")
    if bad:
        print("invalid line numbers: " + ", ".join(map(str, bad)), file=sys.stderr)
    return 1 if bad else 0


if __name__ == "__main__":
    raise SystemExit(main())
