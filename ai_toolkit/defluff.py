"""DeFluff: pull valid JSON out of messy LLM output.

Models often wrap JSON in prose or ```json fences, use single quotes, leave
trailing commas, write True/None, add // comments, or get cut off mid-object.
This tool finds the first JSON-looking block and repairs those faults.
Standard library only.

    python -m ai_toolkit.defluff reply.txt
    cat reply.txt | python -m ai_toolkit.defluff - --compact
"""
import argparse
import json
import re
import sys

_FENCE = re.compile(r"```(?:json|JSON)?\s*\n?(.*?)```", re.S)


def _extract(text):
    """Return the candidate JSON text: fenced block, else first { or [ onward."""
    m = _FENCE.search(text)
    if m and m.group(1).strip():
        text = m.group(1)
    starts = [i for i in (text.find("{"), text.find("[")) if i != -1]
    if not starts:
        raise ValueError("no JSON object or array found")
    return text[min(starts):]


def _strip_comments(s):
    out, i, n, q = [], 0, len(s), None
    while i < n:
        c = s[i]
        if q:
            out.append(c)
            if c == "\\" and i + 1 < n:
                out.append(s[i + 1])
                i += 1
            elif c == q:
                q = None
        elif c in "\"'":
            q = c
            out.append(c)
        elif s.startswith("//", i):
            while i < n and s[i] != "\n":
                i += 1
            continue
        elif s.startswith("/*", i):
            j = s.find("*/", i + 2)
            i = n if j == -1 else j + 2
            continue
        else:
            out.append(c)
        i += 1
    return "".join(out)


def _fix_tokens(s):
    """Single quotes to double quotes, Python literals to JSON, drop trailing commas,
    close anything left open by truncation."""
    out, stack, i, n = [], [], 0, len(s)
    while i < n:
        c = s[i]
        if c in "\"'":
            q, j, buf = c, i + 1, []
            while j < n and s[j] != q:
                if s[j] == "\\" and j + 1 < n:
                    nxt = s[j + 1]
                    buf.append("'" if nxt == "'" else s[j:j + 2])
                    j += 2
                    continue
                buf.append('\\"' if s[j] == '"' else s[j])
                j += 1
            raw = "".join(buf).replace("\n", "\\n")
            out.append('"' + raw + ('"' if j < n else '"'))
            i = j + 1
            continue
        if c in "{[":
            stack.append("}" if c == "{" else "]")
        elif c in "}]":
            _drop_comma(out)
            if stack:
                stack.pop()
        elif c.isalpha() or c == "_":
            j = i
            while j < n and (s[j].isalnum() or s[j] == "_"):
                j += 1
            word = s[i:j]
            word = {"True": "true", "False": "false", "None": "null",
                    "undefined": "null", "NaN": "null"}.get(word, word)
            nxt = s[j:].lstrip()[:1]
            if word not in ("true", "false", "null") and nxt == ":":
                word = '"' + word + '"'  # unquoted key
            out.append(word)
            i = j
            continue
        out.append(c)
        i += 1
        if not stack and c in "}]":
            break
    _drop_comma(out)
    # strip dangling key or colon from a truncated object
    text = "".join(out).rstrip()
    text = re.sub(r',\s*"[^"]*"\s*:?\s*$', "", text)
    text = re.sub(r'\{\s*"[^"]*"\s*:?\s*$', "{", text)
    text = text.rstrip().rstrip(",")
    return text + "".join(reversed(stack))


def _drop_comma(out):
    k = len(out) - 1
    while k >= 0 and out[k].isspace():
        k -= 1
    if k >= 0 and out[k] == ",":
        del out[k]


def repair(text):
    """Return a Python object parsed from messy LLM output. Raises ValueError."""
    candidate = _extract(text)
    try:
        return json.loads(candidate)
    except ValueError:
        pass
    fixed = _fix_tokens(_strip_comments(candidate))
    try:
        return json.loads(fixed)
    except ValueError as e:
        raise ValueError("could not repair JSON: %s" % e)


def main(argv=None):
    p = argparse.ArgumentParser(description="Extract and repair JSON from LLM output.")
    p.add_argument("file", help="input file, or - for stdin")
    p.add_argument("--compact", action="store_true", help="single-line output")
    a = p.parse_args(argv)
    text = sys.stdin.read() if a.file == "-" else open(a.file, encoding="utf-8").read()
    try:
        obj = repair(text)
    except ValueError as e:
        print("error: %s" % e, file=sys.stderr)
        return 1
    print(json.dumps(obj, ensure_ascii=False, indent=None if a.compact else 2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
