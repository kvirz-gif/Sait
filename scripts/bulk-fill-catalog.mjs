import { readFile, writeFile, mkdir } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const snapshotPath = new URL("../src/verified-games.ts", import.meta.url);
const jsonPath = new URL("../public/catalog.json", import.meta.url);
const statePath = new URL("./bulk-catalog-state.json", import.meta.url);
const source = await readFile(snapshotPath, "utf8");
const match = source.match(/export const verifiedGames: Game\[\] = ([\s\S]*);\s*$/);
if (!match) throw new Error("Cannot parse verified catalogue");
const games = JSON.parse(match[1]);
const byId = new Map(games.map(game => [game.appId, game]));
const TARGETS = { demo: 10000, free: 13099, coop: 5000 };
const PER_CATEGORY = 400;
const MAX_SCAN = { demo: 500, free: 500, coop: 700 };
const TARGET_UNIQUE = 15000;
// Потолок каталога: после 15 000 игр массовое пополнение отключено.
const MAX_TOTAL = 15000;
const PAGE_SIZE = 100;
let state = { offsets: { demo: 0, free: 0, coop: 0 }, complete: {}, imageCursor: 0 };
try {
  const saved = JSON.parse(await readFile(statePath, "utf8"));
  state = { ...state, ...saved, offsets: { ...state.offsets, ...(saved.offsets || {}) }, complete: { ...(saved.complete || {}) } };
} catch { /* first run */ }
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function getJson(url) {
  for (let attempt=0; attempt<4; attempt++) {
    try {
      const response = await fetch(url, { headers: { "User-Agent": "FreeplayRadar/2.0 (+https://github.com/kvirz-gif/Sait)" }, signal: AbortSignal.timeout(15000) });
      if (response.status === 429 || response.status >= 500) { await wait(1000*(attempt+1)); continue; }
      if (!response.ok) return null;
      return await response.json();
    } catch { await wait(800*(attempt+1)); }
  }
  return null;
}
function coop(data) {
  return (data.categories || []).some(c => [9,36,37].includes(c.id) || /co-op/i.test(c.description || ""));
}
function idsFrom(payload) {
  const ids = new Set();
  for (const item of payload?.items || []) { const id=Number(item.id||item.appid); if(Number.isInteger(id)&&id>0) ids.add(id); }
  const html=payload?.results_html||payload?.html||"";
  for(const m of html.matchAll(/data-ds-appid=["']([0-9,]+)["']/g)) for(const raw of m[1].split(",")){const id=Number(raw);if(Number.isInteger(id)&&id>0)ids.add(id);}
  for(const m of html.matchAll(/data-ds-itemkey=["']App_(\d+)["']/g)) ids.add(Number(m[1]));
  return [...ids];
}
async function details(id) {
  const p=await getJson("https://store.steampowered.com/api/appdetails?appids="+id+"&l=english");
  const e=p?.[String(id)];
  return e?.success ? e.data : null;
}
async function search(category) {
  const found = new Set();
  const limit = MAX_SCAN[category];
  let pages = 0;
  while (found.size < limit && pages < Math.ceil(limit / PAGE_SIZE)) {
    const start = Math.max(0, Number(state.offsets[category] || 0));
    const p = new URLSearchParams({query:"",start:String(start),count:String(PAGE_SIZE),json:"1",l:"english",cc:"us",infinite:"1",dynamic_data:"",sort_by:"Released_DESC"});
    if(category==="demo") p.set("category1","10");
    if(category==="free"){p.set("category1","998");p.set("maxprice","free");}
    if(category==="coop") p.set("category1","9");
    const payload = await getJson("https://store.steampowered.com/search/results/?"+p.toString());
    if (!payload) break;
    const total = Number(payload.total_count || payload.total || 0);
    const ids = idsFrom(payload);
    for (const id of ids) found.add(id);
    console.log("BULK PAGE",category,start,"/",total,"found",found.size);
    const reachedEnd = total > 0 && start + PAGE_SIZE >= total;
    state.offsets[category] = reachedEnd ? 0 : start + PAGE_SIZE;
    pages++;
    if (reachedEnd || ids.length === 0) break;
  }
  return [...found];
}
function make(id,data,kind,isCoop) {
  return {appId:id,name:data.name||"Steam game",kind,genre:data.genres?.[0]?.description||(kind==="demo"?"Демоверсия":"Бесплатная игра"),description:data.short_description||"Игра Steam.",coop:isCoop,...(data.header_image?{headerImage:data.header_image}:{})};
}
function count(category) {
  if(category==="demo") return [...byId.values()].filter(g=>g.kind==="demo").length;
  if(category==="free") return [...byId.values()].filter(g=>g.kind==="free").length;
  return [...byId.values()].filter(g=>g.coop===true&&(g.kind==="free"||g.kind==="demo")).length;
}
for(const category of ["demo","free","coop"]) {
  let added=0, scanned=0;
  if(byId.size>=MAX_TOTAL){console.log("CATALOGUE FULL",byId.size);continue;}
  if(count(category)>=TARGETS[category] && (category!=="coop" || byId.size>=TARGET_UNIQUE)){state.complete[category]=true;console.log("TARGET MET",category,count(category));continue;}
  const candidates=await search(category);
  for(const id of candidates) {
    if(byId.size>=MAX_TOTAL||added>=PER_CATEGORY||scanned>=MAX_SCAN[category]||(count(category)>=TARGETS[category] && (category!=="coop" || byId.size>=TARGET_UNIQUE))) break;
    scanned++;
    const old=byId.get(id);
    if(old && (category!=="coop" || old.coop===true)) continue;
    const data=await details(id);
    if(!data||data.release_date?.coming_soon===true) continue;
    const isCoop=coop(data);
    let kind;
    if(data.type==="demo") kind="demo";
    else if(data.type==="game"&&data.is_free===true) kind="free";
    else continue;
    if(category==="demo"&&kind!=="demo") continue;
    if(category==="free"&&kind!=="free") continue;
    if(category==="coop"&&!isCoop) continue;
    byId.set(id,make(id,data,kind,isCoop));
    if(!old) added++;
    if(old&&category==="coop") console.log("MARKED CO-OP",id,data.name);
    else console.log("BULK ADDED",category,id,data.name);
    await wait(120);
  }
  console.log("BULK RESULT",category,"count",count(category),"added",added,"scanned",scanned);
  if(count(category)>=TARGETS[category] && (category!=="coop" || byId.size>=TARGET_UNIQUE)) state.complete[category]=true;
}
// Hydrate real Steam header image URLs for existing catalogue entries in rotating batches.
const imageGames=[...byId.values()].filter(g=>g.kind==="demo"||g.kind==="free");
if(imageGames.length){
  const start=Math.max(0,Number(state.imageCursor||0))%imageGames.length;
  const batch=Array.from({length:Math.min(80,imageGames.length)},(_,i)=>imageGames[(start+i)%imageGames.length]);
  for(const game of batch){
    const data=await details(game.appId);
    if(data?.header_image){
      byId.set(game.appId,{...game,headerImage:data.header_image});
      console.log("IMAGE UPDATED",game.appId,data.name||game.name);
    }
    await wait(45);
  }
  state.imageCursor=(start+batch.length)%imageGames.length;
}
const result=[...byId.values()].filter(g=>g.kind==="demo"||g.kind==="free");
const output="import type { Game } from \"./games\";\n\n// Automatically refreshed from Steam Store search and App Details.\nexport const verifiedGames: Game[] = "+JSON.stringify(result,null,2)+";\n";
await mkdir(new URL("../public/",import.meta.url),{recursive:true});
await writeFile(snapshotPath,output,"utf8");
await writeFile(jsonPath,JSON.stringify(result),"utf8");
await writeFile(statePath,JSON.stringify(state,null,2)+"\n","utf8");
console.log("BULK TOTAL",result.length,"unique target",TARGET_UNIQUE,"demos",count("demo"),"free",count("free"),"coop",count("coop"),"targets",JSON.stringify(state.complete));
