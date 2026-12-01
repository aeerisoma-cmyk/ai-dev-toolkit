// Layout checks computed from run.cloud's accessibility tree snapshot.
// Units: iOS bounds are points; Android bounds are physical pixels
// (https://docs.run.cloud/platform/accessibility-tree.md). We convert Android
// pixels to dp with a density that you can set; the default 2.625 (420 dpi,
// a common Pixel density) is an ASSUMPTION, not read from the device.
export const DEFAULTS = {
  iosMinTarget: 44,        // points, Apple HIG
  androidMinTargetDp: 48,  // dp, Material guidance
  androidDensity: 2.625,
  crowdGap: 8,             // min gap between two small targets, in pt/dp
  overflowTolerance: 2,
};

const INTERACTIVE_ROLES = new Set(["button", "link", "switch", "checkbox", "radio", "slider", "text-field", "tab", "menu-item"]);
const NAMEABLE_ROLES = new Set(["button", "link", "switch", "checkbox", "radio", "slider", "text-field", "image"]);

// Browser UI is not the page under test. On Android we scope to the web-view
// subtree when there is one. On iOS the tree is flat, so we drop the known
// Safari toolbar/status controls by label.
const IOS_BROWSER_CHROME = new Set(["Back", "Forward", "Page Menu", "Address", "refresh", "reload", "More", "Tabs", "Share", "Bookmarks", "Cellular", "Wi-Fi", "Reader Available", "Close"]);

export function pageNodes(tree, platform) {
  const all = flatten(tree.roots);
  if (platform === "android") {
    const wv = all.find((n) => n.role === "web-view");
    return wv ? flatten(wv.children) : all;
  }
  const H = tree.screen.height;
  const inBar = (n) => n.bounds && (n.bounds.y + n.bounds.height > H - 130 || n.bounds.y < 50);   // only the top status area or bottom toolbar
  return all.filter((n) => !(IOS_BROWSER_CHROME.has((n.label ?? "").trim()) && ["button", "text-field", "other"].includes(n.role) && inBar(n)) && !/battery power$/.test(n.label ?? ""));
}

export function flatten(nodes = []) {
  return nodes.flatMap((n) => [n, ...flatten(n.children)]);
}

const isInteractive = (n) => INTERACTIVE_ROLES.has(n.role) || n.states?.clickable === true;

/** Convert a node's bounds to dp/pt and test visibility. */
function geometry(n, tree, platform, cfg) {
  const b = n.bounds;
  if (!b || !(b.width > 0) || !(b.height > 0)) return null;
  const scale = platform === "android" ? cfg.androidDensity : 1;
  const sw = tree.screen.width, sh = tree.screen.height;
  const onScreen = b.x + b.width > 0 && b.x < sw && b.y + b.height > 0 && b.y < sh;
  return { x: b.x / scale, y: b.y / scale, w: b.width / scale, h: b.height / scale, onScreen, raw: b, sw, sh };
}

const nameOf = (n) => (n.label ?? n.value ?? n.native?.contentDescription ?? "").toString().replace(/\s+/g, " ").trim();
const short = (s, n = 40) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

/**
 * @returns {{issues: Issue[], metrics: object}} where Issue =
 *  { check, severity, platform, label, role, bounds (raw, screen units), detail }
 */
export function analyzeTree(tree, platform, config = {}, device = platform) {
  const cfg = { ...DEFAULTS, ...config };
  const isAndroid = platform === "android";
  const min = isAndroid ? cfg.androidMinTargetDp : cfg.iosMinTarget;
  const unit = isAndroid ? "dp" : "pt";
  const nodes = cfg.scope === "all" ? flatten(tree.roots) : pageNodes(tree, platform);
  const issues = [];
  const small = [];
  let interactive = 0, withBounds = 0;

  for (const n of nodes) {
    const g = geometry(n, tree, platform, cfg);
    if (!g) continue;
    withBounds++;
    const name = nameOf(n);
    const base = { platform: device, label: name, role: n.role, bounds: g.raw, screen: { width: g.sw, height: g.sh } };

    if (isInteractive(n) && g.onScreen && Math.min(g.w, g.h) > 4) {   // <=4 units: visually hidden (e.g. skip links)
      interactive++;
      const side = Math.min(g.w, g.h);
      if (side < min) {
        const issue = { ...base, check: "small-tap-target", severity: "warn", detail: `${g.w.toFixed(0)}x${g.h.toFixed(0)}${unit}, below ${min}${unit}` };
        issues.push(issue);
        small.push({ issue, g });
      }
      if (NAMEABLE_ROLES.has(n.role) && !name && n.role !== "image") {
        issues.push({ ...base, check: "missing-accessible-name", severity: "warn", detail: `${n.role} has no label for screen readers` });
      }
    }
    if (["text", "link", "button", "image", "text-field"].includes(n.role)) {
      const over = g.raw.x + g.raw.width - g.sw, under = -g.raw.x;
      if (g.raw.width > 0 && (over > cfg.overflowTolerance * (isAndroid ? cfg.androidDensity : 1) || under > cfg.overflowTolerance * (isAndroid ? cfg.androidDensity : 1)) && g.raw.y < g.sh && g.raw.y + g.raw.height > 0) {
        issues.push({ ...base, check: "horizontal-overflow", severity: "warn", detail: `extends ${(Math.max(over, under) / (isAndroid ? cfg.androidDensity : 1)).toFixed(0)}${unit} past the screen edge (verify: may be inside a horizontally scrollable area)` });
      }
    }
  }

  // Crowded: pairs of small targets with a tiny gap (easy to mis-tap).
  const crowded = new Set();
  for (let i = 0; i < small.length; i++) {
    for (let j = i + 1; j < small.length; j++) {
      const a = small[i].g, b = small[j].g;
      const gapX = Math.max(0, Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w));
      const gapY = Math.max(0, Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h));
      if (Math.hypot(gapX, gapY) < cfg.crowdGap) { crowded.add(i); crowded.add(j); }
    }
  }
  for (const i of crowded) issues.push({ ...small[i].issue, check: "crowded-tap-targets", detail: `small target within ${cfg.crowdGap}${unit} of another small target` });

  const smallCount = small.length;
  return {
    issues,
    metrics: {
      nodes: nodes.length,
      textNodes: nodes.filter((n) => n.bounds && ["text", "heading", "link"].includes(n.role)).length,
      nodesWithBounds: withBounds,
      interactive,
      smallTargets: smallCount,
      smallTargetRatio: interactive ? +(smallCount / interactive).toFixed(3) : 0,
      unnamedInteractive: issues.filter((i) => i.check === "missing-accessible-name").length,
      overflow: issues.filter((i) => i.check === "horizontal-overflow").length,
      crowded: crowded.size,
    },
  };
}

/** Collapse many issues of one kind into a single finding with counts and examples. */
export function summarizeIssues(issues, { examples = 3 } = {}) {
  const groups = new Map();
  for (const i of issues) {
    const k = `${i.platform}|${i.check}`;
    (groups.get(k) ?? groups.set(k, []).get(k)).push(i);
  }
  const findings = [];
  for (const [k, list] of groups) {
    const { platform, check, severity } = list[0];
    const ex = list.slice(0, examples).map((i) => (i.label ? `"${short(i.label)}" (${i.detail})` : `unlabeled ${i.role} (${i.detail})`)).join("; ");
    findings.push({ severity, platform, check, count: list.length, text: `${check}: ${list.length} element(s). e.g. ${ex}`, issues: list });
  }
  const order = { error: 0, warn: 1, info: 2 };
  return findings.sort((a, b) => order[a.severity] - order[b.severity] || b.count - a.count);
}
