import { readFile } from "node:fs/promises";

export const DEFAULT_CONFIG = {
  urls: [],
  platforms: ["ios", "android"],
  hardTimeout: "5m",
  maxSpend: 0.2,
  reviewer: "offline",
  failOn: "none",              // none | warn | error: exit code 3 if findings at/above this level
  settleMs: 4000,
  thresholds: {},              // see src/checks.js DEFAULTS
};

export function validateConfig(c) {
  const errs = [];
  if (!Array.isArray(c.urls) || !c.urls.length) errs.push("urls: need at least one http(s) URL");
  else for (const u of c.urls) if (!/^https?:\/\//.test(u)) errs.push(`urls: not http(s): ${u}`);
  for (const p of c.platforms) if (!["ios", "ipad", "android"].includes(p)) errs.push(`platforms: unknown "${p}" (ios, ipad, android)`);
  if (!["offline", "llm"].includes(c.reviewer)) errs.push(`reviewer: "${c.reviewer}" (offline | llm)`);
  if (!["none", "warn", "error"].includes(c.failOn)) errs.push(`failOn: "${c.failOn}" (none | warn | error)`);
  if (!(Number(c.maxSpend) > 0)) errs.push("maxSpend must be a positive number (USD)");
  return errs;
}

export async function loadConfig(path) {
  return JSON.parse(await readFile(path, "utf8"));
}

/** Precedence: defaults < config file < CLI flags (only flags that were given). */
export function mergeConfig(file = {}, flags = {}) {
  const out = { ...DEFAULT_CONFIG, ...file, thresholds: { ...DEFAULT_CONFIG.thresholds, ...(file.thresholds ?? {}) } };
  for (const [k, v] of Object.entries(flags)) if (v !== undefined) out[k] = v;
  out.maxSpend = Number(out.maxSpend);
  return out;
}
