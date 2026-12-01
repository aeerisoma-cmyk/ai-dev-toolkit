# devicecheck

Open a web page on a cloud **iOS Simulator** and a cloud **Android Emulator** from [run.cloud](https://run.cloud), grab a screenshot from each, and get a cross-device UI audit.

Why run.cloud: the iOS Simulator only runs on macOS. run.cloud streams Apple's Simulator from Mac hardware, so you can test iPhone rendering from Linux or Windows. These are simulators and emulators, not physical phones.

## Reviewers
- `offline` (default): pixel heuristics only (blank/loading screens, near-empty pages, very dark screens). **Not AI.** The report says so.
- `llm`: sends the screenshots to any OpenAI-compatible vision endpoint you configure and parses a structured review. Set `DEVICECHECK_LLM_KEY`, `DEVICECHECK_LLM_MODEL`, optional `DEVICECHECK_LLM_BASE_URL`. The unit tests for this path use a mocked `fetch`; they check request shape and parsing, not model quality.

## Usage
```bash
npm i @run-cloud/sdk            # optional peer dependency, only needed for live runs
export RUN_CLOUD_API_KEY=...    # create it in the run.cloud dashboard; never commit it
node src/cli.js https://example.com                 # dry run, prints worst-case cost
node src/cli.js https://example.com --yes --max-spend 0.20 --hard-timeout 3m
```

## Cost control
run.cloud bills iOS/Android sessions per active minute ([pricing](https://run.cloud/pricing)). devicecheck:
- gives every session a `hardTimeout` and a 60s inactivity timeout,
- computes worst case as sessions x ceil(hardTimeout in minutes) x rate and refuses to start if it exceeds `--max-spend`,
- runs platforms one after the other,
- deletes each session in a `finally` block and prints a loud error if a release fails.

The run.cloud docs describe `hardTimeout` as the maximum requested session lifetime. This tool trusts that; check your dashboard after a run.

## Test
`npm test` (Node 20+, no dependencies; run.cloud is replaced by a test double).

## First live run (2026-12-01, https://example.com, offline reviewer)
Files in `examples/first-live-run/`. Both sessions were created, captured and released. The run.cloud billing page showed 7s of iOS and 6s of Android metered time, "<$0.01" total, and no running sessions afterwards.

What the screenshots actually show, which matters more than the report:
- **Android**: Chrome's first-run "Make Chrome your own" screen covered the page, so example.com was never visible. The offline reviewer only said "very little content", which is the limit of pixel heuristics.
- **iOS**: Safari loaded the page, but a Safari feature tip overlay covered the lower part.

Fix: `src/dismiss.js` now reads the accessibility tree after opening the URL, taps known first-run buttons ("Use without an account", "No thanks", "Close", "Not now", ...), re-opens the URL and then captures.

## Second live run (same day, same URL, dismissal on)
Files in `examples/second-live-run/`. The report records what was dismissed: iOS "Close"; Android "Use without an account" then "No thanks". Both screenshots now show example.com with no overlay (Chrome address bar visible on Android, Safari bar on iOS).

Offline reviewer caveats seen here: it flagged iOS as "very little content (88% one color)" on a plain text page, a false positive. Pixel heuristics cannot judge layout. The `llm` reviewer is implemented and unit-tested with a mocked fetch only; it has not been run against a live model.

## Third live run: 8 URLs x 3 devices (2026-12-01)

`examples/live-audit/` holds a full run of `devicecheck` over 8 public pages on an iOS simulator, an iPad simulator and an Android emulator on run.cloud (config: `devicecheck.config.example.json` style, max spend 0.6 USD, reviewer offline). Files: `report.html` (side by side, boxes drawn on screenshots, images referenced as sibling PNG files, all 24 included), `report.md`, `results.json` (with timings), `bench.md`.

Measured, not estimated:
- 24 page captures, 0 capture errors in this run; first-run screens dismissed on iOS ("Close") and Android ("Use without an account", "No thanks").
- Bench on example.com, 3 runs per device (`bench.md`): iOS create median 779 ms, whole run median 5.1 s; Android create median 1.49 s, whole run median 3.9 s. The iPad was not in this bench.
- Earlier runs saw real run.cloud failures: `503 No run.cloud iOS simulator capacity available`, `503 Temporarily unavailable`, and one transient `401 Unauthorized` mid-run. The runner retries create and delete; it does not hide them.
- Billing page after all runs so far: 0.35 USD all time, 4.65 USD of the free tier left (9 min iOS, 8 min Android), read after the last run. Billing is metered per second.

Real findings (accessibility tree): Hacker News has 100% small tap targets on iOS and Android and unlabeled links on iOS/iPad; example.com on iPad reports a small "Reload Page" Safari control that is browser chrome leaking into the tree.

Caveats:
- The offline reviewer is pixel heuristics, not AI. On example.com iOS it still flags "blank" (98.9% one color) as a false positive.
- The LLM reviewer was only tested with a mocked fetch. It was never run live.
- Android density 2.625 (48dp rule) is an assumption.
- Horizontal overflow on code samples is likely a scrollable box, so unverified.
- The CI workflow in `examples/ci` was not run in GitHub Actions.
