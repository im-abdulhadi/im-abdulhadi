#!/usr/bin/env node
/**
 * Renders mobile-first edge-to-edge assets/contribution-heatmap.svg (680x250)
 * from data/contributions.json with an animated serpentine snake.
 */
import fs from "node:fs";
import path from "node:path";

const INPUT = process.env.INPUT_PATH || "data/contributions.json";
const OUTPUT = process.env.OUTPUT_PATH || "assets/contribution-heatmap.svg";

const data = JSON.parse(fs.readFileSync(path.resolve(INPUT), "utf8"));
const days = data.days || [];
let total = 0, active = 0, run = 0, best = 0;
for (const d of days) {
  const c = d.count || 0;
  total += c;
  if (c > 0) {
    active++;
    if (++run > best) best = run;
  } else {
    run = 0;
  }
}

const LEVELS = ["#151a30", "#2d2a78", "#4f46e5", "#635bff", "#38bdf8"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const CELL = 10, GAP = 2, STEP = CELL + GAP, GX = 22, GY = 122;
const firstDow = days.length ? new Date(`${days[0].date}T00:00:00Z`).getUTCDay() : 0;
const weeksCount = days.length ? Math.floor((days.length - 1 + firstDow) / 7) + 1 : 53;

const route = [[GX + CELL / 2, GY + CELL / 2 - STEP]];
for (let w = 0; w < weeksCount; w++) {
  for (let r = 0; r < 7; r++) {
    const dow = w % 2 === 0 ? r : 6 - r;
    route.push([GX + w * STEP + CELL / 2, GY + dow * STEP + CELL / 2]);
  }
}
const lastW = weeksCount - 1;
const lastDow = lastW % 2 === 0 ? 6 : 0;
route.push([GX + (lastW + 1) * STEP + CELL / 2, GY + lastDow * STEP + CELL / 2]);
const routeD = "M" + route.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L");

const SNAKE_DT = 0.045;
const runTime = (route.length - 1) * SNAKE_DT;
const loop = runTime + 2.4;
const runFrac = (runTime / loop).toFixed(4);

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let cellsXml = "";
let monthLabels = "";
let lastM = -1;
days.forEach((d, i) => {
  const pos = i + firstDow;
  const w = Math.floor(pos / 7);
  const dow = pos % 7;
  const x = GX + w * STEP;
  const y = GY + dow * STEP;
  const lv = Math.max(0, Math.min(4, d.level || 0));
  const col = LEVELS[lv];
  const m = Number(d.date.slice(5, 7)) - 1;
  if (m !== lastM && w < 51) {
    lastM = m;
    monthLabels += `<text x="${x}" y="${GY - 8}">${MONTHS[m]}</text>`;
  }
  const glow = lv >= 3 ? ` filter="url(#snk-glow)"` : "";
  if ((d.count || 0) > 0) {
    const rIdx = w * 7 + (w % 2 === 0 ? dow : 6 - dow) + 1;
    const kt = Math.min(0.99, (rIdx * SNAKE_DT) / loop).toFixed(4);
    cellsXml += `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="2.5" fill="${col}"${glow}><title>${esc(d.date)}: ${d.count} contribution(s)</title><animate attributeName="fill" values="${col};${LEVELS[0]}" keyTimes="0;${kt}" calcMode="discrete" dur="${loop.toFixed(2)}s" begin="1.2s" repeatCount="indefinite"/></rect>`;
  } else {
    cellsXml += `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="2.5" fill="${col}"/>`;
  }
});

let snakeSegs = "";
for (let s = 7; s >= 0; s--) {
  const lag = s * 0.06;
  const size = s === 0 ? 11 : Math.max(6, 10 - s);
  const half = size / 2;
  const fill = s === 0 ? "#ffffff" : s <= 2 ? "#38bdf8" : s <= 5 ? "#635bff" : "#a5a3ff";
  const op = s === 0 ? "1" : (0.95 - s * 0.1).toFixed(2);
  const flt = s === 0 ? ` filter="url(#snk-glow)"` : "";
  snakeSegs += `<rect x="-${half}" y="-${half}" width="${size}" height="${size}" rx="3" fill="${fill}" opacity="${op}"${flt}><animateMotion dur="${loop.toFixed(2)}s" begin="${(1.2 + lag).toFixed(2)}s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;${runFrac};1" calcMode="linear" path="${routeD}"/></rect>`;
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 250" width="680" height="250" role="img" aria-label="Building in public — animated contribution snake for ${esc(data.login)}">
  <defs>
    <linearGradient id="ht-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#121524"/><stop offset="100%" stop-color="#090a10"/></linearGradient>
    <radialGradient id="ht-glow" cx="84%" cy="18%" r="55%"><stop offset="0%" stop-color="#635bff" stop-opacity="0.4"/><stop offset="100%" stop-color="#090a10" stop-opacity="0"/></radialGradient>
    <filter id="snk-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <rect width="680" height="250" rx="16" fill="url(#ht-bg)" stroke="#38bdf8" stroke-opacity="0.34" stroke-width="1.3"/>
  <rect width="680" height="250" rx="16" fill="url(#ht-glow)"/>
  <text x="18" y="30" font-family="Consolas, monospace" font-size="11" font-weight="700" letter-spacing="1.6" fill="#38bdf8">LIVE ANIMATED SNAKE</text>
  <text x="18" y="62" font-family="Trebuchet MS, Segoe UI, sans-serif" font-size="25" font-weight="800" fill="#ffffff">Shipping <tspan font-family="Georgia, serif" font-style="italic" fill="#a5a3ff">every day.</tspan></text>
  <g transform="translate(410, 28)">
    <text x="0" y="0" font-family="Consolas, monospace" font-size="10" font-weight="700" fill="#cbd5e1">COMMITS</text>
    <text x="0" y="32" font-family="Trebuchet MS, sans-serif" font-size="28" font-weight="800" fill="#ffffff">${total.toLocaleString("en-US")}</text>
    <text x="88" y="0" font-family="Consolas, monospace" font-size="10" font-weight="700" fill="#cbd5e1">ACTIVE</text>
    <text x="88" y="32" font-family="Trebuchet MS, sans-serif" font-size="28" font-weight="800" fill="#38bdf8">${active}</text>
    <text x="172" y="0" font-family="Consolas, monospace" font-size="10" font-weight="700" fill="#cbd5e1">STREAK</text>
    <text x="172" y="32" font-family="Trebuchet MS, sans-serif" font-size="28" font-weight="800" fill="#a5a3ff">${best}</text>
  </g>
  <g font-family="Consolas, monospace" font-size="10.5" font-weight="700" fill="#cbd5e1">${monthLabels}</g>
  ${cellsXml}
  ${snakeSegs}
  <text x="18" y="232" font-family="Consolas, monospace" font-size="10.5" fill="#cbd5e1">@${esc(data.login)} · updated ${esc((data.fetchedAt || "").slice(0, 10))}</text>
  <g transform="translate(524, 222)">
    <text x="0" y="10" font-family="Consolas, monospace" font-size="10" fill="#cbd5e1">Less</text>
    ${LEVELS.map((c, i) => `<rect x="${34 + i * 14}" y="0" width="11" height="11" rx="2.5" fill="${c}"/>`).join("")}
    <text x="106" y="10" font-family="Consolas, monospace" font-size="10" fill="#cbd5e1">More</text>
  </g>
</svg>
`;

const outFile = path.resolve(OUTPUT);
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, svg, "utf8");
console.log(`Rendered mobile-first heatmap ${OUTPUT} (${total} commits, ${active} active, ${best} streak)`);
