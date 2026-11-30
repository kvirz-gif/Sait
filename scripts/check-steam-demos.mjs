import { readFile } from "node:fs/promises";

const sources = await Promise.all(["../src/games.ts", "../src/coop-demos.ts"].map(path => readFile(new URL(path, import.meta.url), "utf8")));
const candidates = sources.flatMap(source => source.split("\n").flatMap(line => {
  const match = line.match(/appId:\s*(\d+),\s*name:\s*"([^"]+)",\s*kind:\s*"(demo|free|paid)"/);
  return match ? [{ appId: Number(match[1]), name: match[2], kind: match[3], coop: /coop:\s*true/.test(line) }] : [];
}));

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
  const url = `https://store.steampowered.com/api/appdetails?appids=${candidate.appId}&l=english`;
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
      if (candidate.coop && ((candidate.kind !== "free" && candidate.kind !== "demo") || !data.categories?.some(category => [9, 36, 37].includes(category.id) || /co-op/i.test(category.description || "")))) return null;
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
const verifiedCoop = verified.filter(game => candidates.find(candidate => candidate.appId === game.appId)?.coop);
console.log(`Steam-confirmed released demos: ${verifiedDemos.length}/${candidates.filter(game => game.kind === "demo").length}`);
for (const game of verifiedDemos) console.log(`PASS DEMO ${game.appId} ${game.name}`);
console.log(`Steam-confirmed free-to-play games: ${verifiedFree.length}/${candidates.filter(game => game.kind === "free").length}`);
for (const game of verifiedFree) console.log(`PASS FREE ${game.appId} ${game.name}`);
console.log(`Steam-confirmed paid games: ${verifiedPaid.length}/${candidates.filter(game => game.kind === "paid").length}`);
console.log(`Steam-confirmed co-op games: ${verifiedCoop.length}/${candidates.filter(game => game.coop).length}`);

if (verifiedDemos.length < 30 || verifiedFree.length < 30 || verifiedPaid.length < 50 || verifiedCoop.length < 8) {
  console.error(`Catalogue target not met: need at least 30 demos, 30 free games, 50 paid games and 8 free Steam-tagged co-op games; got ${verifiedDemos.length} demos, ${verifiedFree.length} free games, ${verifiedPaid.length} paid games and ${verifiedCoop.length} co-op games.`);
  process.exit(1);
}
