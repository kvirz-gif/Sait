import { useEffect, useMemo, useRef, useState } from "react";
import { seedGames, type Game } from "./games";
import {
  getSteamDetails,
  getSteamReviews,
  loadVerifiedSeeds,
  steamImageUrl,
  steamStoreUrl,
  type SteamDetails,
  type SteamReviewSummary,
} from "./steam";

type Filter = "all" | "free" | "demo";

export default function App() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<number | null>(null);
  const [details, setDetails] = useState<SteamDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [reviews, setReviews] = useState<SteamReviewSummary | null>(null);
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

  function toggleMusic() {
    if (musicOn) {
      stopMusic();
      return;
    }
    const AudioContextConstructor = window.AudioContext;
    if (!AudioContextConstructor) return;
    const context = new AudioContextConstructor();
    audioRef.current = context;
    const notes = [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 349.23];
    let noteIndex = 0;
    const playNote = () => {
      if (context.state === "closed") return;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      const now = context.currentTime;
      oscillator.type = "sine";
      oscillator.frequency.value = notes[noteIndex % notes.length];
      oscillator.detune.value = noteIndex % 2 === 0 ? -3 : 3;
      envelope.gain.setValueAtTime(0.0001, now);
      envelope.gain.exponentialRampToValueAtTime(0.012, now + 0.45);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
      oscillator.connect(envelope);
      envelope.connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + 2.5);
      noteIndex += 1;
    };
    void context.resume();
    playNote();
    musicTimerRef.current = window.setInterval(playNote, 1900);
    setMusicOn(true);
  }

  useEffect(() => {
    let active = true;
    // Render the complete curated catalogue immediately; live Steam verification
    // refreshes it in the background and must never leave the page blank.
    setGames(seedGames);
    loadVerifiedSeeds(seedGames)
      .then(found => {
        if (active && found.length > 0) setGames(found);
      })
      .catch(() => {
        if (active) setGames(seedGames);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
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

  useEffect(() => () => {
    if (musicTimerRef.current !== null) window.clearInterval(musicTimerRef.current);
    if (audioRef.current && audioRef.current.state !== "closed") void audioRef.current.close();
  }, []);

  const visibleGames = useMemo(() => games.filter(game => {
    const query = search.trim().toLocaleLowerCase("ru");
    const matchesText = !query || game.name.toLocaleLowerCase("ru").includes(query) || game.genre.toLocaleLowerCase("ru").includes(query);
    const matchesFilter = filter === "all" || game.kind === filter;
    return matchesText && matchesFilter;
  }), [games, search, filter]);

  const activeGame = games.find(game => game.appId === selected);

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={event => { event.preventDefault(); setSelected(null); }} aria-label="На главную">
          <span className="brand-mark">S<span>+</span></span>
          <span>FREEPLAY <b>RADAR</b></span>
        </a>
        <div className="topbar-actions">
          <span className="top-note"><i /> ДАННЫЕ STEAM</span>
          <button className="music-toggle" type="button" onClick={toggleMusic} aria-pressed={musicOn} aria-label={musicOn ? "Выключить музыку" : "Включить музыку"} title={musicOn ? "Выключить спокойную музыку" : "Включить спокойную музыку"}>
            <span aria-hidden="true">{musicOn ? "♫" : "♪"}</span> {musicOn ? "МУЗЫКА ВКЛ" : "МУЗЫКА ВЫКЛ"}
          </button>
        </div>
      </header>

      {activeGame ? (
        <section className="detail-view">
          <button className="back-button" onClick={() => setSelected(null)}>← Назад к каталогу</button>
          <div className="detail-card">
            <img className="detail-cover" src={details?.header_image || steamImageUrl(activeGame.appId)} alt="" />
            <div className="detail-copy">
              <span className="eyebrow">{activeGame.kind === "demo" ? "STEAM DEMO" : "STEAM FREE TO PLAY"} · APP ID {activeGame.appId}</span>
              <h1>{details?.name || activeGame.name}</h1>
              <p>{detailsLoading ? "Загружаем информацию из Steam…" : details?.short_description || activeGame.description}</p>
              {details?.developers?.length ? <p className="muted">Разработчик: {details.developers.join(", ")}</p> : null}
              <div className="detail-stats">
                <div><small>ТИП</small><strong>{activeGame.kind === "demo" ? "Демо-версия" : "Бесплатная игра"}</strong></div>
                <div><small>ЖАНР</small><strong>{details?.genres?.[0]?.description || activeGame.genre}</strong></div>
                <div><small>РЕЙТИНГ STEAM</small><strong>{reviews?.total_reviews ? `${Math.round(reviews.total_positive / reviews.total_reviews * 100)}% положительных` : "Пока нет данных"}</strong></div>
                <div><small>ОТЗЫВЫ</small><strong>{reviews?.total_reviews?.toLocaleString("ru-RU") || "—"}</strong></div>
              </div>
              <a className="steam-button" href={steamStoreUrl(activeGame.appId)} target="_blank" rel="noreferrer">Открыть в Steam ↗</a>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="hero">
            <div className="hero-content">
              <div className="eyebrow"><span className="pulse" /> ТВОЯ СЛЕДУЮЩАЯ ИГРА — БЕСПЛАТНО</div>
              <h1>Играй больше.<br /><span>Плати меньше.</span></h1>
              <p>Находи бесплатные игры и демоверсии Steam в одном месте. Без мусора, скрытых платежей и лишнего поиска.</p>
              <div className="hero-meta"><span>STEAM-КАТАЛОГ</span><b>✳</b><span>БЕСПЛАТНО</span><b>✳</b><span>ОБНОВЛЯЕМЫЕ ДАННЫЕ</span></div>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="orbit orbit-one" /><div className="orbit orbit-two" />
              <div className="game-cube"><span>PLAY</span><strong>FREE</strong><i>↗</i></div>
              <div className="floating-tag tag-one">NO PAYWALL</div><div className="floating-tag tag-two">STEAM / RADAR</div>
            </div>
          </section>

          <section className="catalog">
            <div className="catalog-heading">
              <div><div className="eyebrow">КОЛЛЕКЦИЯ</div><h2>Открой что-то новое<span>.</span></h2></div>
              <div className="game-count"><strong>{games.length.toString().padStart(2, "0")}</strong><small>ПРОВЕРЕНО</small></div>
            </div>
            <div className="toolbar">
              <label className="searchbox"><span>⌕</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Найти игру или жанр…" /></label>
              <div className="filters" aria-label="Фильтр игр">
                {(["all", "free", "demo"] as Filter[]).map(value => <button key={value} className={filter === value ? "filter active" : "filter"} onClick={() => setFilter(value)}>{value === "all" ? "Все игры" : value === "free" ? "Бесплатные" : "Демоверсии"}</button>)}
              </div>
            </div>
            {loading ? <div className="empty-state">Проверяем игры в Steam…</div> : visibleGames.length ? (
              <div className="game-grid">
                {visibleGames.map((game, index) => <button className="game-card" key={game.appId} onClick={() => setSelected(game.appId)}>
                  <div className="game-image-wrap"><img src={steamImageUrl(game.appId)} alt="" loading="lazy" onError={event => { event.currentTarget.style.opacity = "0"; }} /><span className="game-number">{String(index + 1).padStart(2, "0")}</span><span className="game-open">↗</span></div>
                  <div className="game-info"><div className="game-kind">{game.kind === "demo" ? "ДЕМО-ВЕРСИЯ" : "БЕСПЛАТНАЯ ИГРА"} <span>STEAM</span></div><h3>{game.name}</h3><p>{game.genre}</p></div>
                </button>)}
              </div>
            ) : <div className="empty-state">{games.length ? "Ничего не найдено. Измени запрос или фильтр." : "Steam временно не подтвердил игры. Обнови страницу позже."}</div>}
          </section>
        </>
      )}
      <footer><span>FREEPLAY RADAR © 2026</span><span>НЕЗАВИСИМЫЙ КАТАЛОГ · НЕ СВЯЗАН С VALVE</span></footer>
    </main>
  );
}
