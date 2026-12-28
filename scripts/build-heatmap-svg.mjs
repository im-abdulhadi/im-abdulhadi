#!/usr/bin/env node
/**
 * Renders assets/contribution-heatmap.svg from data/contributions.json
 * in Abdul Hadi's obsidian-indigo portfolio palette.
 */
import fs from "node:fs";
import path from "node:path";

const INPUT = process.env.INPUT_PATH || "data/contributions.json";
const OUTPUT = process.env.OUTPUT_PATH || "assets/contribution-heatmap.svg";

const data = JSON.parse(fs.readFileSync(path.resolve(INPUT), "utf8"));
const days = data.days || [];
const total = days.reduce((s, d) => s + (d.count || 0), 0);
const activeDays = days.filter((d) => (d.count || 0) > 0).length;

let cur = 0;
let longest = 0;
for (const d of days) {
  if ((d.count || 0) > 0) {
    cur += 1;
    if (cur > longest) longest = cur;
  } else {
    cur = 0;
  }
}

const LEVELS = ["#151827", "#262463", "#4338ca", "#635bff", "#38bdf8"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const firstDow = days.length ? new Date(days[0].date + "T00:00:00Z").getUTCDay() : 0;
let cells = "";
let monthLabels = "";
let lastMonth = -1;

days.forEach((d, idx) => {
  const pos = idx + firstDow;
  const w = Math.floor(pos / 7);
  const r = pos % 7;
  const x = 72 + w * 20;
  const y = 128 + r * 18;
  const lv = Math.max(0, Math.min(4, d.level || 0));
  cells += `<rect x="${x}" y="${y}" width="14" height="14" rx="3" fill="${LEVELS[lv]}"><title>${d.date}: ${d.count} contribution(s)</title></rect>`;
  const m = Number(d.date.slice(5, 7)) - 1;
  if (r === 0 && m !== lastMonth && w < 51) {
    lastMonth = m;
    monthLabels += `<text x="${x}" y="118" font-family='ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' font-size="9.8" fill="#747a94">${MONTHS[m]}</text>`;
  }
});

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 300" width="1200" height="300" role="img" aria-label="GitHub contribution heatmap for ${esc(data.login)}">
  <defs>
    <linearGradient id="ht-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#12141e"/>
      <stop offset="100%" stop-color="#0b0c12"/>
    </linearGradient>
    <radialGradient id="ht-glow" cx="82%" cy="18%" r="55%">
      <stop offset="0%" stop-color="#635bff" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#0b0c12" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="300" rx="18" fill="url(#ht-bg)" stroke="#8e8bff" stroke-opacity="0.22"/>
  <rect width="1200" height="300" rx="18" fill="url(#ht-glow)"/>
  <text x="40" y="38" font-family='ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' font-size="10" letter-spacing="2.2" fill="#38bdf8">COMMIT LOG · LIVE GITHUB ACTIVITY</text>
  <text x="40" y="74" font-family='"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' font-size="26" font-weight="700" letter-spacing="-0.6" fill="#eef0f6">A year of building, <tspan font-family='Georgia, serif' font-weight="400" font-style="italic" fill="#8e8bff">one square at a time.</tspan></text>
  <g transform="translate(768, 36)" font-family='ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'>
    <text x="0" y="0" font-size="9.5" letter-spacing="1.6" fill="#747a94">CONTRIBUTIONS</text>
    <text x="0" y="34" font-family='"Plus Jakarta Sans", sans-serif' font-size="28" font-weight="800" fill="#eef0f6">${total.toLocaleString()}</text>
    <text x="128" y="0" font-size="9.5" letter-spacing="1.6" fill="#747a94">ACTIVE DAYS</text>
    <text x="128" y="34" font-family='"Plus Jakarta Sans", sans-serif' font-size="28" font-weight="800" fill="#38bdf8">${activeDays}</text>
    <text x="242" y="0" font-size="9.5" letter-spacing="1.6" fill="#747a94">LONGEST STREAK</text>
    <text x="242" y="34" font-family='"Plus Jakarta Sans", sans-serif' font-size="28" font-weight="800" fill="#8e8bff">${longest}</text>
  </g>
  ${monthLabels}
  <text x="36" y="156" font-family='ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' font-size="9.5" fill="#747a94">Mon</text>
  <text x="36" y="192" font-family='ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' font-size="9.5" fill="#747a94">Wed</text>
  <text x="36" y="228" font-family='ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' font-size="9.5" fill="#747a94">Fri</text>
  ${cells}
  <text x="40" y="276" font-family='ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' font-size="9.5" fill="#747a94">source: public GitHub contribution calendar for @${esc(data.login)} · updated ${esc((data.fetchedAt || "").slice(0, 10))}</text>
  <g transform="translate(1010, 265)">
    <text x="0" y="10" font-family='ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' font-size="9.5" fill="#747a94">Less</text>
    ${LEVELS.map((c, i) => `<rect x="${34 + i * 16}" y="0" width="12" height="12" rx="3" fill="${c}"/>`).join("")}
    <text x="118" y="10" font-family='ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' font-size="9.5" fill="#747a94">More</text>
  </g>
</svg>
`;

const outFile = path.resolve(OUTPUT);
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, svg, "utf8");
console.log(`Rendered ${OUTPUT} (${total} contributions, ${activeDays} active days, ${longest}-day streak)`);
