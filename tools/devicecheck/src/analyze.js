import { analyzeTree, summarizeIssues } from "./checks.js";
import { compareDevices } from "./compare.js";
import { DEVICES } from "./runner.js";

/** Group captured pages by URL and run checks + comparison. */
export function analyzePages(pages, thresholds = {}) {
  const byUrl = new Map();
  for (const p of pages) {
    const a = analyzeTree(p.tree, DEVICES[p.platform].analysis, thresholds, p.platform);
    (byUrl.get(p.url) ?? byUrl.set(p.url, []).get(p.url)).push({ ...p, ...a });
  }
  return [...byUrl].map(([url, devs]) => {
    const issues = devs.flatMap((d) => d.issues);
    return { url, devices: devs, findings: summarizeIssues(issues), comparison: compareDevices(devs) };
  });
}

/** Highest severity across all findings: 'error' | 'warn' | 'none'. */
export function worstSeverity(results, extra = []) {
  const sev = [...results.flatMap((r) => r.findings.map((f) => f.severity)), ...extra];
  return sev.includes("error") ? "error" : sev.includes("warn") ? "warn" : "none";
}

export function exitForFailOn(failOn, worst) {
  const rank = { none: 0, warn: 1, error: 2 };
  return failOn !== "none" && rank[worst] >= rank[failOn] ? 3 : 0;
}
