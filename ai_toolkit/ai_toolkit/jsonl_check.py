"""Validate a chat fine-tuning dataset in JSONL format.

Each line must be {"messages": [{"role": ..., "content": ...}, ...]} with
roles system/user/assistant and at least one assistant reply.
"""
from __future__ import annotations
import argparse
import json

ROLES = {"system", "user", "assistant"}


def check_line(obj) -> list[str]:
    errs = []
    msgs = obj.get("messages") if isinstance(obj, dict) else None
    if not isinstance(msgs, list) or not msgs:
        return ["missing or empty 'messages' list"]
    for i, m in enumerate(msgs):
        if not isinstance(m, dict):
            errs.append(f"message {i} is not an object")
            continue
        if m.get("role") not in ROLES:
            errs.append(f"message {i} has bad role {m.get('role')!r}")
        if not isinstance(m.get("content"), str) or not m["content"].strip():
            errs.append(f"message {i} has empty or non-string content")
    if not any(isinstance(m, dict) and m.get("role") == "assistant" for m in msgs):
        errs.append("no assistant message")
    return errs


def check_file(path: str) -> dict:
    total, bad, problems = 0, 0, []
    with open(path, encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            if not line.strip():
                continue
            total += 1
            try:
                errs = check_line(json.loads(line))
            except json.JSONDecodeError as e:
                errs = [f"invalid JSON: {e.msg}"]
            if errs:
                bad += 1
                problems.extend(f"line {n}: {e}" for e in errs)
    return {"total": total, "bad": bad, "problems": problems}


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description="Validate a chat JSONL dataset.")
    p.add_argument("file")
    a = p.parse_args(argv)
    r = check_file(a.file)
    for pr in r["problems"]:
        print(pr)
    print(f"{r['total']} examples, {r['bad']} with problems")
    return 1 if r["bad"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
