import type { Game } from "./games";

type SteamAppDetails = {
  success: boolean;
  data?: {
    type?: string;
    is_free?: boolean;
    categories?: { id: number; description: string }[];
    name?: string;
    steam_appid?: number;
    short_description?: string;
    header_image?: string;
    developers?: string[];
    publishers?: string[];
    genres?: { description: string }[];
    metacritic?: { score: number };
    recommendations?: { total: number };
    release_date?: { date: string; coming_soon: boolean };
    platforms?: { windows: boolean; mac: boolean; linux: boolean };
  };
};

export type SteamDetails = NonNullable<SteamAppDetails["data"]>;
export type SteamReviewSummary = {
  total_positive: number;
  total_negative: number;
  total_reviews: number;
  review_score_desc: string;
};

const STEAM_CORS_PROXY = "https://proxy.cors.dev/";

const detailsCache = new Map<number, Promise<SteamDetails | null>>();
const reviewsCache = new Map<number, Promise<SteamReviewSummary | null>>();

export function getSteamDetails(appId: number): Promise<SteamDetails | null> {
  const cached = detailsCache.get(appId);
  if (cached) return cached;
  const request = fetch(`${STEAM_CORS_PROXY}https://store.steampowered.com/api/appdetails?appids=${appId}&l=russian`, { credentials: "omit" })
    .then(async response => {
      if (!response.ok) throw new Error(`Steam вернул HTTP ${response.status}`);
      const json = await response.json() as Record<string, SteamAppDetails>;
      const result = json[String(appId)];
      if (!result?.success || !result.data) return null;
      return result.data;
    })
    .catch(() => null);
  detailsCache.set(appId, request);
  return request;
}

export function getSteamReviews(appId: number): Promise<SteamReviewSummary | null> {
  const cached = reviewsCache.get(appId);
  if (cached) return cached;
  const request = fetch(`${STEAM_CORS_PROXY}https://store.steampowered.com/appreviews/${appId}?json=1&language=all&purchase_type=all`, { credentials: "omit" })
    .then(async response => {
      if (!response.ok) throw new Error(`Steam reviews HTTP ${response.status}`);
      const json = await response.json() as { success?: number; query_summary?: SteamReviewSummary };
      return json.success === 1 && json.query_summary ? json.query_summary : null;
    })
    .catch(() => null);
  reviewsCache.set(appId, request);
  return request;
}

export async function verifyDemo(game: Game): Promise<Game | null> {
  const details = await getSteamDetails(game.appId);
  if (!details || details.release_date?.coming_soon) return null;
  if (game.kind === "demo" && details.type !== "demo") return null;
  if (game.kind === "free" && (details.type !== "game" || details.is_free !== true)) return null;
  if (game.kind === "paid" && (details.type !== "game" || details.is_free === true)) return null;
  if (game.coop && !details.categories?.some(category => [9, 36, 37].includes(category.id) || /co-op/i.test(category.description))) return null;
  return {
    ...game,
    name: details.name || game.name,
    description: details.short_description || game.description,
    genre: details.genres?.[0]?.description || game.genre
  };
}

export async function loadVerifiedSeeds(games: Game[]): Promise<Game[]> {
  const verified: Game[] = [];
  for (let index = 0; index < games.length; index += 5) {
    const batch = await Promise.all(games.slice(index, index + 5).map(verifyDemo));
    verified.push(...batch.filter((game): game is Game => game !== null));
  }
  const verifiedDemos = verified.filter(game => game.kind === "demo").length;
  const verifiedFree = verified.filter(game => game.kind === "free").length;
  // GitHub Actions validates this curated snapshot. If the public proxy is down or
  // Steam is temporarily rate-limiting, keep the catalogue usable instead of blank.
  if (verifiedDemos < 30 || verifiedFree < 30) return games;
  return verified;
}

export function steamStoreUrl(appId: number): string {
  return `https://store.steampowered.com/app/${appId}/?l=russian`;
}

export function steamImageCandidates(appId: number): string[] {
  return [
    "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/" + appId + "/header.jpg",
    "https://cdn.akamai.steamstatic.com/steam/apps/" + appId + "/header.jpg",
    "https://cdn.cloudflare.steamstatic.com/steam/apps/" + appId + "/header.jpg",
    "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/" + appId + "/library_600x900.jpg",
    "https://cdn.akamai.steamstatic.com/steam/apps/" + appId + "/capsule_616x353.jpg"
  ];
}

export function steamImageUrl(appId: number): string {
  return steamImageCandidates(appId)[0];
}