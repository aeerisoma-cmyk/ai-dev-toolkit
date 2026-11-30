"""Convert a CSV of prompt/response pairs into chat fine-tuning JSONL.

Output lines look like:
{"messages": [{"role": "user", ...}, {"role": "assistant", ...}]}
Check the result with jsonl_check.py.
"""
from __future__ import annotations
import argparse
import csv
import json


def rows_to_examples(rows, prompt_col="prompt", response_col="response", system=None):
    """Yield one chat example per row. Rows with an empty prompt or response are skipped."""
    for row in rows:
        prompt = (row.get(prompt_col) or "").strip()
        response = (row.get(response_col) or "").strip()
        if not prompt or not response:
            continue
        msgs = []
        if system:
            msgs.append({"role": "system", "content": system})
        msgs.append({"role": "user", "content": prompt})
        msgs.append({"role": "assistant", "content": response})
        yield {"messages": msgs}


def convert(csv_path, out_path, prompt_col="prompt", response_col="response", system=None) -> int:
    n = 0
    with open(csv_path, newline="", encoding="utf-8") as f, open(out_path, "w", encoding="utf-8") as out:
        reader = csv.DictReader(f)
        if reader.fieldnames is None or prompt_col not in reader.fieldnames or response_col not in reader.fieldnames:
            raise ValueError(f"CSV must have columns {prompt_col!r} and {response_col!r}")
        for ex in rows_to_examples(reader, prompt_col, response_col, system):
            out.write(json.dumps(ex, ensure_ascii=False) + "\n")
            n += 1
    return n


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description="CSV to chat JSONL converter.")
    p.add_argument("csv_file")
    p.add_argument("out_file")
    p.add_argument("--prompt-col", default="prompt")
    p.add_argument("--response-col", default="response")
    p.add_argument("--system", default=None, help="optional system message added to every example")
    a = p.parse_args(argv)
    n = convert(a.csv_file, a.out_file, a.prompt_col, a.response_col, a.system)
    print(f"wrote {n} examples to {a.out_file}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
