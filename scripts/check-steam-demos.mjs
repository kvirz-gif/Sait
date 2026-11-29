import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../src/games.ts", import.meta.url), "utf8");
const candidates = [...source.matchAll(/appId:\s*(\d+),\s*name:\s*"([^"]+)"/g)]
  .map(([, appId, name]) => ({ appId: Number(appId), name }));

if (!candidates.length) {
  console.error("No Steam demo candidates found in src/games.ts");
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
      if (!data || data.type !== "demo" || data.release_date?.coming_soon === true) return null;
      return { appId: candidate.appId, name: data.name || candidate.name };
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

console.log(`Steam-confirmed released demos: ${verified.length}/${candidates.length}`);
for (const game of verified) console.log(`PASS ${game.appId} ${game.name}`);
if (verified.length < 30) {
  console.error(`Catalogue target not met: need 30, verified ${verified.length}.`);
  process.exit(1);
}
