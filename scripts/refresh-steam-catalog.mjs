import { readFile, writeFile } from "node:fs/promises";

const snapshotPath = new URL("../src/verified-games.ts", import.meta.url);
const source = await readFile(snapshotPath, "utf8");
const match = source.match(/export const verifiedGames: Game\[\] = ([\s\S]*);\s*$/);
if (!match) throw new Error("Cannot parse the existing verified catalogue");
const existing = JSON.parse(match[1]);
const byId = new Map(existing.map(game => [game.appId, game]));
const TARGET_PER_KIND = 352; // add at least 100 verified entries to each existing category
const TARGET_COOP = 263; // add at least 100 verified co-op entries overall
const PAGE_SIZE = 50;
const MAX_PAGES = 80;

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function fetchJson(url) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { "User-Agent": "FreeplayRadar/2.0 (+https://github.com/kvirz-gif/Sait)" },
        signal: AbortSignal.timeout(15000)
      });
      if (response.status === 429 || response.status >= 500) {
        await pause(900 * (attempt + 1));
        continue;
      }
      if (!response.ok) return null;
      return await response.json();
    } catch {
      await pause(700 * (attempt + 1));
    }
  }
  return null;
}

function extractIds(payload) {
  const ids = new Set();
  for (const item of payload?.items || []) {
    const id = Number(item.id || item.appid);
    if (Number.isInteger(id) && id > 0) ids.add(id);
  }
  const html = payload?.results_html || payload?.html || "";
  for (const m of html.matchAll(/data-ds-appid=["']([0-9,]+)["']/g)) {
    for (const raw of m[1].split(",")) {
      const id = Number(raw);
      if (Number.isInteger(id) && id > 0) ids.add(id);
    }
  }
  for (const m of html.matchAll(/data-ds-itemkey=["']App_(\d+)["']/g)) ids.add(Number(m[1]));
  return [...ids];
}

async function searchIds(kind) {
  const ids = new Set();
  for (let page = 0; page < MAX_PAGES && ids.size < 1800; page += 1) {
    const params = new URLSearchParams({
      query: "",
      start: String(page * PAGE_SIZE),
      count: String(PAGE_SIZE),
      category1: kind === "demo" ? "10" : "998",
      json: "1",
      l: "english",
      cc: "us",
      infinite: "1",
      dynamic_data: ""
    });
    if (kind === "free") params.set("maxprice", "free");
    const payload = await fetchJson("https://store.steampowered.com/search/results/?" + params.toString());
    let pageIds = payload ? extractIds(payload) : [];
    if (page === 0 && payload) console.log("Steam search response shape", kind, Object.keys(payload), "sample", JSON.stringify(payload.items?.[0] || payload).slice(0, 900));
    if (pageIds.length === 0) {
      const fallbackParams = new URLSearchParams({
        category1: kind === "demo" ? "10" : "998",
        start: String(page * PAGE_SIZE),
        cc: "us",
        l: "english",
        ndl: "1"
      });
      if (kind === "free") fallbackParams.set("maxprice", "free");
      const fallbackUrl = "https://store.steampowered.com/search/?" + fallbackParams.toString();
      const response = await fetch(fallbackUrl, {
        headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36" },
        signal: AbortSignal.timeout(12000)
      }).catch(() => null);
      if (response?.ok) {
        const html = await response.text();
        pageIds = extractIds({ results_html: html });
      }
    }
    if (pageIds.length === 0) {
      console.warn("No Steam IDs found for", kind, "page", page + 1, "API status:", payload?.success ?? "unavailable");
      break;
    }
    pageIds.forEach(id => ids.add(id));
    if (pageIds.length === 0 || (Number(payload?.total_count) > 0 && page * PAGE_SIZE >= Number(payload.total_count))) break;
    await pause(250);
  }
  return [...ids];
}

async function verify(id, kind) {
  const payload = await fetchJson("https://store.steampowered.com/api/appdetails?appids=" + id + "&l=english");
  const data = payload?.[String(id)]?.data;
  if (!payload?.[String(id)]?.success || !data || data.release_date?.coming_soon === true) return null;
  if (kind === "demo" && data.type !== "demo") return null;
  if (kind === "free" && (data.type !== "game" || data.is_free !== true)) return null;
  const coop = (data.categories || []).some(category =>
    [9, 36, 37].includes(category.id) || /co-op/i.test(category.description || "")
  );
  return {
    appId: id,
    name: data.name || "Steam game",
    kind,
    genre: data.genres?.[0]?.description || (kind === "demo" ? "Демоверсия" : "Бесплатная игра"),
    description: data.short_description || "Бесплатная игра Steam.",
    ...(coop ? { coop: true } : {})
  };
}

async function fillKind(kind) {
  const countKind = () => [...byId.values()].filter(game => game.kind === kind).length;
  const countCoop = () => [...byId.values()].filter(game => game.coop && (game.kind === "demo" || game.kind === "free")).length;
  if (countKind() >= TARGET_PER_KIND && countCoop() >= TARGET_COOP) return;
  console.log("Steam catalogue discovery:", kind, "current", countKind(), "target", TARGET_PER_KIND, "co-op", countCoop(), "target", TARGET_COOP, "(Steam App Details confirms exact type, free status and co-op tags)");
  const candidates = await searchIds(kind);
  console.log("Steam search candidates:", kind, candidates.length);
  let checked = 0;
  for (let offset = 0; offset < candidates.length && (countKind() < TARGET_PER_KIND || countCoop() < TARGET_COOP); offset += 8) {
    const batch = await Promise.all(candidates.slice(offset, offset + 8).map(async id => {
      if (byId.has(id)) return null;
      return verify(id, kind);
    }));
    for (const game of batch) if (game) byId.set(game.appId, game);
    checked += batch.length;
    if (checked % 80 === 0) {
      console.log("Steam verified", kind, countKind() + "/" + TARGET_PER_KIND, "co-op", countCoop() + "/" + TARGET_COOP, "checked", checked);
    }
    await pause(300);
  }
}

// Search and validate free games first, before the larger demo sweep can trigger Steam rate limits.
await fillKind("free");
await pause(5000);
await fillKind("demo");
const result = [...byId.values()].filter(game => game.kind === "demo" || game.kind === "free");
const demos = result.filter(game => game.kind === "demo").length;
const free = result.filter(game => game.kind === "free").length;
const coop = result.filter(game => game.coop).length;
console.log("FINAL CATALOGUE:", result.length, "total;", demos, "demos;", free, "free;", coop, "co-op");
if (result.length <= existing.length) {
  console.warn("No new verified games found; keeping the last working snapshot.");
  process.exit(0);
}
if (demos < TARGET_PER_KIND || free < TARGET_PER_KIND || coop < TARGET_COOP) {
  console.warn("Partial verified catalogue saved; next deployment will continue filling missing categories.");
}
const output = "import type { Game } from \"./games\";\n\n// Automatically refreshed from Steam Store search and App Details.\nexport const verifiedGames: Game[] = " + JSON.stringify(result, null, 2) + ";\n";
await writeFile(snapshotPath, output, "utf8");
console.log("Updated src/verified-games.ts with", result.length, "Steam-verified games.");
