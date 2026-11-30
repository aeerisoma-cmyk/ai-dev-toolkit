# ai-dev-toolkit

Small Python command-line helpers for working with LLMs. Standard library only, no installs.

| Tool | What it does |
| --- | --- |
| `ai_toolkit/chunker.py` | Split long text into overlapping chunks for prompts or embeddings |
| `ai_toolkit/cost.py` | Estimate tokens and API cost for a prompt (you supply the prices) |
| `ai_toolkit/jsonl_check.py` | Validate a chat fine-tuning JSONL dataset |
| `ai_toolkit/csv_to_jsonl.py` | Convert a CSV of prompt/response pairs into chat JSONL |

## Usage

```bash
python -m ai_toolkit.chunker notes.txt --max-chars 800 --overlap 80
python -m ai_toolkit.cost prompt.txt --in-price 1.0 --out-price 3.0 --calls 100
python -m ai_toolkit.jsonl_check train.jsonl
python -m ai_toolkit.csv_to_jsonl pairs.csv train.jsonl --system "Be brief."
```

## Tests

```bash
python -m unittest discover tests
```

Token counts are estimates (about 4 characters per token), not exact tokenizer output.

## License

MIT
