import { DEVICES } from "./runner.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const b64 = (png) => Buffer.from(png).toString("base64");

/** Boxes (percent of screen) for issues, drawn over the screenshot. Overflow=red, others=amber. */
function overlay(issues, max = 150) {
  return issues.slice(0, max).map((i) => {
    const { bounds: b, screen: s } = i;
    const left = Math.max(0, (b.x / s.width) * 100), top = Math.max(0, (b.y / s.height) * 100);
    const w = Math.min(100 - left, (b.width / s.width) * 100), h = Math.min(100 - top, (b.height / s.height) * 100);
    if (w <= 0 || h <= 0 || top >= 100) return "";
    const cls = i.severity === "error" ? "box err" : "box warn";
    return `<div class="${cls}" title="${esc(i.check + ": " + (i.label || i.role))}" style="left:${left.toFixed(2)}%;top:${top.toFixed(2)}%;width:${w.toFixed(2)}%;height:${h.toFixed(2)}%"></div>`;
  }).join("");
}

export function renderHtml({ results, reviews = {}, capture, startedAt, title = "devicecheck report", embed = false }) {
  const css = `body{font:14px/1.45 system-ui,sans-serif;margin:24px;color:#1c1c1e;background:#fafafa}h1{margin:0 0 4px}h2{margin:32px 0 8px;word-break:break-all}
.meta{color:#555}.row{display:flex;gap:16px;align-items:flex-start;overflow-x:auto;padding:8px 0}.dev{flex:0 0 auto;width:260px}
.shot{position:relative;width:260px;border:1px solid #ccc;background:#fff}.shot img{display:block;width:100%}
.box{position:absolute;border:2px solid;box-sizing:border-box;pointer-events:auto}.warn{border-color:#f59e0b;background:#f59e0b22}.err{border-color:#dc2626;background:#dc262633}
table{border-collapse:collapse;margin:8px 0}td,th{border:1px solid #ddd;padding:4px 8px;text-align:left}th{background:#f0f0f0}
.error{color:#b91c1c;font-weight:600}.warnt{color:#b45309;font-weight:600}.info{color:#555}.note{background:#fff7e0;border:1px solid #f3d27a;padding:8px 12px;margin:8px 0}
ul{margin:4px 0}`;
  const out = [`<!doctype html><meta charset="utf-8"><title>${esc(title)}</title><style>${css}</style>`];
  out.push(`<h1>${esc(title)}</h1><div class="meta">${esc(startedAt)} · worst-case spend bound $${capture.worstCaseUsd}</div>`);
  out.push(`<div class="note">Amber/red boxes are elements found by accessibility-tree checks (small tap targets, overflow). Android size checks assume a screen density (default 2.625); iOS values are points.</div>`);
  for (const r of results) {
    out.push(`<h2>${esc(r.url)}</h2><div class="row">`);
    for (const d of r.devices) {
      out.push(`<div class="dev"><b>${esc(DEVICES[d.platform].label)}</b><div class="shot"><img alt="${esc(d.platform)} screenshot" src="${embed || !d.file ? "data:image/png;base64," + b64(d.png) : esc(d.file)}">${overlay(d.issues)}</div></div>`);
    }
    out.push(`</div>`);
    out.push(`<table><tr><th>device</th><th>nodes</th><th>interactive</th><th>small targets</th><th>crowded</th><th>unnamed</th><th>overflow</th></tr>`);
    for (const m of r.comparison.rows) out.push(`<tr><td>${esc(m.platform)}</td><td>${m.nodes}</td><td>${m.interactive}</td><td>${m.smallTargets} (${(m.smallTargetRatio * 100).toFixed(0)}%)</td><td>${m.crowded}</td><td>${m.unnamedInteractive}</td><td>${m.overflow}</td></tr>`);
    out.push(`</table>`);
    if (r.comparison.flags.length) out.push(`<b>Cross-device differences</b><ul>${r.comparison.flags.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>`);
    out.push(`<b>Findings</b><ul>${r.findings.map((f) => `<li><span class="${f.severity === "warn" ? "warnt" : f.severity}">[${f.severity}]</span> ${esc(f.platform)}: ${esc(f.text)}</li>`).join("") || "<li>none</li>"}</ul>`);
    const rv = reviews[r.url];
    if (rv) out.push(`<b>Visual review (${esc(rv.mode)}${rv.model ? ", " + esc(rv.model) : ""})</b><p>${esc(rv.summary)}</p><ul>${rv.findings.map((f) => `<li>[${esc(f.severity)}] ${esc(f.platform)}: ${esc(f.text)}</li>`).join("")}</ul>`);
  }
  if (capture.errors.length) out.push(`<h2>Errors</h2><ul>${capture.errors.map((e) => `<li class="error">${esc(e.platform)}${e.url ? " " + esc(e.url) : ""}: ${esc(e.error)}</li>`).join("")}</ul>`);
  return out.join("\n");
}
