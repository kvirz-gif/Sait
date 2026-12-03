// Freeplay Radar application entry component.
import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from "react";
import type { Game } from "./games";
import { verifiedGames } from "./verified-games";
import {
  getSteamDetails,
  getSteamReviews,
  steamImageUrl,
  steamImageCandidates,
  steamStoreUrl,
  type SteamDetails,
  type SteamReviewSummary,
} from "./steam";

type Filter = "all" | "free" | "demo" | "coop";

type UserReview = { id: string; target: string; name: string; rating: number; text: string; date: string };
const REVIEWS_KEY = "freeplay-radar-user-reviews-v1";
function readUserReviews(): UserReview[] {
  try { const value = JSON.parse(localStorage.getItem(REVIEWS_KEY) || "[]"); return Array.isArray(value) ? value : []; }
  catch { return []; }
}
function averageRating(items: UserReview[]): string {
  return items.length ? (items.reduce((sum, item) => sum + item.rating, 0) / items.length).toFixed(1) : "—";
}


const COVER_PLACEHOLDER = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 616 353"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#294438"/><stop offset="1" stop-color="#101b19"/></linearGradient></defs><rect width="616" height="353" fill="url(#g)"/><path d="M0 290 180 160l110 90 100-120 226 170v53H0Z" fill="#d6b765" opacity=".18"/><text x="308" y="184" fill="#f2c96d" font-family="Arial,sans-serif" font-size="28" font-weight="700" text-anchor="middle" letter-spacing="5">STEAM GAME</text></svg>');
function GameCover({ game, className, alt = "" }: { game: Game; className: string; alt?: string }) {
  const [src, setSrc] = useState(game.headerImage || steamImageUrl(game.appId));
  const tried = useRef(new Set<string>());
  const detailsRequested = useRef(false);
  async function handleError(event: SyntheticEvent<HTMLImageElement>) {
    const image = event.currentTarget;
    tried.current.add(image.currentSrc || image.src);
    if (!detailsRequested.current) {
      detailsRequested.current = true;
      const details = await getSteamDetails(game.appId);
      if (details?.header_image && !tried.current.has(details.header_image)) {
        setSrc(details.header_image);
        return;
      }
    }
    const next = steamImageCandidates(game.appId).find(url => !tried.current.has(url));
    if (next) setSrc(next);
    else setSrc(COVER_PLACEHOLDER);
  }
  return <img className={className} src={src} alt={alt} loading="lazy" onError={event => { if (src === COVER_PLACEHOLDER) return; void handleError(event); }} />;
}

const vipCandidates: Game[] = [
  { appId: 5214090, name: "Grr Grr Gnomes Demo", kind: "demo", genre: "Кооп · Экшен · Приключение · Симулятор", description: "Кооперативное приключение про гномов, которые путешествуют на корабле между островами.", coop: true, featured: true },
  { appId: 5271700, name: "Clear the Snow Demo", kind: "demo", genre: "Симулятор · Кооператив", description: "Расчищайте город от снега вместе с друзьями.", coop: true, featured: true },
  { appId: 4895870, name: "Dumpster Gang Demo", kind: "demo", genre: "Экшен · Симулятор · Кооператив", description: "Играйте за енотов, выполняйте безумные задания в кооперативе.", coop: true, featured: true },
  { appId: 5667540, name: "Put Out The Sun Demo", kind: "demo", genre: "Симулятор · Кооператив · Стратегия", description: "Вместе тушите звезду в необычной кооперативной игре.", coop: true, featured: true },
  { appId: 4019420, name: "REANIMAL Demo", kind: "demo", genre: "Хоррор · Приключение · Кооператив", description: "Исследуйте мрачный мир и выживайте вдвоём.", coop: true, featured: true },
  { appId: 3564740, name: "Where Winds Meet", kind: "free", genre: "Экшен · RPG · Открытый мир", description: "Исследуйте большой мир древнего Китая в бесплатном приключении.", featured: true },
];

export default function App() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [genreFilter, setGenreFilter] = useState("Все жанры");
  const [aiOpen, setAiOpen] = useState(false);
  const [aiGenre, setAiGenre] = useState("Любой жанр");
  const [aiStyle, setAiStyle] = useState("Любой формат");
  const [aiPrompt, setAiPrompt] = useState("");
  const [vipOpen, setVipOpen] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [details, setDetails] = useState<SteamDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [reviews, setReviews] = useState<SteamReviewSummary | null>(null);
  const [userReviews, setUserReviews] = useState<UserReview[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewName, setReviewName] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [siteRating, setSiteRating] = useState(5);
  const [siteName, setSiteName] = useState("");
  const [siteText, setSiteText] = useState("");
  const [siteReviewsOpen, setSiteReviewsOpen] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const audioRef = useRef<AudioContext | null>(null);
  const musicTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function stopMusic() {
    if (musicTimerRef.current !== null) {
      window.clearInterval(musicTimerRef.current);
      musicTimerRef.current = null;
    }
    const context = audioRef.current;
    audioRef.current = null;
    if (context && context.state !== "closed") void context.close();
    setMusicOn(false);
  }

  function startMusic() {
    if (audioRef.current && audioRef.current.state !== "closed") {
      void audioRef.current.resume().then(() => setMusicOn(audioRef.current?.state === "running"));
      return;
    }
    const AudioContextConstructor = window.AudioContext;
    if (!AudioContextConstructor) return;
    const context = new AudioContextConstructor();
    audioRef.current = context;
    const master = context.createGain();
    const limiter = context.createDynamicsCompressor();
    master.gain.value = 0.88;
    limiter.threshold.value = -22;
    limiter.knee.value = 22;
    limiter.ratio.value = 3;
    master.connect(limiter);
    limiter.connect(context.destination);
    const chords = [[130.81,164.81,196,261.63],[110,130.81,164.81,220],[87.31,110,130.81,174.61],[98,123.47,146.83,196]];
    const bassNotes = [65.41,55,43.65,49];
    const melody = [392,440,392,329.63,392,440,493.88,440,392,329.63,293.66,329.63,392,329.63,293.66,261.63];
    const bells = [783.99,880,987.77,1174.66,987.77,880,783.99,659.25];
    let step = 0;
    const tone = (frequency:number,duration:number,volume:number,type:OscillatorType,cutoff:number) => {
      const now=context.currentTime,osc=context.createOscillator(),gain=context.createGain(),filter=context.createBiquadFilter();
      osc.type=type; osc.frequency.setValueAtTime(frequency,now); filter.type="lowpass"; filter.frequency.value=cutoff;
      gain.gain.setValueAtTime(0.0001,now); gain.gain.exponentialRampToValueAtTime(volume,now+0.025); gain.gain.exponentialRampToValueAtTime(0.0001,now+duration);
      osc.connect(filter); filter.connect(gain); gain.connect(master); osc.start(now); osc.stop(now+duration+0.03);
    };
    const kick = () => {
      const now=context.currentTime,osc=context.createOscillator(),gain=context.createGain();
      osc.type="sine"; osc.frequency.setValueAtTime(105,now); osc.frequency.exponentialRampToValueAtTime(43,now+0.16);
      gain.gain.setValueAtTime(0.0001,now); gain.gain.exponentialRampToValueAtTime(0.11,now+0.012); gain.gain.exponentialRampToValueAtTime(0.0001,now+0.25);
      osc.connect(gain); gain.connect(master); osc.start(now); osc.stop(now+0.27);
    };
    const playStep = () => {
      if(context.state==="closed") return;
      const beat=Math.floor(step/4)%4,bar=Math.floor(step/16)%chords.length;
      if(step%16===0) chords[bar].forEach((frequency,index)=>tone(frequency,4.2,0.005-index*0.00045,"sine",920));
      if(step%4===0){if(beat===0||beat===2)kick();tone(bassNotes[bar],0.58,0.045,"triangle",145);}
      if(step%8===4)tone(melody[Math.floor(step/2)%melody.length],0.95,0.009,"sine",1450);
      if(step%16===12)tone(bells[Math.floor(step/4)%bells.length],1.45,0.006,"sine",2600);
      step += 1;
    };
    void context.resume().then(() => { if (audioRef.current === context) setMusicOn(context.state === "running"); }).catch(() => setMusicOn(false));
    playStep();
    musicTimerRef.current = window.setInterval(playStep,300);
  }

  function toggleMusic() {
    if (musicOn) { stopMusic(); return; }
    startMusic();
  }

  useEffect(() => { setUserReviews(readUserReviews()); }, []);

  function saveReview(target: string, rating: number, name: string, textValue: string) {
    const body = textValue.trim();
    if (!body) return;
    const next = [{ id: `${Date.now()}-${Math.random().toString(36).slice(2,8)}`, target, name: name.trim() || "Игрок", rating, text: body.slice(0, 1000), date: new Date().toISOString() }, ...userReviews].slice(0, 500);
    setUserReviews(next);
    try { window.localStorage.setItem(REVIEWS_KEY, JSON.stringify(next)); } catch { /* browser storage may be full */ }
  }

  useEffect(() => {
    let active = true;
    const initialIds = new Set(verifiedGames.map(game => game.appId));
    setGames([...verifiedGames, ...vipCandidates.filter(game => !initialIds.has(game.appId))]);
    const loadLatestCatalogue = async () => {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}catalog.json?ts=${Date.now()}`, { cache: "no-store" });
        if (!response.ok) return;
        const latest = await response.json() as Game[];
        if (!active || !Array.isArray(latest)) return;
        const valid = latest.filter(game => Number.isInteger(game.appId) && game.appId > 0 && (game.kind === "demo" || game.kind === "free"));
        setGames(() => {
          const ids = new Set(valid.map(game => game.appId));
          const extras = vipCandidates.filter(game => !ids.has(game.appId));
          return [...valid, ...extras];
        });
      } catch { /* keep the last verified catalogue when refresh is unavailable */ }
      finally { if (active) setLoading(false); }
    };
    void loadLatestCatalogue();
    const refreshTimer = window.setInterval(() => { void loadLatestCatalogue(); }, 30_000);
    return () => { active = false; window.clearInterval(refreshTimer); };
  }, []);

  useEffect(() => {
    if (selected === null) {
      setDetails(null);
      setReviews(null);
      setDetailsLoading(false);
      return;
    }
    let active = true;
    setDetailsLoading(true);
    setDetails(null);
    setReviews(null);
    Promise.all([getSteamDetails(selected), getSteamReviews(selected)])
      .then(([gameDetails, reviewSummary]) => {
        if (!active) return;
        setDetails(gameDetails);
        setReviews(reviewSummary);
      })
      .finally(() => {
        if (active) setDetailsLoading(false);
      });
    return () => { active = false; };
  }, [selected]);

  useEffect(() => {
    const resumeOnFirstInteraction = (event: Event) => {
      if (event.target instanceof Element && event.target.closest(".music-toggle")) return;
      window.removeEventListener("pointerdown", resumeOnFirstInteraction);
      window.removeEventListener("keydown", resumeOnFirstInteraction);
      startMusic();
    };
    window.addEventListener("pointerdown", resumeOnFirstInteraction);
    window.addEventListener("keydown", resumeOnFirstInteraction);
    return () => {
      window.removeEventListener("pointerdown", resumeOnFirstInteraction);
      window.removeEventListener("keydown", resumeOnFirstInteraction);
    };
  }, []);

  useEffect(() => () => {
    if (musicTimerRef.current !== null) window.clearInterval(musicTimerRef.current);
    if (audioRef.current && audioRef.current.state !== "closed") void audioRef.current.close();
  }, []);

  const visibleGames = useMemo(() => games.filter(game => {
    const query = search.trim().toLocaleLowerCase("ru");
    const matchesText = !query || game.name.toLocaleLowerCase("ru").includes(query) || game.genre.toLocaleLowerCase("ru").includes(query);
    const matchesFilter = filter === "all" || (filter === "coop" ? game.coop === true && (game.kind === "free" || game.kind === "demo") : game.kind === filter);
    const matchesGenre = genreFilter === "Все жанры" || game.genre.toLocaleLowerCase("ru").includes(genreFilter.toLocaleLowerCase("ru"));
    return matchesText && matchesFilter && matchesGenre;
  }), [games, search, filter, genreFilter]);

  const genreOptions = useMemo(() => ["Все жанры", ...Array.from(new Set(games.flatMap(game => game.genre.split(" · ").map(value => value.trim())))).sort((a,b) => a.localeCompare(b, "ru"))], [games]);
  const aiRecommendations = useMemo(() => {
    const aliases: Record<string, string[]> = {
      horror: ["хоррор", "ужасы", "страш", "horror", "психологический"],
      scary: ["хоррор", "ужасы", "страш", "horror"],
      "страш": ["хоррор", "ужасы", "horror", "психологический"],
      "ужас": ["хоррор", "страш", "horror"],
      friends: ["кооп", "кооператив", "мультиплеер", "онлайн"],
      friend: ["кооп", "кооператив", "мультиплеер", "онлайн"],
      "друз": ["кооп", "кооператив", "мультиплеер", "онлайн"],
      "вмест": ["кооп", "кооператив", "мультиплеер"],
      coop: ["кооп", "кооператив", "совместная"],
      multiplayer: ["кооп", "кооператив", "мультиплеер", "онлайн"],
      racing: ["гонки", "автомобил", " racing"],
      "гонк": ["racing", "автомобил", "машин"],
      "машин": ["гонки", "racing", "автомобил"],
      "стрел": ["шутер", "экшен", "action", "fps"],
      shooter: ["шутер", "стрел", "экшен", "fps"],
      "выжив": ["выживание", "survival", "крафт"],
      survival: ["выжив", "выживание", "крафт"],
      "маг": ["магия", "фэнтези", "rpg"],
      fantasy: ["фэнтези", "магия", "rpg"],
      "расслаб": ["казуаль", "уют", "симулятор", "cozy"],
      cozy: ["уют", "казуаль", "симулятор"],
      puzzle: ["головоломка", "логика", "пазл"],
      "головолом": ["puzzle", "логика", "пазл"],
      strategy: ["стратегия", "тактика"],
      "стратег": ["strategy", "тактика"],
      rpg: ["ролевая", "ролев", "приключение"],
      "приключ": ["adventure", "rpg", "исследован"],
      "платформ": ["platformer", "прыжки"],
      "симулятор": ["simulation", "симуляция"]
    };
    const ignored = new Set(["хочу","нужна","нужен","игра","игру","игры","мне","для","чтобы","где","есть","или","как","the","and","with"]);
    const queryTerms = aiPrompt.toLocaleLowerCase("ru").replace(/ё/g, "е").match(/[a-zа-я0-9]+/g) || [];
    const expanded = new Set<string>();
    queryTerms.filter(term => term.length > 2 && !ignored.has(term)).forEach(term => {
      expanded.add(term);
      Object.entries(aliases).forEach(([key, values]) => {
        if (term.includes(key) || key.includes(term)) {
          expanded.add(key);
          values.forEach(value => expanded.add(value));
        }
      });
    });
    const scored = games.map(game => {
      const corpus = `${game.name} ${game.genre} ${game.description} ${game.kind === "demo" ? "демо демоверсия" : "бесплатная free"} ${game.coop ? "кооп кооператив друзья онлайн multiplayer" : "одиночная singleplayer"}`.toLocaleLowerCase("ru").replace(/ё/g, "е");
      let score = 0;
      expanded.forEach(term => { if (term.length > 2 && corpus.includes(term)) score += term.length > 5 ? 3 : 2; });
      if (aiGenre !== "Любой жанр" && game.genre.toLocaleLowerCase("ru").includes(aiGenre.toLocaleLowerCase("ru"))) score += 5;
      if (aiStyle === "Кооп" && game.coop) score += 4;
      if (aiStyle === "Одиночная" && !game.coop) score += 2;
      if (aiStyle === "Демо" && game.kind === "demo") score += 4;
      if (aiStyle === "Бесплатная" && game.kind === "free") score += 4;
      if (game.featured) score += 1;
      return { game, score };
    }).filter(item =>
      (aiGenre === "Любой жанр" || item.game.genre.toLocaleLowerCase("ru").includes(aiGenre.toLocaleLowerCase("ru"))) &&
      (aiStyle === "Любой формат" || (aiStyle === "Кооп" ? item.game.coop : aiStyle === "Одиночная" ? !item.game.coop : aiStyle === "Демо" ? item.game.kind === "demo" : item.game.kind === "free"))
    );
    return scored.sort((a, b) => b.score - a.score || a.game.name.localeCompare(b.game.name, "ru")).slice(0, 100).map(item => item.game);
  }, [games, aiGenre, aiStyle, aiPrompt]);
  const vipGames = useMemo(() => games.filter(game => game.appId !== 224260 && vipCandidates.some(vip => vip.appId === game.appId)), [games]);

  const activeGame = games.find(game => game.appId === selected);

  return (
    <main className="shell">
      <div className="snowfall" aria-hidden="true">{Array.from({ length: 32 }, (_, index) => <span key={index} className="snowflake" style={{ left: `${(index * 37) % 100}%`, animationDelay: `${-((index * 1.73) % 22)}s`, animationDuration: `${16 + (index % 9) * 2}s`, width: `${12 + (index % 5) * 3}px`, height: `${12 + (index % 5) * 3}px` }}><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 5V59 M32 16L22 8 M32 16L42 8 M32 48L22 56 M32 48L42 56 M8 18L56 46 M18 24L5 25 M18 24L16 12 M46 40L59 39 M46 40L48 52 M8 46L56 18 M18 40L5 39 M18 40L16 52 M46 24L59 25 M46 24L48 12" /></svg></span>)}</div>
      <header className="topbar">
        <a className="brand" href="#" onClick={event => { event.preventDefault(); setSelected(null); }} aria-label="На главную">
          <span className="brand-mark">S<span>+</span></span>
          <span>FREEPLAY <b>RADAR</b></span>
        </a>
        <div className="topbar-actions">
          <span className="top-note"><i /> НОВОГОДНИЙ КАТАЛОГ</span>
          <button className="music-toggle" type="button" onClick={toggleMusic} aria-pressed={musicOn} aria-label={musicOn ? "Выключить новогоднюю музыку" : "Включить новогоднюю музыку"} title={musicOn ? "Выключить новогоднюю музыку" : "Включить новогоднюю музыку"}>
            <span aria-hidden="true">{musicOn ? "♫" : "♪"}</span> {musicOn ? "НОВОГОДНЯЯ МУЗЫКА: ВКЛ" : "НОВОГОДНЯЯ МУЗЫКА: ВЫКЛ"}
          </button>
          <button className="vip-button" type="button" onClick={() => { setSelected(null); setVipOpen(value => !value); }}>{vipOpen ? "✦ ЗАКРЫТЬ ПРЕМИУМ ИГРЫ" : "✦ ПРЕМИУМ ИГРЫ"}</button>
        </div>
      </header>

      {activeGame ? (
        <section className="detail-view">
          <button className="back-button" onClick={() => setSelected(null)}>← Назад к каталогу</button>
          <div className="detail-card">
            <GameCover game={{ ...activeGame, headerImage: details?.header_image || activeGame.headerImage }} className="detail-cover" />
            <div className="detail-copy">
              <span className="eyebrow">{activeGame.kind === "demo" ? "STEAM DEMO" : activeGame.kind === "free" ? "STEAM FREE TO PLAY" : "STEAM GAME"} · APP ID {activeGame.appId}</span>
              <h1>{details?.name || activeGame.name}</h1>
              <p>{detailsLoading ? "Загружаем информацию из Steam…" : details?.short_description || activeGame.description}</p>
              {details?.developers?.length ? <p className="muted">Разработчик: {details.developers.join(", ")}</p> : null}
              <div className="detail-stats">
                <div><small>ТИП</small><strong>{activeGame.coop ? `Кооп · ${activeGame.kind === "demo" ? "Демо" : "Бесплатная игра"}` : activeGame.kind === "demo" ? "Демо-версия" : activeGame.kind === "free" ? "Бесплатная игра" : "Игра"}</strong></div>
                <div><small>ЖАНР</small><strong>{details?.genres?.[0]?.description || activeGame.genre}</strong></div>
                <div><small>РЕЙТИНГ STEAM</small><strong>{reviews?.total_reviews ? `${Math.round(reviews.total_positive / reviews.total_reviews * 100)}% положительных` : "Пока нет данных"}</strong></div>
                <div><small>ОТЗЫВЫ</small><strong>{reviews?.total_reviews?.toLocaleString("ru-RU") || "—"}</strong></div>
              </div>
              <a className="steam-button" href={steamStoreUrl(activeGame.appId)} target="_blank" rel="noreferrer">Открыть в Steam ↗</a>
              <section className="reviews-panel">
                <div className="reviews-heading"><div><span className="eyebrow">МНЕНИЕ ИГРОКОВ</span><h2>Отзывы об игре</h2></div><div className="review-average"><strong>★ {averageRating(userReviews.filter(item => item.target === String(activeGame.appId)))}</strong><small>{userReviews.filter(item => item.target === String(activeGame.appId)).length} отзывов</small></div></div>
                <form className="review-form" onSubmit={event => { event.preventDefault(); saveReview(String(activeGame.appId), reviewRating, reviewName, reviewText); setReviewText(""); }}>
                  <label>Ваша оценка <select value={reviewRating} onChange={event => setReviewRating(Number(event.target.value))}>{[5,4,3,2,1].map(value => <option key={value} value={value}>{value} из 5 ★</option>)}</select></label>
                  <input value={reviewName} onChange={event => setReviewName(event.target.value)} maxLength={40} placeholder="Ваше имя (необязательно)" />
                  <textarea value={reviewText} onChange={event => setReviewText(event.target.value)} maxLength={1000} required placeholder="Поделитесь впечатлением об игре…" />
                  <button type="submit">ОСТАВИТЬ ОТЗЫВ</button>
                </form>
                <div className="review-list">{userReviews.filter(item => item.target === String(activeGame.appId)).map(item => <article className="review-item" key={item.id}><div><b>{item.name}</b><span className="review-stars">{"★".repeat(item.rating)}{"☆".repeat(5-item.rating)}</span></div><time>{new Date(item.date).toLocaleDateString("ru-RU")}</time><p>{item.text}</p></article>)}{!userReviews.some(item => item.target === String(activeGame.appId)) ? <p className="review-empty">Пока нет отзывов. Будьте первым!</p> : null}</div>
              </section>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="hero">
            <div className="hero-content">
              <div className="eyebrow"><span className="pulse" /> НОВОГОДНИЙ ИГРОВОЙ ВАЙБ</div>
              <h1>Зима. Игры.<br /><span>Бесплатно.</span></h1>
              <p>{games.length.toLocaleString("ru-RU")} проверенных игр Steam в каталоге: демоверсии, бесплатные игры и кооператив. Выбирай, во что играть, и проверяй статус в Steam.</p>
              <div className="hero-meta"><span>{games.filter(game => game.kind === "demo").length.toLocaleString("ru-RU")} ДЕМО</span><b>✳</b><span>{games.filter(game => game.kind === "free").length.toLocaleString("ru-RU")} FREE</span><b>✳</b><span>{games.filter(game => game.coop && (game.kind === "free" || game.kind === "demo")).length.toLocaleString("ru-RU")} CO-OP</span><b>✳</b><span>STEAM RADAR</span></div>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="orbit orbit-one" /><div className="orbit orbit-two" />
              <div className="game-cube"><span>PLAY</span><strong>FREE</strong><i>↗</i></div>
              <div className="floating-tag tag-one">NO PAYWALL</div><div className="floating-tag tag-two">STEAM / RADAR</div><div className="holiday-tree" aria-hidden="true"><i></i><b></b><em></em><span></span></div><div className="holiday-snowman" aria-hidden="true"><i></i><b></b><em></em></div>
            </div>
          </section>

          <section className="catalog">
            <div className="catalog-heading">
              <div><div className="eyebrow">КОЛЛЕКЦИЯ</div><h2>Открой что-то новое<span>.</span></h2></div>
              <div className="game-count"><strong>{games.length.toString().padStart(3, "0")}</strong><small>ИГР В КАТАЛОГЕ</small><small>{games.filter(game => game.kind === "demo").length} ДЕМО · {games.filter(game => game.kind === "free").length} FREE · {games.filter(game => game.coop).length} CO-OP</small></div>
            </div>
            <section className="ai-recommend">
              <div className="ai-intro">
                <span className="ai-icon">✦</span>
                <div><div className="eyebrow">FREEPLAY RADAR AI</div><h2>Подберём игру под тебя<span>.</span></h2><p>Напиши своими словами, какую игру ищешь. Подборщик поймёт жанр, настроение и кооператив и покажет до 100 вариантов.</p></div>
                <button className="ai-toggle" type="button" onClick={() => setAiOpen(value => !value)}>{aiOpen ? "СВЕРНУТЬ" : "ПОДОБРАТЬ ИГРУ"} <span>↗</span></button>
              </div>
              {aiOpen ? <div className="ai-results">
                <label className="ai-prompt">ОПИШИ, ВО ЧТО ХОЧЕШЬ ИГРАТЬ
                  <input value={aiPrompt} onChange={event => setAiPrompt(event.target.value)} onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }} placeholder="Например: страшная кооперативная игра с друзьями…" />
                </label>
                <div className="ai-controls">
                  <label>ЖАНР<select value={aiGenre} onChange={event => setAiGenre(event.target.value)}><option>Любой жанр</option>{genreOptions.filter(item => item !== "Все жанры").map(item => <option key={item}>{item}</option>)}</select></label>
                  <label>ФОРМАТ ИГРЫ<select value={aiStyle} onChange={event => setAiStyle(event.target.value)}>{["Любой формат","Кооп","Одиночная","Демо","Бесплатная"].map(item => <option key={item}>{item}</option>)}</select></label>
                </div>
                <div className="ai-result-heading"><b>ТВОЯ ПОДБОРКА</b><span>ДО {aiRecommendations.length} ИГР</span></div>
                {aiRecommendations.length ? <div className="ai-game-grid">{aiRecommendations.map(game => <button className="ai-game-card" key={game.appId} onClick={() => setSelected(game.appId)}><GameCover game={game} className="ai-game-cover" alt={game.name}/><span><b>{game.name}</b><small>{game.genre} · {game.kind === "demo" ? "ДЕМО" : "БЕСПЛАТНАЯ"}{game.coop ? " · КООП" : ""}</small></span><i>↗</i></button>)}</div> : <p className="ai-empty">По этим параметрам игр не нашлось. Попробуй изменить фильтры.</p>}
              </div> : null}
            </section>
            {vipOpen ? <section className="vip-panel"><div className="vip-panel-head"><div><div className="eyebrow">ПРЕМИУМ ИГРЫ</div><h2>Премиум игры<span>.</span></h2><p>Только бесплатные игры и демоверсии. Платные и уже добавленные в основной каталог исключены.</p></div><div className="vip-head-actions"><span className="vip-total">{vipGames.length} ИГР</span></div></div><div className="vip-grid">{vipGames.map(game => <button className="vip-game" key={game.appId} onClick={() => setSelected(game.appId)}><GameCover game={game} className="vip-cover" alt={game.name} /><span><b>{game.name}</b><small>{game.kind === "demo" ? "ДЕМО" : "БЕСПЛАТНАЯ"}{game.coop ? " · КООП" : ""}</small></span></button>)}</div></section> : null}
            <nav className="category-tabs" aria-label="Категории игр">
              {(["demo", "coop", "free", "all"] as Filter[]).map(value => <button key={value} className={filter === value ? "category-tab active" : "category-tab"} onClick={() => { setFilter(value); setGenreFilter("Все жанры"); }}>{value === "demo" ? "ДЕМО" : value === "coop" ? "КООП" : value === "free" ? "БЕСПЛАТНЫЕ ИГРЫ" : "ВСЕ ИГРЫ"}<small>{value === "demo" ? games.filter(game => game.kind === "demo").length : value === "coop" ? games.filter(game => game.coop && (game.kind === "free" || game.kind === "demo")).length : value === "free" ? games.filter(game => game.kind === "free").length : games.length}</small></button>)}
            </nav>
            <div className="genre-toolbar"><span>ЖАНРЫ</span>{genreOptions.map(genre => <button key={genre} className={genreFilter === genre ? "genre-chip active" : "genre-chip"} onClick={() => setGenreFilter(genre)}>{genre}</button>)}</div>
            <div className="toolbar">
              <label className="searchbox"><span>⌕</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Найти игру или жанр…" /></label>
            </div>
            {loading ? <div className="empty-state">Проверяем игры в Steam…</div> : visibleGames.length ? (
              <div className="game-grid">
                {visibleGames.map((game, index) => <button className="game-card" key={game.appId} onClick={() => setSelected(game.appId)}>
                  <div className="game-image-wrap"><GameCover game={game} className="catalog-cover" /><span className="game-number">{String(index + 1).padStart(2, "0")}</span><span className="game-open">↗</span></div>
                  <div className="game-info"><div className="game-kind"><strong>{game.coop ? "КООП" : game.kind === "demo" ? "ДЕМО" : game.kind === "free" ? "БЕСПЛАТНАЯ ИГРА" : "ИГРА"}</strong>{game.coop ? <em>{game.kind === "demo" ? "ДЕМО" : "БЕСПЛАТНАЯ"}</em> : null}<span>STEAM</span></div><h3>{game.name}</h3><p className="game-subgenres">{game.genre}</p></div>
                </button>)}
              </div>
            ) : <div className="empty-state">{games.length ? "Ничего не найдено. Измени запрос или фильтр." : "Steam временно не подтвердил игры. Обнови страницу позже."}</div>}
          </section>
        </>
      )}
      <section className="site-reviews reviews-panel">
        <div className="reviews-heading"><div><span className="eyebrow">ОБРАТНАЯ СВЯЗЬ</span><h2>Отзывы о сайте</h2><p>Оцените каталог и расскажите, что стоит улучшить.</p></div><div className="review-average"><strong>★ {averageRating(userReviews.filter(item => item.target === "site"))}</strong><small>{userReviews.filter(item => item.target === "site").length} отзывов</small></div></div>
        <button className="site-reviews-toggle" type="button" onClick={() => setSiteReviewsOpen(value => !value)}>{siteReviewsOpen ? "СКРЫТЬ ОТЗЫВЫ" : "НАПИСАТЬ ОТЗЫВ О САЙТЕ"}</button>
        {siteReviewsOpen ? <form className="review-form" onSubmit={event => { event.preventDefault(); saveReview("site", siteRating, siteName, siteText); setSiteText(""); }}>
          <label>Оценка сайта <select value={siteRating} onChange={event => setSiteRating(Number(event.target.value))}>{[5,4,3,2,1].map(value => <option key={value} value={value}>{value} из 5 ★</option>)}</select></label>
          <input value={siteName} onChange={event => setSiteName(event.target.value)} maxLength={40} placeholder="Ваше имя (необязательно)" />
          <textarea value={siteText} onChange={event => setSiteText(event.target.value)} maxLength={1000} required placeholder="Что понравилось или что исправить?" />
          <button type="submit">ОТПРАВИТЬ ОТЗЫВ</button>
        </form> : null}
        <div className="review-list">{userReviews.filter(item => item.target === "site").map(item => <article className="review-item" key={item.id}><div><b>{item.name}</b><span className="review-stars">{"★".repeat(item.rating)}{"☆".repeat(5-item.rating)}</span></div><time>{new Date(item.date).toLocaleDateString("ru-RU")}</time><p>{item.text}</p></article>)}{!userReviews.some(item => item.target === "site") ? <p className="review-empty">Отзывов о сайте пока нет.</p> : null}</div>
      </section>
      <footer><span>FREEPLAY RADAR © 2026</span><span>НЕЗАВИСИМЫЙ КАТАЛОГ · НЕ СВЯЗАН С VALVE</span></footer>
    </main>
  );
}
