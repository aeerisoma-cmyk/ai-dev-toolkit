export function renderReport({ url, review, capture, startedAt = new Date().toISOString() }) {
  const L = [];
  L.push(`# devicecheck report`, "", `- URL: ${url}`, `- Time: ${startedAt}`);
  L.push(`- Reviewer mode: **${review.mode}**${review.model ? ` (${review.model})` : ""}`);
  L.push(`- Platforms captured: ${capture.shots.map((s) => s.platform).join(", ") || "none"}`);
  for (const [p, t] of Object.entries(capture.dismissed ?? {})) L.push(`- First-run screens dismissed on ${p}: ${t.join(", ")}`);
  L.push(`- Worst-case spend bound: $${capture.worstCaseUsd}`, "");
  if (review.mode.startsWith("offline")) L.push("> Offline mode uses pixel heuristics only. It is not an AI review.", "");
  L.push("## Summary", "", review.summary || "(none)", "", "## Findings", "");
  const order = { error: 0, warn: 1, info: 2 };
  for (const f of [...review.findings].sort((a, b) => order[a.severity] - order[b.severity]))
    L.push(`- [${f.severity}] ${f.platform}: ${f.text}`);
  if (!review.findings.length) L.push("- none");
  if (capture.errors.length) { L.push("", "## Errors", ""); for (const e of capture.errors) L.push(`- ${e.platform}: ${e.error}`); }
  return L.join("\n") + "\n";
}
