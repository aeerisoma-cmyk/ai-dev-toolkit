import json
import os
import tempfile
import unittest

from ai_toolkit.jsonl_dedupe import dedupe_lines, main


def row(user, assistant="ok"):
    return json.dumps({"messages": [{"role": "user", "content": user}, {"role": "assistant", "content": assistant}]})


class DedupeTests(unittest.TestCase):
    def test_removes_exact_and_whitespace_duplicates(self):
        kept, dups, bad = dedupe_lines([row("hi"), row("hi "), row("bye")])
        self.assertEqual(len(kept), 2)
        self.assertEqual(dups, [2])
        self.assertEqual(bad, [])

    def test_case_is_kept_unless_requested(self):
        lines = [row("Hi"), row("hi")]
        self.assertEqual(len(dedupe_lines(lines)[0]), 2)
        self.assertEqual(len(dedupe_lines(lines, ignore_case=True)[0]), 1)

    def test_invalid_lines_are_reported_not_dropped_silently(self):
        kept, dups, bad = dedupe_lines([row("a"), "{not json", json.dumps({"x": 1})])
        self.assertEqual(len(kept), 1)
        self.assertEqual(bad, [2, 3])

    def test_cli_roundtrip(self):
        with tempfile.TemporaryDirectory() as d:
            src, dst = os.path.join(d, "a.jsonl"), os.path.join(d, "b.jsonl")
            with open(src, "w") as f:
                f.write(row("a") + "\n" + row("a") + "\n")
            self.assertEqual(main([src, dst]), 0)
            with open(dst) as f:
                self.assertEqual(len(f.read().splitlines()), 1)


if __name__ == "__main__":
    unittest.main()
