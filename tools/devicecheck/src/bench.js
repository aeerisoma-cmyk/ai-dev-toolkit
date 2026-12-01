import { DEVICES, openSessions, withRetry } from "./runner.js";

const now = () => performance.now();
export function stats(xs) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b), q = (p) => s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)];
  return { n: s.length, min: s[0], median: q(0.5), p95: q(0.95), max: s[s.length - 1], mean: Math.round(s.reduce((a, b) => a + b, 0) / s.length) };
}

/**
 * Measure real session latency. Each run = create -> openUrl -> screenshot -> delete,
 * sessions are deleted in finally. Results are measurements of YOUR account at
 * the time you run it, not a guarantee.
 */
export async function bench({ cloud, platforms, runs, url = "https://example.com", hardTimeout = "2m", log = () => {} }) {
  const out = {};
  for (const platform of platforms) {
    const dev = DEVICES[platform], api = cloud[dev.client];
    const m = { createMs: [], openMs: [], screenshotMs: [], treeMs: [], sessionMs: [], failures: [] };
    for (let i = 0; i < runs; i++) {
      let s; const t0 = now();
      try {
        let t = now(); s = await api.create({ inactivityTimeout: "60s", hardTimeout, displayName: `devicecheck bench ${platform}`, ...dev.options }); m.createMs.push(Math.round(now() - t)); openSessions.set(s.id, api);
        t = now(); await api.openUrl(s.id, url); m.openMs.push(Math.round(now() - t));
        t = now(); await api.screenshot(s.id); m.screenshotMs.push(Math.round(now() - t));
        t = now(); await api.accessibilityTree(s.id); m.treeMs.push(Math.round(now() - t));
      } catch (e) { m.failures.push(String(e.message ?? e)); }
      finally { if (s) { try { await withRetry(() => api.delete(s.id), { tries: 4 }); openSessions.delete(s.id); } catch (e) { m.failures.push(`RELEASE FAILED ${s.id}: ${e.message}`); } } }
      m.sessionMs.push(Math.round(now() - t0));
      log(`${platform} run ${i + 1}/${runs}`);
    }
    out[platform] = { create: stats(m.createMs), openUrl: stats(m.openMs), screenshot: stats(m.screenshotMs), accessibilityTree: stats(m.treeMs), wholeRun: stats(m.sessionMs), failures: m.failures };
  }
  return out;
}

export function benchMarkdown(r, { runs, url }) {
  const L = [`| device | step | n | min ms | median ms | p95 ms | max ms |`, `|---|---|---|---|---|---|---|`];
  for (const [p, v] of Object.entries(r)) for (const [step, s] of Object.entries(v)) if (step !== "failures" && s) L.push(`| ${p} | ${step} | ${s.n} | ${s.min} | ${s.median} | ${s.p95} | ${s.max} |`);
  const f = Object.entries(r).flatMap(([p, v]) => v.failures.map((x) => `- ${p}: ${x}`));
  return `# devicecheck bench\n\nURL: ${url}, runs per device: ${runs}\n\n${L.join("\n")}\n${f.length ? `\nFailures:\n${f.join("\n")}\n` : ""}`;
}
