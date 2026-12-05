# ai-dev-toolkit

Small Python command-line helpers for working with LLMs. Standard library only, no installs.

| Tool | What it does |
| --- | --- |
| `ai_toolkit/chunker.py` | Split long text into overlapping chunks for prompts or embeddings |
| `ai_toolkit/cost.py` | Estimate tokens and API cost for a prompt (you supply the prices) |
| `ai_toolkit/jsonl_check.py` | Validate a chat fine-tuning JSONL dataset |
| `ai_toolkit/csv_to_jsonl.py` | Convert a CSV of prompt/response pairs into chat JSONL |
| `ai_toolkit/jsonl_dedupe.py` | Remove duplicate examples from a chat JSONL file (reports invalid lines) |
| `ai_toolkit/prompt_template.py` | Fill `{{placeholders}}` in prompt templates and fail on missing values |
| `ai_toolkit/defluff.py` | DeFluff: strip the fluff from LLM replies and pull out the valid JSON (prose, code fences, trailing commas, single quotes, comments, truncated replies) |

## Usage

```bash
python -m ai_toolkit.chunker notes.txt --max-chars 800 --overlap 80
python -m ai_toolkit.cost prompt.txt --in-price 1.0 --out-price 3.0 --calls 100
python -m ai_toolkit.jsonl_check train.jsonl
python -m ai_toolkit.csv_to_jsonl pairs.csv train.jsonl --system "Be brief."
python -m ai_toolkit.jsonl_dedupe train.jsonl train.dedup.jsonl --ignore-case
python -m ai_toolkit.prompt_template template.txt --values '{"name": "Sam"}'
python -m ai_toolkit.defluff reply.txt --compact
```

## Tests

```bash
python -m unittest discover tests
```

Token counts are estimates (about 4 characters per token), not exact tokenizer output.

## Also in this repo

- **devicecheck now lives in its own repo: https://github.com/aeerisoma-cmyk/devicecheck** (polished README, demo, CI). The copy in [`tools/devicecheck`](tools/devicecheck) is the older snapshot.
- **replytriage is its own repo: https://github.com/aeerisoma-cmyk/replytriage** sorts replies to outreach email (interested, review copy, no thanks, opt-out, bounce, out of office) and keeps an opt-out list. Python standard library only, 22 tests, optional LLM mode.
- **shorts-linter is its own repo: https://github.com/aeerisoma-cmyk/shorts-linter** scores a YouTube Short script before you record it (hook, pacing, weak claims). It has a clickable web app (live demo: https://aeerisoma-cmyk.github.io/shorts-linter/), a CLI and 18 tests. Node, zero dependencies.
- [`tools/devicecheck`](tools/devicecheck): opens URLs on cloud iPhone, iPad and Android simulators/emulators (run.cloud), captures screenshots, runs accessibility-tree checks (small tap targets, unnamed controls, cross-device differences) and writes Markdown, JSON and HTML reports. Node 20+, 31 tests (`npm test`). These are simulators and emulators, not physical devices. The default reviewer is offline pixel heuristics, not AI. The optional LLM reviewer is only tested with a mocked endpoint, never run live. `examples/live-audit` has a real run of 24 captures (8 pages x 3 devices) with screenshots; all live runs together cost about $0.35.

## License

MIT
