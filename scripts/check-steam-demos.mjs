import { readFile } from "node:fs/promises";

const sources = await Promise.all(["../src/games.ts", "../src/coop-demos.ts", "../src/coop-games.ts"].map(path => readFile(new URL(path, import.meta.url), "utf8")));
const candidates = sources.flatMap(source => [...source.matchAll(/appId:\s*(\d+),\s*name:\s*"([^"]+)",\s*kind:\s*"(demo|free|paid)"/g)]
  .map(([, appId, name, kind]) => ({ appId: Number(appId), name, kind })));

if (!candidates.length) {
  console.error("No Steam game candidates found in the catalogue");
  process.exit(1);
}
const duplicateIds = candidates.map(game => game.appId).filter((id, index, all) => all.indexOf(id) !== index);
if (duplicateIds.length) {
  console.error(`Duplicate Steam App IDs: ${[...new Set(duplicateIds)].join(", ")}`);
  process.exit(1);
}

async function verify(candidate) {
  const url = `https://store.steampowered.com/api/appdetails?appids=${candidate.appId}&cc=us&l=english`;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, { headers: { "User-Agent": "Steam-Freeplay-Radar/1.0" } });
      if (response.status === 429 || response.status >= 500) {
        await new Promise(resolve => setTimeout(resolve, 800 * (attempt + 1)));
        continue;
      }
      if (!response.ok) return null;
      const payload = await response.json();
      const entry = payload[String(candidate.appId)];
      const data = entry?.success ? entry.data : null;
      if (!data || data.release_date?.coming_soon === true) return null;
      if (candidate.kind === "demo" && data.type !== "demo") return null;
      if (candidate.kind === "free" && (data.type !== "game" || data.is_free !== true)) return null;
      if (candidate.kind === "paid" && (data.type !== "game" || data.is_free === true)) return null;
      return { appId: candidate.appId, name: data.name || candidate.name, kind: candidate.kind };
    } catch {
      await new Promise(resolve => setTimeout(resolve, 800 * (attempt + 1)));
    }
  }
  return null;
}

const verified = [];
for (let offset = 0; offset < candidates.length; offset += 5) {
  const batch = await Promise.all(candidates.slice(offset, offset + 5).map(verify));
  verified.push(...batch.filter(Boolean));
  if (offset + 5 < candidates.length) await new Promise(resolve => setTimeout(resolve, 350));
}

const verifiedDemos = verified.filter(game => game.kind === "demo");
const verifiedFree = verified.filter(game => game.kind === "free");
const verifiedPaid = verified.filter(game => game.kind === "paid");
console.log(`Steam-confirmed released demos: ${verifiedDemos.length}/${candidates.filter(game => game.kind === "demo").length}`);
for (const game of verifiedDemos) console.log(`PASS DEMO ${game.appId} ${game.name}`);
console.log(`Steam-confirmed free-to-play games: ${verifiedFree.length}/${candidates.filter(game => game.kind === "free").length}`);
for (const game of verifiedFree) console.log(`PASS FREE ${game.appId} ${game.name}`);
console.log(`Steam-confirmed paid co-op candidates: ${verifiedPaid.length}/${candidates.filter(game => game.kind === "paid").length}`);

if (verifiedDemos.length < 30 || verifiedFree.length < 30 || verifiedPaid.length < 100) {
  console.error(`Catalogue target not met: need at least 30 demos, 30 free games and 100 paid co-op games; got ${verifiedDemos.length} demos, ${verifiedFree.length} free games and ${verifiedPaid.length} paid games.`);
  process.exit(1);
}
