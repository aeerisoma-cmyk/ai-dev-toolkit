import test from "node:test";
import assert from "node:assert/strict";
import { makePng } from "./helpers.js";
import { decodePng } from "../src/png.js";
import { worstCaseCost, assertWithinBudget, parseDuration } from "../src/budget.js";
import { capture } from "../src/runner.js";
import { OfflineReviewer, LlmReviewer, parseReview } from "../src/reviewers.js";

const busy = makePng(40, 40, (x, y) => [(x * 6) & 255, (y * 6) & 255, (x * y) & 255]);
const blank = makePng(40, 40, () => [255, 255, 255]);

test("png decode roundtrip incl. sub filter", () => {
  const p = decodePng(makePng(5, 3, (x, y) => [x * 10, y * 20, 7], 1));
  assert.equal(p.width, 5);
  assert.deepEqual([...p.pixels.subarray(3, 6)], [10, 0, 7]);
  assert.throws(() => decodePng(Buffer.from("nope")));
});

test("budget math rounds up and enforces cap", () => {
  assert.equal(parseDuration("90s"), 90);
  assert.equal(worstCaseCost({ sessions: 2, hardTimeout: "3m" }), 0.12);
  assert.equal(worstCaseCost({ sessions: 2, hardTimeout: "90s" }), 0.08);
  assert.throws(() => assertWithinBudget({ sessions: 2, hardTimeout: "10m", maxSpend: 0.2 }), /exceeds/);
});

function fakeCloud({ failShot = null, failDelete = false } = {}) {
  const calls = [];
  const mk = (p) => ({
    create: async (o) => { calls.push([p, "create", o.hardTimeout]); return { id: `${p}-1` }; },
    openUrl: async (id, u) => { calls.push([p, "open", u]); },
    screenshot: async () => { if (failShot === p) throw new Error("boom"); return busy; },
    accessibilityTree: async () => ({ screen: { width: 400, height: 800 }, roots: [] }),
    tap: async () => {},
    delete: async (id) => { calls.push([p, "delete"]); if (failDelete) throw new Error("nope"); },
  });
  return { calls, ios: mk("ios"), android: mk("android") };
}
const opts = { urls: ["https://example.com"], platforms: ["ios", "android"], maxSpend: 0.2, settleMs: 0, sleep: async () => {} };

test("capture releases every session and sets hardTimeout", async () => {
  const cloud = fakeCloud();
  const r = await capture({ cloud, ...opts });
  assert.equal(r.pages.length, 2);
  assert.deepEqual(r.released, ["ios-1", "android-1"]);
  assert.ok(cloud.calls.filter((c) => c[1] === "create").every((c) => c[2] === "5m"));
});

test("capture still releases after a failure and continues", async () => {
  const cloud = fakeCloud({ failShot: "ios" });
  const r = await capture({ cloud, ...opts });
  assert.equal(r.pages.length, 1);
  assert.equal(r.errors[0].platform, "ios");
  assert.ok(cloud.calls.some((c) => c[0] === "ios" && c[1] === "delete"));
});

test("release failure is surfaced loudly", async () => {
  const r = await capture({ cloud: fakeCloud({ failDelete: true }), ...opts });
  assert.ok(r.errors.some((e) => /RELEASE FAILED/.test(e.error)));
});

test("capture refuses over-budget plans before creating anything", async () => {
  const cloud = fakeCloud();
  await assert.rejects(capture({ cloud, ...opts, hardTimeout: "30m" }), /exceeds/);
  assert.equal(cloud.calls.length, 0);
});

test("offline reviewer flags blank screens and labels itself not AI", async () => {
  const r = await new OfflineReviewer().review([{ platform: "ios", png: blank }, { platform: "android", png: busy }]);
  assert.match(r.mode, /not AI/);
  assert.ok(r.findings.some((f) => f.platform === "ios" && f.severity === "error"));
  assert.ok(!r.findings.some((f) => f.platform === "android" && f.severity === "error"));
});

test("parseReview tolerates fenced JSON and normalizes severity", () => {
  const r = parseReview('```json\n{"summary":"s","findings":[{"severity":"bad","platform":"ios","text":"t"}]}\n```');
  assert.equal(r.findings[0].severity, "info");
  assert.throws(() => parseReview("no json"));
});

test("LlmReviewer sends images with bearer key (mocked fetch, NOT a live AI validation)", async () => {
  let seen;
  const fetchImpl = async (u, init) => {
    seen = { u, init };
    return { ok: true, json: async () => ({ choices: [{ message: { content: '{"summary":"ok","findings":[{"severity":"warn","platform":"ios","text":"clipped"}]}' } }] }) };
  };
  const r = await new LlmReviewer({ apiKey: "k", model: "m", baseUrl: "https://x/v1/", fetchImpl }).review([{ platform: "ios", png: busy, url: "u" }]);
  assert.equal(seen.u, "https://x/v1/chat/completions");
  assert.equal(seen.init.headers.authorization, "Bearer k");
  const body = JSON.parse(seen.init.body);
  assert.equal(body.messages[0].content.filter((c) => c.type === "image_url").length, 1);
  assert.equal(r.mode, "llm");
  assert.throws(() => new LlmReviewer({ model: "m" }), /KEY/);
});

import { findDismissTarget, dismissFirstRun } from "../src/dismiss.js";
const tree = { screen: { width: 400, height: 800 }, roots: [{ role: "window", children: [
  { role: "button", label: "Add account to device", bounds: { x: 10, y: 600, width: 380, height: 40 }, children: [] },
  { role: "button", label: "Use without an account", bounds: { x: 100, y: 700, width: 200, height: 20 }, children: [] } ] }] };

test("dismiss target is found by label, ignoring unrelated buttons", () => {
  assert.equal(findDismissTarget(tree).label, "Use without an account");
  assert.equal(findDismissTarget({ roots: [{ label: "Buy now", bounds: { x: 0, y: 0, width: 1, height: 1 }, children: [] }] }), null);
});

test("dismissFirstRun taps normalized center, then stops when nothing matches", async () => {
  const taps = []; let reads = 0;
  const api = { accessibilityTree: async () => (reads++ === 0 ? tree : { screen: tree.screen, roots: [] }), tap: async (id, p) => taps.push(p) };
  const out = await dismissFirstRun(api, "s", { sleep: async () => {} });
  assert.deepEqual(out, ["Use without an account"]);
  assert.deepEqual(taps, [{ x: 0.5, y: 710 / 800 }]);
});

test("capture re-opens the URL after dismissing and records it", async () => {
  const cloud = fakeCloud(); let n = 0;
  cloud.ios.accessibilityTree = async () => (n++ === 0 ? tree : { screen: tree.screen, roots: [] });
  cloud.ios.tap = async () => {};
  const r = await capture({ cloud, ...opts, platforms: ["ios"] });
  assert.deepEqual(r.dismissed, { ios: ["Use without an account"] });
  assert.equal(cloud.calls.filter((c) => c[1] === "open").length, 2);
});

test("capture reuses one session per device for several URLs and records timings", async () => {
  const cloud = fakeCloud();
  const r = await capture({ cloud, ...opts, urls: ["https://a.test", "https://b.test"], platforms: ["ios", "android"], maxSpend: 0.3, hardTimeout: "5m" });
  assert.equal(r.pages.length, 4);
  assert.equal(cloud.calls.filter((c) => c[1] === "create").length, 2);
  assert.ok(typeof r.pages[0].timing.openMs === "number" && typeof r.pages[0].timing.treeMs === "number");
});

test("ipad uses the ios client with model ipad", async () => {
  const seen = [];
  const cloud = fakeCloud();
  const orig = cloud.ios.create; cloud.ios.create = async (o) => { seen.push(o.model); return orig(o); };
  await capture({ cloud, ...opts, platforms: ["ipad"] });
  assert.deepEqual(seen, ["ipad"]);
});

import { analyzeTree, summarizeIssues } from "../src/checks.js";
import { compareDevices } from "../src/compare.js";
import { analyzePages, worstSeverity, exitForFailOn } from "../src/analyze.js";
import { mergeConfig, validateConfig } from "../src/config.js";
import { renderHtml } from "../src/html.js";
import { renderReport, toJson } from "../src/report.js";
import { stats, bench } from "../src/bench.js";

const node = (role, label, x, y, w, h, extra = {}) => ({ role, label, bounds: { x, y, width: w, height: h }, states: { clickable: role === "link" || role === "button" }, children: [], ...extra });
const iosTree = { screen: { width: 400, height: 800, unit: "points" }, roots: [{ role: "application", label: "Safari", bounds: { x: 0, y: 0, width: 400, height: 800 }, states: {}, children: [
  node("link", "big", 10, 100, 200, 50),
  node("link", "tiny", 10, 200, 30, 16),
  node("link", "tiny2", 44, 200, 30, 16),       // 4pt gap from tiny: crowded
  node("link", null, 300, 300, 48, 48),           // unnamed but big enough
  node("text", "wide text", 300, 400, 200, 20),   // overflows 100pt
  node("button", "offscreen", 10, 2000, 10, 10),  // not on screen, ignored
] }] };

test("tree checks: small, crowded, unnamed, overflow; off-screen ignored", () => {
  const { issues, metrics } = analyzeTree(iosTree, "ios");
  const by = (c) => issues.filter((i) => i.check === c);
  assert.equal(by("small-tap-target").length, 2);
  assert.equal(by("crowded-tap-targets").length, 2);
  assert.equal(by("missing-accessible-name").length, 1);
  assert.equal(by("horizontal-overflow").length, 1);
  assert.equal(by("horizontal-overflow")[0].severity, "warn");
  assert.equal(metrics.interactive, 4);
  assert.equal(metrics.smallTargets, 2);
});

test("android pixels are converted with the density before comparing to 48dp", () => {
  const t = { screen: { width: 1080, height: 2400, unit: "pixels" }, roots: [node("button", "a", 0, 0, 100, 100), node("button", "b", 0, 500, 130, 130)] };
  const small = analyzeTree(t, "android").issues.filter((i) => i.check === "small-tap-target");
  assert.deepEqual(small.map((i) => i.label), ["a"]);          // 100px = 38dp < 48dp; 130px = 49.5dp ok
  const dense = analyzeTree(t, "android", { androidDensity: 1 }).issues.filter((i) => i.check === "small-tap-target");
  assert.equal(dense.length, 0);                                // at density 1 both are >= 48
});

test("summarizeIssues groups with counts and examples", () => {
  const f = summarizeIssues(analyzeTree(iosTree, "ios").issues);
  assert.ok(f.every((x, i) => i === 0 || x.severity === f[i - 1].severity || f[i - 1].severity === "error"));
  const small = f.find((x) => x.check === "small-tap-target");
  assert.equal(small.count, 2);
  assert.match(small.text, /"tiny"/);
});

test("compareDevices flags checks present on one device only", () => {
  const a = { platform: "ios", metrics: { interactive: 10 }, issues: [{ check: "small-tap-target" }] };
  const b = { platform: "android", metrics: { interactive: 3 }, issues: [] };
  const { flags } = compareDevices([a, b]);
  assert.ok(flags.some((x) => /small-tap-target appears on ios \(1\) but not on android/.test(x)));
  assert.ok(flags.some((x) => /count differs/.test(x)));
});

test("config merge precedence and validation", () => {
  const c = mergeConfig({ urls: ["https://a.test"], maxSpend: 1, thresholds: { iosMinTarget: 40 } }, { maxSpend: "0.5", reviewer: undefined });
  assert.equal(c.maxSpend, 0.5);
  assert.equal(c.reviewer, "offline");
  assert.equal(c.thresholds.iosMinTarget, 40);
  assert.deepEqual(validateConfig(c), []);
  assert.ok(validateConfig({ ...c, urls: ["ftp://x"], platforms: ["tv"], failOn: "x" }).length >= 3);
});

test("fail-on exit codes", () => {
  assert.equal(exitForFailOn("error", "warn"), 0);
  assert.equal(exitForFailOn("warn", "warn"), 3);
  assert.equal(exitForFailOn("none", "error"), 0);
  assert.equal(worstSeverity([{ findings: [{ severity: "warn" }] }]), "warn");
});

const pages = [
  { platform: "ios", url: "https://a.test", png: busy, tree: iosTree, timing: { openMs: 5 } },
  { platform: "android", url: "https://a.test", png: busy, tree: { screen: { width: 1080, height: 2400 }, roots: [node("button", "x<script>", 0, 0, 90, 90)] }, timing: { openMs: 6 } },
];
const cap = { pages, errors: [{ platform: "ipad", error: "e" }], dismissed: { ios: ["Close"] }, worstCaseUsd: 0.1 };

test("HTML report is self-contained, escapes content, draws overlays", () => {
  const results = analyzePages(pages);
  const html = renderHtml({ results, capture: cap, startedAt: "t" });
  assert.match(html, /data:image\/png;base64,/);
  assert.match(html, /class="box warn"/);
  assert.ok(!html.includes("<script>"));
  assert.match(html, /x&lt;script&gt;/);
  assert.match(html, /Errors/);
});

test("markdown and json reports carry findings, mode and timings", () => {
  const results = analyzePages(pages);
  const reviews = { "https://a.test": { mode: "offline-heuristic (not AI)", findings: [], summary: "s" } };
  const md = renderReport({ results, reviews, capture: cap });
  assert.match(md, /not an AI review|not AI/);
  assert.match(md, /First-run screens dismissed on ios: Close/);
  const j = toJson({ results, reviews, capture: cap, startedAt: "t" });
  assert.equal(j.results[0].timings.length, 2);
  assert.ok(!JSON.stringify(j).includes("base64"));
});

test("bench stats and loop releases every session", async () => {
  assert.deepEqual(stats([5, 1, 3, 2, 4]), { n: 5, min: 1, median: 3, p95: 5, max: 5, mean: 3 });
  const cloud = fakeCloud(); const r = await bench({ cloud, platforms: ["ios", "android"], runs: 2 });
  assert.equal(cloud.calls.filter((c) => c[1] === "delete").length, 4);
  assert.equal(r.ios.create.n, 2);
});

test("scope: Safari toolbar and Android browser chrome are not audited", () => {
  const t = { screen: { width: 400, height: 800 }, roots: [{ role: "application", label: "Safari", bounds: { x: 0, y: 0, width: 400, height: 800 }, states: {}, children: [
    node("button", "Page Menu", 94, 766, 40, 40), node("text-field", "Address", 136, 776, 120, 20), node("link", "tiny", 10, 100, 20, 10) ] }] };
  assert.deepEqual(analyzeTree(t, "ios").issues.filter((i) => i.check === "small-tap-target").map((i) => i.label), ["tiny"]);
  assert.equal(analyzeTree(t, "ios", { scope: "all" }).issues.filter((i) => i.check === "small-tap-target").length, 3);
  const a = { screen: { width: 1080, height: 2400 }, roots: [node("button", "Tabs", 0, 0, 40, 40), { role: "web-view", label: null, bounds: { x: 0, y: 130, width: 1080, height: 2000 }, states: {}, children: [node("link", "inpage", 5, 200, 40, 40)] }] };
  assert.deepEqual(analyzeTree(a, "android").issues.filter((i) => i.check === "small-tap-target").map((i) => i.label), ["inpage"]);
});

import { openSessions, installSignalCleanup } from "../src/runner.js";
test("signal cleanup deletes open sessions then exits 143", async () => {
  const deleted = []; openSessions.set("abc", { delete: async (id) => deleted.push(id) });
  const handlers = {}; let code;
  installSignalCleanup({ once: (s, f) => (handlers[s] = f), exit: (c) => (code = c) });
  await handlers.SIGTERM(); await new Promise((r) => setTimeout(r, 5));
  assert.deepEqual(deleted, ["abc"]); assert.equal(code, 143);
});

test("issues carry the device name (ipad vs ios) and hidden skip links are ignored", () => {
  const t = { screen: { width: 400, height: 800 }, roots: [node("link", "real", 10, 100, 20, 20), node("link", "Skip to content", 0, 0, 2, 2)] };
  const r = analyzeTree(t, "ios", {}, "ipad");
  assert.deepEqual(r.issues.map((i) => i.platform), ["ipad"]);
  assert.equal(r.issues.length, 1);
});

test("offline reviewer does not call a text page blank when the tree shows text", async () => {
  const r = await new OfflineReviewer().review([{ platform: "ios", png: blank, textNodes: 5 }]);
  assert.ok(!r.findings.some((f) => f.severity === "error"));
});

test("html references screenshot files unless embed is set", () => {
  const res = analyzePages([{ ...pages[0], file: "a.png" }]);
  assert.match(renderHtml({ results: res, capture: cap, startedAt: "t" }), /src="a\.png"/);
  assert.match(renderHtml({ results: res, capture: cap, startedAt: "t", embed: true }), /base64,/);
});

test("capture retakes a blank screenshot when the tree shows text", async () => {
  const cloud = fakeCloud(); let n = 0;
  cloud.ios.screenshot = async () => (n++ === 0 ? blank : busy);
  cloud.ios.accessibilityTree = async () => ({ screen: { width: 400, height: 800 }, roots: [node("text", "a", 0, 0, 10, 10), node("text", "b", 0, 20, 10, 10), node("link", "c", 0, 40, 10, 10)] });
  const r = await capture({ cloud, ...opts, platforms: ["ios"] });
  assert.equal(r.pages[0].timing.retakes, 1);
  assert.equal(n, 2);
});

import { withRetry } from "../src/runner.js";
test("withRetry retries then succeeds, and throws after the last try", async () => {
  let n = 0; const sleep = async () => {};
  assert.equal(await withRetry(async () => { if (++n < 3) throw new Error("503"); return "ok"; }, { tries: 3, sleep }), "ok");
  await assert.rejects(withRetry(async () => { throw new Error("x"); }, { tries: 2, sleep }), /x/);
});
test("release is retried when the first delete fails", async () => {
  const cloud = fakeCloud(); let d = 0; const orig = cloud.ios.delete;
  cloud.ios.delete = async (id) => { if (d++ < 1) throw new Error("503"); return orig(id); };
  const r = await capture({ cloud, ...opts, platforms: ["ios"], sleep: async () => {} });
  assert.deepEqual(r.released, ["ios-1"]);
  assert.equal(r.errors.length, 0);
});
