"""Rough LLM token and cost estimator. No tokenizer needed.

Token counts are estimates (about 4 characters per token for English).
Prices are per million tokens and are passed in by you, so nothing here goes stale.
"""
from __future__ import annotations
import argparse
import sys


def estimate_tokens(text: str) -> int:
    """Estimate tokens: max of chars/4 and words*1.3, rounded up."""
    if not text:
        return 0
    by_chars = len(text) / 4
    by_words = len(text.split()) * 1.3
    return int(max(by_chars, by_words) + 0.999)


def estimate_cost(input_tokens: int, output_tokens: int,
                  in_price_per_m: float, out_price_per_m: float) -> float:
    return input_tokens / 1e6 * in_price_per_m + output_tokens / 1e6 * out_price_per_m


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description="Estimate tokens and cost for a prompt.")
    p.add_argument("file", nargs="?", help="prompt file, default stdin")
    p.add_argument("--in-price", type=float, required=True, help="USD per 1M input tokens")
    p.add_argument("--out-price", type=float, required=True, help="USD per 1M output tokens")
    p.add_argument("--expected-output", type=int, default=500, help="expected output tokens")
    p.add_argument("--calls", type=int, default=1)
    a = p.parse_args(argv)
    text = open(a.file, encoding="utf-8").read() if a.file else sys.stdin.read()
    t = estimate_tokens(text)
    per_call = estimate_cost(t, a.expected_output, a.in_price, a.out_price)
    print(f"input tokens (est): {t}")
    print(f"cost per call: ${per_call:.6f}")
    print(f"cost for {a.calls} calls: ${per_call * a.calls:.4f}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
