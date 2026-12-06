import { readFile, writeFile, mkdir } from "node:fs/promises";

const snapshotPath = new URL("../src/verified-games.ts", import.meta.url);
const publicDir = new URL("../public/", import.meta.url);
const jsonPath = new URL("../public/catalog.json", import.meta.url);
const statePath = new URL("./catalog-state.json", import.meta.url);
const source = await readFile(snapshotPath, "utf8");
const match = source.match(/export const verifiedGames: Game\[\] = ([\s\S]*);\s*$/);
if (!match) throw new Error("Cannot parse the existing verified catalogue");
const existing = JSON.parse(match[1]);
const byId = new Map(existing.map(game => [game.appId, game]));
let state = { demoCursor: 0, freeCursor: 0, discoveryCursor: 0, discoveryOffsets: { demo: 0, free: 0 } };
try { const saved = JSON.parse(await readFile(statePath, "utf8")); state = { ...state, ...saved, discoveryOffsets: { ...state.discoveryOffsets, ...(saved.discoveryOffsets || {}) } }; } catch { /* first run */ }

// Потолок каталога: больше этого числа игр робот не добавляет (лучшие игры отобраны вручную).
const MAX_TOTAL = 15000;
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

function fullGameId(data) {
  const id = Number(data?.fullgame?.appid || 0);
  return Number.isInteger(id) && id > 0 ? id : 0;
}

function makeGame(id, data, kind) {
  return {
    appId: id,
    name: data.name || "Steam game",
    kind,
    genre: data.genres?.[0]?.description || (kind === "demo" ? "Демоверсия" : "Бесплатная игра"),
    description: data.short_description || "Игра Steam.",
    ...(data.header_image ? { headerImage: data.header_image } : {}),
    ...(isCoop(data) ? { coop: true } : { coop: false })
  };
}

// Re-check ten existing demos on every scheduled cycle.
const demos = [...byId.values()].filter(game => game.kind === "demo").sort((a,b) => a.appId-b.appId);
if (demos.length) {
  const start = Number(state.demoCursor || 0) % demos.length;
  const batch = Array.from({ length: Math.min(BATCH_SIZE, demos.length) }, (_, index) => demos[(start + index) % demos.length]);
  for (const oldGame of batch) {
    const data = await appDetails(oldGame.appId);
    if (!data) { console.log("Steam unavailable; retain", oldGame.appId); continue; }

    if (data.type === "demo") {
      const parentId = fullGameId(data);
      if (parentId) {
        const parent = await appDetails(parentId);
        if (parent?.type === "game" && parent.release_date?.coming_soon !== true) {
          byId.delete(oldGame.appId);
          if (parent.is_free === true) {
            byId.set(parentId, makeGame(parentId, parent, "free"));
            console.log("PROMOTED DEMO → FREE GAME", oldGame.appId, "→", parentId, parent.name);
          } else {
            console.log("REMOVED DEMO: FULL GAME IS PAID", oldGame.appId, parentId, parent.name);
          }
        } else {
          byId.set(oldGame.appId, { ...oldGame, name: data.name || oldGame.name });
        }
      } else {
        byId.set(oldGame.appId, {
          ...oldGame, name: data.name || oldGame.name,
          description: data.short_description || oldGame.description,
          genre: data.genres?.[0]?.description || oldGame.genre
        });
      }
    } else if (data.type === "game" && data.release_date?.coming_soon !== true) {
      if (data.is_free === true) {
        byId.set(oldGame.appId, makeGame(oldGame.appId, data, "free"));
        console.log("PROMOTED DEMO → FREE", oldGame.appId, data.name);
      } else {
        byId.delete(oldGame.appId);
        console.log("REMOVED RELEASED PAID GAME", oldGame.appId, data.name || oldGame.name);
      }
    } else {
      byId.delete(oldGame.appId);
      console.log("REMOVED INVALID / UNAVAILABLE DEMO", oldGame.appId);
    }
    await pause(250);
  }
  state.demoCursor = (start + batch.length) % demos.length;
}

// Re-check a rotating batch of free-to-play games; remove any title that has become paid.
const freeGames = [...byId.values()].filter(game => game.kind === "free").sort((a,b) => a.appId-b.appId);
if (freeGames.length) {
  const start = Number(state.freeCursor || 0) % freeGames.length;
  const batch = Array.from({ length: Math.min(BATCH_SIZE, freeGames.length) }, (_, index) => freeGames[(start + index) % freeGames.length]);
  for (const oldGame of batch) {
    const data = await appDetails(oldGame.appId);
    if (!data) {
      console.log("Steam unavailable; retain free listing", oldGame.appId);
    } else if (data.type === "game" && data.is_free === true && data.release_date?.coming_soon !== true) {
      byId.set(oldGame.appId, makeGame(oldGame.appId, data, "free"));
      console.log("RECONFIRMED FREE", oldGame.appId, data.name);
    } else {
      byId.delete(oldGame.appId);
      console.log("REMOVED NO LONGER FREE", oldGame.appId, data.name || oldGame.name);
    }
    await pause(250);
  }
  state.freeCursor = (start + batch.length) % freeGames.length;
}

// Discover new demos and free-to-play releases; at most ten additions per cycle.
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
  const start = Math.max(0, Number(state.discoveryOffsets[kind] || 0));
  const params = new URLSearchParams({
    query: "", start: String(start), count: String(PAGE_SIZE),
    category1: kind === "demo" ? "10" : "998",
    json: "1", l: "english", cc: "us", infinite: "1", dynamic_data: "",
    sort_by: "Released_DESC"
  });
  if (kind === "free") params.set("maxprice", "free");
  const payload = await fetchJson("https://store.steampowered.com/search/results/?" + params.toString());
  if (!payload) return { ids: [], total: 0, start };
  const total = Number(payload.total_count || payload.total || 0);
  state.discoveryOffsets[kind] = total > 0 && start + PAGE_SIZE >= total ? 0 : start + PAGE_SIZE;
  return { ids: extractIds(payload), total, start };
}

let added = 0;
const discoveryOrder = Number(state.discoveryCursor || 0) % 2 === 0 ? ["demo", "free"] : ["free", "demo"];
state.discoveryCursor = (Number(state.discoveryCursor || 0) + 1) % 2;
for (const kind of discoveryOrder) {
  if (added >= BATCH_SIZE || byId.size >= MAX_TOTAL) break;
  const page = await searchIds(kind);
  console.log("Steam discovery", kind, "page", page.start, "of", page.total, "—", page.ids.length, "candidates");
  for (const id of page.ids) {
    if (added >= BATCH_SIZE || byId.size >= MAX_TOTAL) break;
    if (byId.has(id)) continue;
    const data = await appDetails(id);
    if (!data || data.release_date?.coming_soon === true) continue;
    let finalKind = kind;
    if (data.type === "demo") finalKind = "demo";
    else if (data.type === "game" && data.is_free === true) finalKind = "free";
    else continue;
    byId.set(id, makeGame(id, data, finalKind));
    added += 1;
    console.log("ADDED", finalKind, isCoop(data) ? "CO-OP" : "", id, data.name);
    await pause(180);
  }
}

const result = [...byId.values()].filter(game => game.kind === "demo" || game.kind === "free");
const output = "import type { Game } from \"./games\";\n\n// Automatically refreshed from Steam Store search and App Details.\nexport const verifiedGames: Game[] = " + JSON.stringify(result, null, 2) + ";\n";
await mkdir(publicDir, { recursive: true });
await writeFile(snapshotPath, output, "utf8");
await writeFile(jsonPath, JSON.stringify(result), "utf8");
await writeFile(statePath, JSON.stringify(state, null, 2) + "\n", "utf8");
console.log("CATALOGUE:", result.length, "total;", result.filter(g => g.kind === "demo").length, "demos;", result.filter(g => g.kind === "free").length, "free;", result.filter(g => g.coop).length, "co-op; added this cycle:", added);
