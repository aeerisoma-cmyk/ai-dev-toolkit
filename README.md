# ai-dev-toolkit

Small Python command-line helpers for working with LLMs. Standard library only, no installs.

| Tool | What it does |
| --- | --- |
| `ai_toolkit/chunker.py` | Split long text into overlapping chunks for prompts or embeddings |
| `ai_toolkit/cost.py` | Estimate tokens and API cost for a prompt (you supply the prices) |
| `ai_toolkit/jsonl_check.py` | Validate a chat fine-tuning JSONL dataset |
| `ai_toolkit/csv_to_jsonl.py` | Convert a CSV of prompt/response pairs into chat JSONL |
| `ai_toolkit/prompt_template.py` | Fill `{{placeholders}}` in prompt templates and fail on missing values |

## Usage

```bash
python -m ai_toolkit.chunker notes.txt --max-chars 800 --overlap 80
python -m ai_toolkit.cost prompt.txt --in-price 1.0 --out-price 3.0 --calls 100
python -m ai_toolkit.jsonl_check train.jsonl
python -m ai_toolkit.csv_to_jsonl pairs.csv train.jsonl --system "Be brief."
python -m ai_toolkit.prompt_template template.txt --values '{"name": "Sam"}'
```

## Tests

```bash
python -m unittest discover tests
```

Token counts are estimates (about 4 characters per token), not exact tokenizer output.

## Also in this repo

- [`tools/devicecheck`](tools/devicecheck): opens a URL on a cloud iOS simulator and Android emulator (run.cloud), captures screenshots and writes a report. Node 20+, 13 tests (`npm test`). Runs on simulators and emulators, not physical devices. The default reviewer is offline pixel heuristics, not AI. The optional LLM reviewer is only tested with a mocked endpoint. One live test run cost under $0.01. Two live-run examples with screenshots are included.

## License

MIT
