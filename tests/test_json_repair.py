import unittest
from ai_toolkit.json_repair import repair


class RepairTests(unittest.TestCase):
    def test_valid_passthrough(self):
        self.assertEqual(repair('{"a": 1}'), {"a": 1})

    def test_prose_and_fence(self):
        t = 'Sure! Here you go:\n```json\n{"name": "x", "n": [1, 2]}\n```\nHope that helps.'
        self.assertEqual(repair(t), {"name": "x", "n": [1, 2]})

    def test_prose_without_fence(self):
        self.assertEqual(repair('Result: {"ok": true} done'), {"ok": True})

    def test_trailing_commas(self):
        self.assertEqual(repair('{"a": [1, 2,], "b": 3,}'), {"a": [1, 2], "b": 3})

    def test_single_quotes_and_python_literals(self):
        self.assertEqual(repair("{'a': True, 'b': None, 'c': 'it\\'s'}"),
                         {"a": True, "b": None, "c": "it's"})

    def test_unquoted_keys(self):
        self.assertEqual(repair('{name: "x", age: 3}'), {"name": "x", "age": 3})

    def test_comments(self):
        t = '{\n "a": 1, // first\n /* block */ "b": "http://x.com"\n}'
        self.assertEqual(repair(t), {"a": 1, "b": "http://x.com"})

    def test_truncated(self):
        self.assertEqual(repair('{"a": [1, 2, {"b": 3'), {"a": [1, 2, {"b": 3}]})

    def test_truncated_dangling_key(self):
        self.assertEqual(repair('{"a": 1, "b":'), {"a": 1})

    def test_top_level_array(self):
        self.assertEqual(repair("List: [1, 'two', 3,]"), [1, "two", 3])

    def test_no_json(self):
        with self.assertRaises(ValueError):
            repair("no json here")


if __name__ == "__main__":
    unittest.main()
