import { assertWithinBudget } from "./budget.js";
import { dismissFirstRun } from "./dismiss.js";


/**
 * Capture one screenshot per platform. `cloud` is an @run-cloud/sdk Client
 * (or a test double). Every session is deleted in `finally`, even on failure,
 * and each is created with a hard timeout so it cannot bill past the budget.
 */
export async function capture({ cloud, url, platforms, hardTimeout = "3m", maxSpend, settleMs = 4000, dismiss = true, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), log = () => {} }) {
  const worst = assertWithinBudget({ sessions: platforms.length, hardTimeout, maxSpend });
  log(`worst-case spend $${worst} (cap $${maxSpend})`);
  const shots = [], errors = [], released = [], dismissed = {};
  for (const platform of platforms) {   // sequential: only one session billing at a time
    const api = cloud[platform];
    let session;
    try {
      session = await api.create({ displayName: `devicecheck ${platform}`, inactivityTimeout: "60s", hardTimeout });
      log(`${platform}: session ${session.id}`);
      await api.openUrl(session.id, url);
      await sleep(settleMs);
      if (dismiss) {
        const tapped = await dismissFirstRun(api, session.id, { sleep, settleMs: Math.min(settleMs, 1000) });
        if (tapped.length) { dismissed[platform] = tapped; await api.openUrl(session.id, url); await sleep(settleMs); }
      }
      let png = await api.screenshot(session.id);
      if (png && !(png instanceof Uint8Array) && png.arrayBuffer) png = new Uint8Array(await png.arrayBuffer());
      else if (png instanceof ArrayBuffer) png = new Uint8Array(png);
      shots.push({ platform, url, png });
    } catch (e) {
      errors.push({ platform, error: String(e.message ?? e) });
    } finally {
      if (session) {
        try { await api.delete(session.id); released.push(session.id); }
        catch (e) { errors.push({ platform, error: `RELEASE FAILED for ${session.id}: ${e.message}. Release it in the dashboard.` }); }
      }
    }
  }
  return { shots, errors, released, dismissed, worstCaseUsd: worst };
}
