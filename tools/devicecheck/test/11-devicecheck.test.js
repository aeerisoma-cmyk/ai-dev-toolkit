import test from "node:test";
import assert from "node:assert/strict";
import { makePng } from "./helpers.js";
import { decodePng } from "../src/png.js";
import { worstCaseCost, assertWithinBudget, parseDuration } from "../src/budget.js";
import { capture } from "../src/runner.js";
import { OfflineReviewer, LlmReviewer, parseReview } from "../src/reviewers.js";
import { renderReport } from "../src/report.js";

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
    delete: async (id) => { calls.push([p, "delete"]); if (failDelete) throw new Error("nope"); },
  });
  return { calls, ios: mk("ios"), android: mk("android") };
}
const opts = { url: "https://example.com", platforms: ["ios", "android"], maxSpend: 0.2, settleMs: 0, sleep: async () => {} };

test("capture releases every session and sets hardTimeout", async () => {
  const cloud = fakeCloud();
  const r = await capture({ cloud, ...opts });
  assert.equal(r.shots.length, 2);
  assert.deepEqual(r.released, ["ios-1", "android-1"]);
  assert.ok(cloud.calls.filter((c) => c[1] === "create").every((c) => c[2] === "3m"));
});

test("capture still releases after a failure and continues", async () => {
  const cloud = fakeCloud({ failShot: "ios" });
  const r = await capture({ cloud, ...opts });
  assert.equal(r.shots.length, 1);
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

test("report states mode and errors", () => {
  const md = renderReport({ url: "u", review: { mode: "offline-heuristic (not AI)", findings: [{ severity: "warn", platform: "ios", text: "x" }], summary: "s" }, capture: { shots: [{ platform: "ios" }], errors: [{ platform: "android", error: "e" }], worstCaseUsd: 0.12 } });
  assert.match(md, /not an AI review/);
  assert.match(md, /## Errors/);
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
