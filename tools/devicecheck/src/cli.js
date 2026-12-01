#!/usr/bin/env node
import { writeFile, mkdir } from "node:fs/promises";
import { parseArgs } from "node:util";
import { capture } from "./runner.js";
import { OfflineReviewer, LlmReviewer } from "./reviewers.js";
import { renderReport } from "./report.js";
import { worstCaseCost } from "./budget.js";

const HELP = `devicecheck <url> [options]
  --platforms ios,android   default both
  --hard-timeout 3m         per-session max lifetime (caps billing)
  --max-spend 0.20          refuse to run if worst case exceeds this (USD)
  --reviewer offline|llm    offline = pixel heuristics (not AI); llm needs DEVICECHECK_LLM_KEY + DEVICECHECK_LLM_MODEL
  --out ./devicecheck-out
  --yes                     actually create billable sessions (without it: dry run)
Env: RUN_CLOUD_API_KEY (never commit it), DEVICECHECK_LLM_BASE_URL optional.`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    platforms: { type: "string", default: "ios,android" },
    "hard-timeout": { type: "string", default: "3m" },
    "max-spend": { type: "string", default: "0.20" },
    reviewer: { type: "string", default: "offline" },
    out: { type: "string", default: "devicecheck-out" },
    yes: { type: "boolean", default: false },
    help: { type: "boolean", default: false },
  },
});
const url = positionals[0];
if (values.help || !url) { console.log(HELP); process.exit(url ? 0 : 1); }
if (!/^https?:\/\//.test(url)) { console.error("url must be http(s)"); process.exit(1); }
const platforms = values.platforms.split(",").map((s) => s.trim()).filter(Boolean);
if (platforms.some((p) => !["ios", "android"].includes(p))) { console.error("platforms: ios, android"); process.exit(1); }
const maxSpend = Number(values["max-spend"]);
const worst = worstCaseCost({ sessions: platforms.length, hardTimeout: values["hard-timeout"] });

if (worst > maxSpend) { console.error(`worst-case $${worst} exceeds --max-spend $${maxSpend}`); process.exit(1); }
if (!values.yes) {
  console.log(`DRY RUN. Would open ${url} on ${platforms.join(" + ")}; worst-case spend $${worst} (cap $${maxSpend}). Add --yes to run.`);
  process.exit(0);
}
if (!process.env.RUN_CLOUD_API_KEY) { console.error("RUN_CLOUD_API_KEY not set"); process.exit(1); }
const { Client } = await import("@run-cloud/sdk");
const reviewer = values.reviewer === "llm"
  ? new LlmReviewer({ apiKey: process.env.DEVICECHECK_LLM_KEY, model: process.env.DEVICECHECK_LLM_MODEL, baseUrl: process.env.DEVICECHECK_LLM_BASE_URL })
  : new OfflineReviewer();
const cap = await capture({ cloud: new Client(), url, platforms, hardTimeout: values["hard-timeout"], maxSpend, log: console.error });
await mkdir(values.out, { recursive: true });
for (const s of cap.shots) await writeFile(`${values.out}/${s.platform}.png`, s.png);
const review = cap.shots.length ? await reviewer.review(cap.shots) : { mode: "none", findings: [], summary: "No screenshots captured." };
await writeFile(`${values.out}/report.md`, renderReport({ url, review, capture: cap }));
console.log(`report: ${values.out}/report.md`);
process.exit(cap.errors.length ? 2 : 0);
