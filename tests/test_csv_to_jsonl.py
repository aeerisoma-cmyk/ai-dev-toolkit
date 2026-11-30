import json, os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from ai_toolkit.csv_to_jsonl import convert
from ai_toolkit.jsonl_check import check_file


class T(unittest.TestCase):
    def test_convert_and_validate(self):
        d = tempfile.mkdtemp()
        src, out = os.path.join(d, "a.csv"), os.path.join(d, "a.jsonl")
        with open(src, "w", encoding="utf-8") as f:
            f.write('prompt,response\nHi,"Hello, friend"\n,empty prompt\nBye,Goodbye\n')
        n = convert(src, out, system="Be brief.")
        self.assertEqual(n, 2)
        first = json.loads(open(out, encoding="utf-8").readline())
        self.assertEqual(first["messages"][0]["role"], "system")
        self.assertEqual(first["messages"][2]["content"], "Hello, friend")
        self.assertEqual(check_file(out)["bad"], 0)

    def test_missing_columns(self):
        d = tempfile.mkdtemp()
        src = os.path.join(d, "b.csv")
        open(src, "w").write("a,b\n1,2\n")
        with self.assertRaises(ValueError):
            convert(src, os.path.join(d, "b.jsonl"))


if __name__ == "__main__":
    unittest.main()
