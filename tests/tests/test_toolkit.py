import json, os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from ai_toolkit.chunker import chunk_text
from ai_toolkit.cost import estimate_tokens, estimate_cost
from ai_toolkit.jsonl_check import check_file


class T(unittest.TestCase):
    def test_chunk_sizes(self):
        text = "Hello world. " * 200
        chunks = chunk_text(text, 200, 20)
        self.assertTrue(all(len(c) <= 200 for c in chunks))
        self.assertGreater(len(chunks), 5)

    def test_chunk_bad_args(self):
        with self.assertRaises(ValueError):
            chunk_text("x", 10, 10)

    def test_tokens_and_cost(self):
        self.assertEqual(estimate_tokens(""), 0)
        self.assertGreater(estimate_tokens("a b c d e f"), 5)
        self.assertAlmostEqual(estimate_cost(1_000_000, 1_000_000, 1, 2), 3.0)

    def test_jsonl(self):
        good = {"messages": [{"role": "user", "content": "hi"}, {"role": "assistant", "content": "hello"}]}
        bad = {"messages": [{"role": "user", "content": "hi"}]}
        with tempfile.NamedTemporaryFile("w", suffix=".jsonl", delete=False) as f:
            f.write(json.dumps(good) + "\n" + json.dumps(bad) + "\nnot json\n")
        r = check_file(f.name)
        os.unlink(f.name)
        self.assertEqual((r["total"], r["bad"]), (3, 2))


if __name__ == "__main__":
    unittest.main()
