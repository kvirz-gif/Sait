import { readFile, appendFile } from "node:fs/promises";

const games = JSON.parse(await readFile(new URL("../public/catalog.json", import.meta.url), "utf8"));
if (!Array.isArray(games)) throw new Error("public/catalog.json must contain an array");

const ids = new Set();
for (const game of games) {
  if (!Number.isSafeInteger(game.appId) || game.appId <= 0) throw new Error("Invalid Steam appId in catalogue");
  if (ids.has(game.appId)) throw new Error("Duplicate Steam appId: " + game.appId);
  ids.add(game.appId);
  if (!game.name || !["demo", "free"].includes(game.kind)) throw new Error("Invalid game entry: " + game.appId);
}
const counts = {
  demos: games.filter(game => game.kind === "demo").length,
  free: games.filter(game => game.kind === "free").length,
  coop: games.filter(game => game.coop === true).length,
};
const lines = [
  "## Freeplay Radar catalogue progress",
  "",
  "| Category | Current | Target |",
  "|---|---:|---:|",
  `| Demo games | ${counts.demos} | 10,000 |`,
  `| Free games | ${counts.free} | 13,099 |`,
  `| Co-op games | ${counts.coop} | 5,000+ |`,
  `| Unique games total | ${games.length} | 23,099 |`,
  "",
  `Validated ${games.length} unique Steam app IDs.`,
  ""
].join("\n");
console.log(lines);
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, lines);
