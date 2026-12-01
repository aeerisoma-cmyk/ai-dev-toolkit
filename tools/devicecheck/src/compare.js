/** Cross-device comparison for one URL. `results` = [{platform, metrics, issues}] */
export function compareDevices(results) {
  const rows = results.map((r) => ({ platform: r.platform, ...r.metrics }));
  const flags = [];
  const checks = ["small-tap-target", "missing-accessible-name", "horizontal-overflow", "crowded-tap-targets"];
  for (const c of checks) {
    const per = results.map((r) => ({ platform: r.platform, n: r.issues.filter((i) => i.check === c).length }));
    const hit = per.filter((p) => p.n > 0), miss = per.filter((p) => p.n === 0);
    if (hit.length && miss.length) {
      flags.push(`${c} appears on ${hit.map((p) => `${p.platform} (${p.n})`).join(", ")} but not on ${miss.map((p) => p.platform).join(", ")}`);
    }
  }
  const ints = results.map((r) => r.metrics.interactive);
  if (results.length > 1 && Math.max(...ints) > 0 && Math.min(...ints) / Math.max(...ints) < 0.5) {
    flags.push(`interactive element count differs a lot across devices (${results.map((r) => `${r.platform}: ${r.metrics.interactive}`).join(", ")}); content or layout may differ`);
  }
  return { rows, flags };
}
