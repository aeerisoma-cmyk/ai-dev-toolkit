"""Fill {{placeholders}} in a prompt template and catch missing values early."""
from __future__ import annotations
import argparse
import json
import re

_PLACEHOLDER = re.compile(r"\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}")


def placeholders(template: str) -> list[str]:
    """Return placeholder names in order of first appearance, without duplicates."""
    seen: list[str] = []
    for name in _PLACEHOLDER.findall(template):
        if name not in seen:
            seen.append(name)
    return seen


def fill(template: str, values: dict, strict: bool = True) -> str:
    """Replace {{name}} with values[name].

    With strict=True a missing value raises KeyError listing every missing name.
    With strict=False missing placeholders are left as they are.
    """
    missing = [n for n in placeholders(template) if n not in values]
    if missing and strict:
        raise KeyError("missing values for: " + ", ".join(missing))
    return _PLACEHOLDER.sub(
        lambda m: str(values[m.group(1)]) if m.group(1) in values else m.group(0), template
    )


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description="Fill a prompt template.")
    p.add_argument("template_file")
    p.add_argument("--values", required=True, help="JSON object, e.g. '{\"name\": \"Sam\"}'")
    p.add_argument("--list", action="store_true", help="only list the placeholders")
    a = p.parse_args(argv)
    text = open(a.template_file, encoding="utf-8").read()
    if a.list:
        print("\n".join(placeholders(text)))
        return 0
    print(fill(text, json.loads(a.values)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
