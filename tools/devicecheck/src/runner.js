import { assertWithinBudget } from "./budget.js";
import { dismissFirstRun } from "./dismiss.js";
import { flatten } from "./checks.js";
import { decodePng, imageStats } from "./png.js";

export const DEVICES = {
  ios: { client: "ios", options: {}, analysis: "ios", label: "iPhone (iOS Simulator)" },
  ipad: { client: "ios", options: { model: "ipad" }, analysis: "ios", label: "iPad (iOS Simulator)" },
  android: { client: "android", options: {}, analysis: "android", label: "Android Emulator (Pixel)" },
};

const now = () => performance.now();
const textCount = (tree) => flatten(tree.roots).filter((n) => n.bounds && ["text", "heading", "link"].includes(n.role)).length;
function shotLooksBlank(png) { try { const st = imageStats(decodePng(png)); return st.analyzed && st.dominantRatio > 0.97; } catch { return false; } }

/** Sessions currently open, so a Ctrl-C or SIGTERM still releases them. */
/** Retry a call that may fail transiently (503 capacity, brief 401s seen live). */
export async function withRetry(fn, { tries = 3, delayMs = 1500, sleep = (m) => new Promise((r) => setTimeout(r, m)) } = {}) {
  let last;
  for (let i = 0; i < tries; i++) {
    try { return await fn(); } catch (e) { last = e; if (i < tries - 1) await sleep(delayMs * (i + 1)); }
  }
  throw last;
}

export const openSessions = new Map();
export function installSignalCleanup(proc = process) {
  const handler = async (sig) => {
    for (const [id, api] of openSessions) { try { await api.delete(id); } catch {} }
    openSessions.clear();
    proc.exit(sig === "SIGINT" ? 130 : 143);
  };
  proc.once("SIGINT", () => handler("SIGINT"));
  proc.once("SIGTERM", () => handler("SIGTERM"));
}
const ms = (t0) => Math.round(now() - t0);

async function toBytes(png) {
  if (png instanceof Uint8Array) return png;
  if (png?.arrayBuffer) return new Uint8Array(await png.arrayBuffer());
  if (png instanceof ArrayBuffer) return new Uint8Array(png);
  return new Uint8Array(png);
}

/**
 * One session per device, reused for every URL. Each session is created with a
 * hardTimeout (caps billing) and deleted in `finally`. Per-step timings are
 * measured, not estimated.
 */
export async function capture({ cloud, urls, platforms, hardTimeout = "5m", maxSpend, settleMs = 4000, dismiss = true, sleep = (s) => new Promise((r) => setTimeout(r, s)), log = () => {} }) {
  const worst = assertWithinBudget({ sessions: platforms.length, hardTimeout, maxSpend });
  log(`worst-case spend $${worst} (cap $${maxSpend})`);
  const pages = [], errors = [], released = [], dismissed = {}, sessions = [];
  for (const platform of platforms) {   // sequential: one billing session at a time
    const dev = DEVICES[platform];
    const api = cloud[dev.client];
    let session;
    const t = { platform };
    try {
      let t0 = now();
      session = await withRetry(() => api.create({ displayName: `devicecheck ${platform}`, inactivityTimeout: "60s", hardTimeout, ...dev.options }), { tries: 2, sleep });
      openSessions.set(session.id, api);
      t.createMs = ms(t0);
      sessions.push({ platform, id: session.id });
      log(`${platform}: session ${session.id} (create ${t.createMs}ms)`);
      let first = true;
      for (const url of urls) {
        const timing = {};
        try {
          t0 = now(); await api.openUrl(session.id, url); timing.openMs = ms(t0);
          await sleep(settleMs);
          if (first && dismiss) {
            const tapped = await dismissFirstRun(api, session.id, { sleep, settleMs: Math.min(settleMs, 1000) });
            if (tapped.length) { dismissed[platform] = tapped; await api.openUrl(session.id, url); await sleep(settleMs); }
          }
          first = false;
          t0 = now(); const tree = await api.accessibilityTree(session.id); timing.treeMs = ms(t0);
          t0 = now(); let png = await toBytes(await api.screenshot(session.id)); timing.screenshotMs = ms(t0);
          // A blank frame while the tree shows text means the page had not painted yet: wait and retake.
          timing.retakes = 0;
          while (timing.retakes < 2 && shotLooksBlank(png) && textCount(tree) >= 3) {
            await sleep(2500); png = await toBytes(await api.screenshot(session.id)); timing.retakes++;
          }
          pages.push({ platform, url, png, tree, timing });
        } catch (e) {
          errors.push({ platform, url, error: String(e.message ?? e) });
        }
      }
    } catch (e) {
      errors.push({ platform, error: String(e.message ?? e) });
    } finally {
      if (session) {
        try { await withRetry(() => api.delete(session.id), { tries: 4, sleep }); released.push(session.id); openSessions.delete(session.id); }
        catch (e) { errors.push({ platform, error: `RELEASE FAILED for ${session.id}: ${e.message}. Release it in the dashboard.` }); }
      }
    }
  }
  return { pages, errors, released, dismissed, sessions, worstCaseUsd: worst };
}
