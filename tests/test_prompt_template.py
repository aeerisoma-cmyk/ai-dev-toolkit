import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from ai_toolkit.prompt_template import fill, placeholders


class T(unittest.TestCase):
    def test_placeholders_unique_in_order(self):
        self.assertEqual(placeholders("{{b}} {{ a }} {{b}}"), ["b", "a"])

    def test_fill(self):
        self.assertEqual(fill("Hi {{name}}, {{ n }} items", {"name": "Sam", "n": 3}), "Hi Sam, 3 items")

    def test_strict_missing(self):
        with self.assertRaises(KeyError) as e:
            fill("{{a}} {{b}}", {"a": 1})
        self.assertIn("b", str(e.exception))

    def test_non_strict_keeps_placeholder(self):
        self.assertEqual(fill("{{a}} {{b}}", {"a": 1}, strict=False), "1 {{b}}")


if __name__ == "__main__":
    unittest.main()
