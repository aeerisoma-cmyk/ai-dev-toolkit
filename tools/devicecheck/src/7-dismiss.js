// Fresh simulators show first-run screens (Chrome sign-in, Safari tips). They
// hide the page under test, so we tap known dismiss buttons found through the
// accessibility tree before capturing. Labels are matched case-insensitively.
export const DISMISS_LABELS = [
  /^use without an account$/i,
  /^no,? thanks$/i,
  /^not now$/i,
  /^skip$/i,
  /^got it$/i,
  /^close$/i,
  /^dismiss$/i,
  /^maybe later$/i,
  /^accept (&|and) continue$/i,
];

export function flatten(nodes = []) {
  return nodes.flatMap((n) => [n, ...flatten(n.children)]);
}

/** Pick the first node that has bounds and a label matching a dismiss pattern. */
export function findDismissTarget(tree) {
  const nodes = flatten(tree?.roots);
  for (const re of DISMISS_LABELS) {
    const n = nodes.find((x) => x.bounds && typeof x.label === "string" && re.test(x.label.trim()));
    if (n) return n;
  }
  return null;
}

/** Tap up to `maxTaps` dismiss targets. Returns labels tapped (for the report). */
export async function dismissFirstRun(api, sessionId, { maxTaps = 3, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), settleMs = 1000 } = {}) {
  const tapped = [];
  for (let i = 0; i < maxTaps; i++) {
    let tree;
    try { tree = await api.accessibilityTree(sessionId); } catch { break; }
    const t = findDismissTarget(tree);
    if (!t || !tree.screen?.width || !tree.screen?.height) break;
    await api.tap(sessionId, {
      x: (t.bounds.x + t.bounds.width / 2) / tree.screen.width,
      y: (t.bounds.y + t.bounds.height / 2) / tree.screen.height,
    });
    tapped.push(t.label.trim());
    await sleep(settleMs);
  }
  return tapped;
}
