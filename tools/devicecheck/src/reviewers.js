import { decodePng, imageStats } from "./png.js";

/**
 * A reviewer takes [{platform, png: Uint8Array, url}] and returns
 * { mode, model?, findings: [{severity, platform, text}], summary }.
 * `mode` is always reported so offline output is never mistaken for AI output.
 */

/** Offline pixel heuristics. NOT AI. Catches blank pages, load failures and aspect issues. */
export class OfflineReviewer {
  async review(shots) {
    const findings = [];
    for (const s of shots) {
      let st;
      try { st = imageStats(decodePng(s.png)); } catch (e) {
        findings.push({ severity: "error", platform: s.platform, text: `screenshot unreadable: ${e.message}` });
        continue;
      }
      if (!st.analyzed) {
        findings.push({ severity: "info", platform: s.platform, text: `${st.width}x${st.height}; pixel format not analyzable offline` });
        continue;
      }
      if (st.dominantRatio > 0.85 && s.textNodes >= 3) findings.push({ severity: "info", platform: s.platform, text: `mostly plain background (${(st.dominantRatio * 100).toFixed(0)}%) but ${s.textNodes} text/link elements are on screen, so not blank` });
      else if (st.dominantRatio > 0.97) findings.push({ severity: "error", platform: s.platform, text: `page looks blank or still loading (${(st.dominantRatio * 100).toFixed(1)}% one color)` });
      else if (st.dominantRatio > 0.85) findings.push({ severity: "warn", platform: s.platform, text: `very little content on screen (${(st.dominantRatio * 100).toFixed(0)}% one color)` });
      if (st.darkRatio > 0.9) findings.push({ severity: "warn", platform: s.platform, text: "screen is almost entirely dark; check dark-mode contrast" });
      findings.push({ severity: "info", platform: s.platform, text: `${st.width}x${st.height}px, ${st.distinctColors} color buckets` });
    }
    const bad = findings.filter((f) => f.severity !== "info").length;
    return { mode: "offline-heuristic (not AI)", findings, summary: bad ? `${bad} possible issue(s) found by pixel heuristics.` : "No pixel-level problems detected. This check cannot judge layout or text." };
  }
}

const PROMPT = `You review mobile screenshots of the same web page rendered on different devices.
Return ONLY JSON: {"summary": string, "findings": [{"severity": "error"|"warn"|"info", "platform": string, "text": string}]}.
Look for clipped or overlapping text, horizontal overflow, tiny tap targets, unreadable contrast, broken images, layout differences between platforms, and cookie/consent overlays that hide content. Only report what you can see.`;

/** Extract the first JSON object from model text. */
export function parseReview(text) {
  const m = /\{[\s\S]*\}/.exec(text);
  if (!m) throw new Error("reviewer returned no JSON");
  const j = JSON.parse(m[0]);
  if (!Array.isArray(j.findings)) throw new Error("reviewer JSON missing findings");
  const sev = new Set(["error", "warn", "info"]);
  return {
    summary: String(j.summary ?? ""),
    findings: j.findings.map((f) => ({
      severity: sev.has(f.severity) ? f.severity : "info",
      platform: String(f.platform ?? "all"),
      text: String(f.text ?? ""),
    })),
  };
}

/** Vision LLM via any OpenAI-compatible /chat/completions endpoint. Needs a user-supplied key. */
export class LlmReviewer {
  constructor({ apiKey, baseUrl = "https://api.openai.com/v1", model, fetchImpl = globalThis.fetch }) {
    if (!apiKey) throw new Error("LlmReviewer needs DEVICECHECK_LLM_KEY");
    if (!model) throw new Error("LlmReviewer needs DEVICECHECK_LLM_MODEL");
    Object.assign(this, { apiKey, baseUrl: baseUrl.replace(/\/$/, ""), model, fetchImpl });
  }
  async review(shots) {
    const content = [{ type: "text", text: PROMPT + `\nURL: ${shots[0]?.url ?? ""}\nPlatforms in order: ${shots.map((s) => s.platform).join(", ")}` }];
    for (const s of shots) {
      content.push({ type: "image_url", image_url: { url: `data:image/png;base64,${Buffer.from(s.png).toString("base64")}` } });
    }
    const res = await this.fetchImpl(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ model: this.model, messages: [{ role: "user", content }], temperature: 0 }),
    });
    if (!res.ok) throw new Error(`LLM request failed: HTTP ${res.status}`);
    const data = await res.json();
    const parsed = parseReview(data.choices?.[0]?.message?.content ?? "");
    return { mode: "llm", model: this.model, ...parsed };
  }
}
