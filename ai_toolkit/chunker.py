"""Split long text into overlapping chunks for LLM or embedding pipelines."""
from __future__ import annotations
import argparse
import re
import sys


def chunk_text(text: str, max_chars: int = 1000, overlap: int = 100) -> list[str]:
    """Split text into chunks of at most max_chars, preferring sentence ends.

    Consecutive chunks share about `overlap` characters of context.
    """
    if max_chars <= 0:
        raise ValueError("max_chars must be positive")
    if not 0 <= overlap < max_chars:
        raise ValueError("overlap must be >= 0 and < max_chars")
    text = text.strip()
    chunks: list[str] = []
    start = 0
    while start < len(text):
        end = min(start + max_chars, len(text))
        if end < len(text):
            window = text[start:end]
            cut = max((m.end() for m in re.finditer(r"[.!?]\s", window)), default=0)
            if cut > max_chars // 2:
                end = start + cut
        chunks.append(text[start:end].strip())
        if end >= len(text):
            break
        start = max(end - overlap, start + 1)
    return [c for c in chunks if c]


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description="Chunk a text file (or stdin).")
    p.add_argument("file", nargs="?", help="input file, default stdin")
    p.add_argument("--max-chars", type=int, default=1000)
    p.add_argument("--overlap", type=int, default=100)
    a = p.parse_args(argv)
    text = open(a.file, encoding="utf-8").read() if a.file else sys.stdin.read()
    for i, c in enumerate(chunk_text(text, a.max_chars, a.overlap), 1):
        print(f"--- chunk {i} ({len(c)} chars) ---\n{c}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
