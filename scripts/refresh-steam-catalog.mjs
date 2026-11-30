import { readFile, writeFile } from "node:fs/promises";

const snapshotPath = new URL("../src/verified-games.ts", import.meta.url);
const statePath = new URL("./catalog-state.json", import.meta.url);
const source = await readFile(snapshotPath, "utf8");
const match = source.match(/export const verifiedGames: Game\\[\\] = ([\\s\\S]*);\\s*$/);
if (!match) throw new Error("Cannot parse the existing verified catalogue");
const existing = JSON.parse(match[1]);
const byId = new Map(existing.map(game => [game.appId, game]));
let state = { demoCursor: 0 };
try { state = { ...state, ...JSON.parse(await readFile(statePath, "utf8")) }; } catch { /* first run */ }

const BATCH_SIZE = 10;
const PAGE_SIZE = 50;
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
    } catch { await pause(700 * (attempt + 1)); }
  }
  return null;
}

function isCoop(data) {
  return (data.categories || []).some(category =>
    [9, 36, 37].includes(category.id) || /co-op/i.test(category.description || "")
  );
}

async function appDetails(id) {
  const payload = await fetchJson("https://store.steampowered.com/api/appdetails?appids=" + id + "&l=english");
  const entry = payload?.[String(id)];
  return entry?.success ? entry.data : null;
}

// Re-check a rotating group of published demos. Steam's current app type and price
// decide whether the entry stays a demo, moves to free-to-play, or disappears.
const demos = [...byId.values()].filter(game => game.kind === "demo").sort((a,b) => a.appId-b.appId);
if (demos.length) {
  const start = Number(state.demoCursor || 0) % demos.length;
  const batch = Array.from({ length: Math.min(BATCH_SIZE, demos.length) }, (_, index) => demos[(start + index) % demos.length]);
  for (const oldGame of batch) {
    const data = await appDetails(oldGame.appId);
    if (!data) { console.log("Steam temporarily unavailable; keep", oldGame.appId); continue; }
    if (data.type === "demo") {
      byId.set(oldGame.appId, {
        ...oldGame, name: data.name || oldGame.name,
        description: data.short_description || oldGame.description,
        genre: data.genres?.[0]?.description || oldGame.genre
      });
    } else if (data.type === "game" && data.is_free === true && data.release_date?.coming_soon !== true) {
      byId.set(oldGame.appId, {
        ...oldGame, name: data.name || oldGame.name, kind: "free",
        description: data.short_description || oldGame.description,
        genre: data.genres?.[0]?.description || oldGame.genre,
        ...(isCoop(data) ? { coop: true } : { coop: false })
      });
      console.log("PROMOTED DEMO → FREE", oldGame.appId, data.name);
    } else {
      byId.delete(oldGame.appId);
      console.log("REMOVED RELEASED PAID / INVALID DEMO", oldGame.appId, data.name || oldGame.name);
    }
    await pause(250);
  }
  state.demoCursor = (start + batch.length) % demos.length;
}

// Discover new candidates from Steam's live demo and free-to-play search pages.
// Add no more than ten verified entries in this run.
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
  for (const m of html.matchAll(/data-ds-itemkey=["']App_(\\d+)["']/g)) ids.add(Number(m[1]));
  return [...ids];
}

async function searchIds(kind) {
  const params = new URLSearchParams({
    query: "", start: "0", count: String(PAGE_SIZE),
    category1: kind === "demo" ? "10" : "998",
    json: "1", l: "english", cc: "us", infinite: "1", dynamic_data: ""
  });
  if (kind === "free") params.set("maxprice", "free");
  const payload = await fetchJson("https://store.steampowered.com/search/results/?" + params.toString());
  if (payload) return extractIds(payload);
  const fallback = new URLSearchParams({
    category1: kind === "demo" ? "10" : "998", start: "0", cc: "us", l: "english", ndl: "1"
  });
  if (kind === "free") fallback.set("maxprice", "free");
  const response = await fetch("https://store.steampowered.com/search/?" + fallback.toString(), {
    headers: { "User-Agent": "Mozilla/5.0 Chrome/131 Safari/537.36" },
    signal: AbortSignal.timeout(12000)
  }).catch(() => null);
  return response?.ok ? extractIds({ results_html: await response.text() }) : [];
}

let added = 0;
for (const kind of ["demo", "free"]) {
  if (added >= BATCH_SIZE) break;
  const candidates = await searchIds(kind);
  console.log("Steam discovery", kind, candidates.length, "candidates");
  let checked = 0;
  for (const id of candidates) {
    if (added >= BATCH_SIZE) break;
    if (byId.has(id)) continue;
    const data = await appDetails(id);
    checked += 1;
    if (!data || data.release_date?.coming_soon === true) continue;
    let finalKind = kind;
    if (data.type === "demo") finalKind = "demo";
    else if (data.type === "game" && data.is_free === true) finalKind = "free";
    else continue;
    const coop = isCoop(data);
    byId.set(id, {
      appId: id, name: data.name || "Steam game", kind: finalKind,
      genre: data.genres?.[0]?.description || (finalKind === "demo" ? "Демоверсия" : "Бесплатная игра"),
      description: data.short_description || "Игра Steam.",
      ...(coop ? { coop: true } : {})
    });
    added += 1;
    console.log("ADDED", finalKind, coop ? "CO-OP" : "", id, data.name);
    await pause(180);
  }
  console.log("Checked", checked, "new candidates for", kind);
}

const result = [...byId.values()].filter(game => game.kind === "demo" || game.kind === "free");
const output = "import type { Game } from \"./games\";\\n\\n// Automatically refreshed from Steam Store search and App Details.\\nexport const verifiedGames: Game[] = " + JSON.stringify(result, null, 2) + ";\\n";
await writeFile(snapshotPath, output, "utf8");
await writeFile(statePath, JSON.stringify(state, null, 2) + "\\n", "utf8");
console.log("CATALOGUE:", result.length, "total;", result.filter(g => g.kind === "demo").length, "demos;", result.filter(g => g.kind === "free").length, "free;", result.filter(g => g.coop).length, "co-op; added this cycle:", added);
