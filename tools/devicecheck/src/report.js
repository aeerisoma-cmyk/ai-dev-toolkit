export function renderReport({ results, reviews = {}, capture, startedAt = new Date().toISOString() }) {
  const L = ["# devicecheck report", "", `- Time: ${startedAt}`, `- URLs: ${results.length}`, `- Devices: ${[...new Set(capture.pages.map((p) => p.platform))].join(", ") || "none"}`, `- Worst-case spend bound: $${capture.worstCaseUsd}`];
  for (const [p, t] of Object.entries(capture.dismissed ?? {})) L.push(`- First-run screens dismissed on ${p}: ${t.join(", ")}`);
  for (const r of results) {
    L.push("", `## ${r.url}`, "", "| device | nodes | interactive | small targets | crowded | unnamed | overflow |", "|---|---|---|---|---|---|---|");
    for (const m of r.comparison.rows) L.push(`| ${m.platform} | ${m.nodes} | ${m.interactive} | ${m.smallTargets} (${(m.smallTargetRatio * 100).toFixed(0)}%) | ${m.crowded} | ${m.unnamedInteractive} | ${m.overflow} |`);
    if (r.comparison.flags.length) { L.push("", "Cross-device differences:"); for (const f of r.comparison.flags) L.push(`- ${f}`); }
    L.push("", "Findings:");
    for (const f of r.findings) L.push(`- [${f.severity}] ${f.platform}: ${f.text}`);
    if (!r.findings.length) L.push("- none");
    const rv = reviews[r.url];
    if (rv) {
      L.push("", `Visual review, mode **${rv.mode}**${rv.model ? ` (${rv.model})` : ""}: ${rv.summary}`);
      if (rv.mode.startsWith("offline")) L.push("(Offline mode is pixel heuristics only. It is not an AI review.)");
      for (const f of rv.findings) L.push(`- [${f.severity}] ${f.platform}: ${f.text}`);
    }
  }
  if (capture.errors.length) { L.push("", "## Errors"); for (const e of capture.errors) L.push(`- ${e.platform}${e.url ? " " + e.url : ""}: ${e.error}`); }
  return L.join("\n") + "\n";
}

/** Machine-readable output for CI. Screenshots/trees omitted. */
export function toJson({ results, reviews = {}, capture, startedAt }) {
  return {
    startedAt,
    worstCaseUsd: capture.worstCaseUsd,
    errors: capture.errors,
    dismissed: capture.dismissed,
    results: results.map((r) => ({
      url: r.url,
      metrics: r.comparison.rows,
      differences: r.comparison.flags,
      findings: r.findings.map(({ issues, ...f }) => f),
      review: reviews[r.url] ?? null,
      timings: r.devices.map((d) => ({ platform: d.platform, ...d.timing })),
    })),
  };
}
