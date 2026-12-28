#!/usr/bin/env node
/**
 * Writes data/contributions.json from the repository owner's public GitHub
 * contribution calendar (no secret token required).
 */
import fs from "node:fs";
import path from "node:path";

const LOGIN = process.env.GH_USERNAME || "im-abdulhadi";
const OUTPUT = process.env.OUTPUT_PATH || "data/contributions.json";

async function viaPublicCalendar() {
  const res = await fetch(`https://github.com/users/${LOGIN}/contributions`, {
    headers: { "User-Agent": "hadi-profile-heatmap" },
  });
  if (!res.ok) throw new Error(`Calendar HTTP ${res.status}`);
  const html = await res.text();

  const counts = new Map();
  for (const m of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)</g)) {
    const n = m[2].trim().match(/^(\d+)\s+contribution/);
    counts.set(m[1], n ? Number(n[1]) : 0);
  }

  const days = [];
  for (const m of html.matchAll(/<td[^>]*class="ContributionCalendar-day"[^>]*>/g)) {
    const tag = m[0];
    const date = tag.match(/data-date="([^"]+)"/)?.[1];
    const id = tag.match(/\bid="([^"]+)"/)?.[1];
    const level = Number(tag.match(/data-level="(\d)"/)?.[1] ?? 0);
    if (date) days.push({ date, count: counts.get(id) ?? 0, level });
  }
  if (days.length < 300) throw new Error(`Only parsed ${days.length} days`);
  return days.sort((a, b) => a.date.localeCompare(b.date));
}

async function main() {
  try {
    const days = await viaPublicCalendar();
    const out = {
      login: LOGIN,
      fetchedAt: new Date().toISOString(),
      total: days.reduce((s, d) => s + d.count, 0),
      days,
    };
    const file = path.resolve(OUTPUT);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(out) + "\n", "utf8");
    console.log(`Updated ${OUTPUT}: ${days.length} days, ${out.total} contributions`);
  } catch (err) {
    console.warn(`Could not refresh contributions (${err.message}); keeping snapshot.`);
  }
}

main();
