#!/usr/bin/env node
import { writeFile, mkdir } from "node:fs/promises";
import { parseArgs } from "node:util";
import { capture, installSignalCleanup } from "./runner.js";
import { OfflineReviewer, LlmReviewer } from "./reviewers.js";
import { renderReport, toJson } from "./report.js";
import { renderHtml } from "./html.js";
import { worstCaseCost } from "./budget.js";
import { analyzePages, worstSeverity, exitForFailOn } from "./analyze.js";
import { loadConfig, mergeConfig, validateConfig } from "./config.js";
import { bench, benchMarkdown } from "./bench.js";

const HELP = `devicecheck [run] [url ...] [options]     audit pages on cloud iOS/iPad/Android
devicecheck bench [options]                measure session latency
  --config FILE             JSON config (see devicecheck.config.example.json)
  --platforms ios,ipad,android
  --hard-timeout 5m         per-session max lifetime (caps billing)
  --max-spend 0.20          refuse to run if worst case exceeds this (USD)
  --reviewer offline|llm    llm needs DEVICECHECK_LLM_KEY + DEVICECHECK_LLM_MODEL
  --fail-on none|warn|error exit 3 if findings reach this level (for CI)
  --out DIR                 default devicecheck-out
  --runs N                  bench only, runs per device (default 3)
  --embed                   put screenshots inside report.html (single file, large)
  --yes                     create billable sessions (without it: dry run)
Env: RUN_CLOUD_API_KEY (never commit it), DEVICECHECK_LLM_BASE_URL optional.`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    config: { type: "string" }, platforms: { type: "string" }, "hard-timeout": { type: "string" },
    "max-spend": { type: "string" }, reviewer: { type: "string" }, "fail-on": { type: "string" },
    out: { type: "string", default: "devicecheck-out" }, runs: { type: "string", default: "3" },
    yes: { type: "boolean", default: false }, embed: { type: "boolean", default: false }, help: { type: "boolean", default: false },
  },
});
if (values.help) { console.log(HELP); process.exit(0); }
const cmd = positionals[0] === "bench" ? "bench" : "run";
const args = positionals.filter((p) => p !== "run" && p !== "bench");

const file = values.config ? await loadConfig(values.config) : {};
const cfg = mergeConfig(file, {
  urls: args.length ? args : undefined,
  platforms: values.platforms?.split(",").map((s) => s.trim()).filter(Boolean),
  hardTimeout: values["hard-timeout"], maxSpend: values["max-spend"], reviewer: values.reviewer, failOn: values["fail-on"],
});
const errs = cmd === "bench" ? validateConfig({ ...cfg, urls: cfg.urls.length ? cfg.urls : ["https://example.com"] }) : validateConfig(cfg);
if (errs.length) { console.error(errs.join("\n")); console.error("\n" + HELP); process.exit(1); }

const sessions = cmd === "bench" ? cfg.platforms.length * Number(values.runs) : cfg.platforms.length;
const worst = worstCaseCost({ sessions, hardTimeout: cmd === "bench" ? "2m" : cfg.hardTimeout });
if (worst > cfg.maxSpend) { console.error(`worst-case $${worst} exceeds --max-spend $${cfg.maxSpend}`); process.exit(1); }
if (!values.yes) {
  console.log(`DRY RUN (${cmd}). ${sessions} session(s) on ${cfg.platforms.join(" + ")}${cmd === "run" ? `, ${cfg.urls.length} URL(s)` : ""}; worst-case spend $${worst} (cap $${cfg.maxSpend}). Add --yes to run.`);
  process.exit(0);
}
if (!process.env.RUN_CLOUD_API_KEY) { console.error("RUN_CLOUD_API_KEY not set"); process.exit(1); }
const { Client } = await import("@run-cloud/sdk");
const cloud = new Client();
installSignalCleanup();
await mkdir(values.out, { recursive: true });

if (cmd === "bench") {
  const runs = Number(values.runs), url = cfg.urls[0] ?? "https://example.com";
  const r = await bench({ cloud, platforms: cfg.platforms, runs, url, log: console.error });
  await writeFile(`${values.out}/bench.json`, JSON.stringify(r, null, 2));
  await writeFile(`${values.out}/bench.md`, benchMarkdown(r, { runs, url }));
  console.log(`bench: ${values.out}/bench.md`);
  process.exit(Object.values(r).some((v) => v.failures.length) ? 2 : 0);
}

const startedAt = new Date().toISOString();
const cap = await capture({ cloud, urls: cfg.urls, platforms: cfg.platforms, hardTimeout: cfg.hardTimeout, maxSpend: cfg.maxSpend, settleMs: cfg.settleMs, log: console.error });
for (const p of cap.pages) { p.file = `${new URL(p.url).hostname.replace(/\W+/g, "_")}-${p.platform}.png`; await writeFile(`${values.out}/${p.file}`, p.png); }
const results = analyzePages(cap.pages, cfg.thresholds);

const reviews = {};
const reviewer = cfg.reviewer === "llm"
  ? new LlmReviewer({ apiKey: process.env.DEVICECHECK_LLM_KEY, model: process.env.DEVICECHECK_LLM_MODEL, baseUrl: process.env.DEVICECHECK_LLM_BASE_URL })
  : new OfflineReviewer();
for (const r of results) reviews[r.url] = await reviewer.review(r.devices.map((d) => ({ platform: d.platform, png: d.png, url: r.url, textNodes: d.metrics.textNodes })));

const ctx = { results, reviews, capture: cap, startedAt };
await writeFile(`${values.out}/report.md`, renderReport(ctx));
await writeFile(`${values.out}/report.html`, renderHtml({ ...ctx, embed: values.embed }));
await writeFile(`${values.out}/results.json`, JSON.stringify(toJson(ctx), null, 2));
console.log(`report: ${values.out}/report.html (also report.md, results.json)`);
if (cap.errors.length) process.exit(2);
const code = exitForFailOn(cfg.failOn, worstSeverity(results));
if (code) console.error(`failing: findings reached --fail-on ${cfg.failOn}`);
process.exit(code);
