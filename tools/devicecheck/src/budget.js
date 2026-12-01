// Spend bounding. run.cloud meters iOS/Android sessions at a published
// per-active-minute rate (https://run.cloud/pricing). We cap each session with
// hardTimeout and refuse to start if the worst case exceeds --max-spend.
export const RATE_PER_MINUTE_USD = 0.02;

/** Parse "90s", "4m", "1h" to seconds. */
export function parseDuration(s) {
  const m = /^(\d+)(s|m|h)$/.exec(String(s).trim());
  if (!m) throw new Error(`bad duration: ${s}`);
  return Number(m[1]) * { s: 1, m: 60, h: 3600 }[m[2]];
}

/**
 * Worst-case cost. Every session is assumed to bill each started minute
 * (round up) for its full hard timeout, which is the pessimistic reading of
 * "per active minute".
 */
export function worstCaseCost({ sessions, hardTimeout, rate = RATE_PER_MINUTE_USD }) {
  const minutes = Math.ceil(parseDuration(hardTimeout) / 60);
  return +(sessions * minutes * rate).toFixed(4);
}

export function assertWithinBudget({ sessions, hardTimeout, maxSpend }) {
  const worst = worstCaseCost({ sessions, hardTimeout });
  if (worst > maxSpend) {
    throw new Error(
      `worst-case cost $${worst} exceeds --max-spend $${maxSpend}; lower --hard-timeout or platforms`,
    );
  }
  return worst;
}
