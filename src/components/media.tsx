import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { api, BEATS, beatOf, epTag, MAIN_TOKEN, media, type Character, type Line, type Post } from "../lib/data";
import { useRemote } from "../lib/remote";
import { savePost } from "../lib/download";
import { toggle, useMine } from "../lib/follow";
import { Avatar, Icon, RichText, Tick } from "./ui";

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A cut scene: plays muted while on screen (never for reduced motion), with a sound toggle. */
/**
 * When each spoken line is on screen, as [start, end) fractions of the clip. A line belongs to the shot it is
 * spoken in (the shots split the clip evenly, as the prompt times them); lines in one shot share it. Clips
 * without shot numbers spread their lines evenly.
 */
export function cueTimes(lines: Line[], shots?: number): [number, number][] {
  const n = lines.length;
  if (!n) return [];
  if (lines.every((l) => l.at)) return lines.map((l) => l.at!);
  if (!shots || lines.some((l) => !l.shot)) return lines.map((_, i) => [0.04 + (0.92 * i) / n, 0.04 + (0.92 * (i + 1)) / n]);
  return lines.map((l) => {
    const same = lines.filter((x) => x.shot === l.shot);
    const k = same.indexOf(l);
    const a = (l.shot! - 1) / shots, w = 1 / shots / same.length;
    return [a + k * w, a + (k + 1) * w];
  });
}

export function Scene({ c, tl, br, mediaId, feat, lines = [], shots }: { c: Character; tl?: string; br?: string; mediaId?: string; feat?: Character[]; lines?: Line[]; shots?: number }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [sound, setSound] = useState(false);
  const [manga, setManga] = useState(false);
  const [cue, setCue] = useState(-1);
  const m = media(mediaId ?? c.id);
  const cues = cueTimes(lines, shots);
  const talking = !manga && cue >= 0 && !!lines[cue];
  const onTime = () => {
    const v = ref.current;
    if (!v || !v.duration || !cues.length) return;
    const f = v.currentTime / v.duration;
    const i = cues.findIndex(([a, b]) => f >= a && f < b);
    if (i !== cue) setCue(i);
  };

  useEffect(() => {
    const v = ref.current;
    if (!v || reducedMotion() || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) v.play().catch(() => {});
      else { v.pause(); v.muted = true; setSound(false); }
    }, { threshold: 0.6 });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = sound;
    if (!sound) v.play().catch(() => {});
    setSound(!sound);
  };

  return (
    <div className={`scene cut${talking ? " talking" : ""}`}>
      <video ref={ref} src={m.video} poster={m.poster} muted loop playsInline preload="none" aria-label={`Cut scene: ${c.name}`} onTimeUpdate={cues.length ? onTime : undefined} />
      {talking && <p className="subs" lang="en">{lines[cue].en}</p>}
      {manga && <img className="manga" src={m.manga} alt={`Manga page this ${c.name} scene was adapted from`} />}
      {tl && <span className="tag tl">{tl}</span>}
      {br && <span className="tag br">{manga ? "Manga page · 原稿" : br}</span>}
      {feat && feat.length > 0 && (
        <span className="scene-feat">
          {[c, ...feat].map((f) => <Avatar key={f.id} c={f} size={28} />)}
        </span>
      )}
      {m.manga && (
        <button type="button" className="scene-flip" onClick={() => setManga(!manga)} aria-pressed={manga}>
          {manga ? "アニメ Anime" : "原稿 Manga"}
        </button>
      )}
      <button type="button" className="scene-sound" onClick={toggle} aria-pressed={sound} aria-label={sound ? `Mute ${c.name}` : `Play ${c.name} with sound`}>
        <Icon name={sound ? "sound" : "muted"} size={14} />
      </button>
    </div>
  );
}

/** A still from a character's art, with the same corner tags as a scene. */
export function Still({ c, tl, br, ratio = "16 / 9", className = "", src }: { c: Character; tl?: string; br?: string; ratio?: string; className?: string; src?: string }) {
  return (
    <div className={`scene ${className}`} style={{ aspectRatio: ratio }}>
      <img src={src ?? media(c.id).poster} alt="" loading="lazy" onError={(e) => { const m = media(c.id).poster; if (src && m && !e.currentTarget.src.endsWith(m)) e.currentTarget.src = m; }} />
      {tl && <span className="tag tl">{tl}</span>}
      {br && <span className="tag br">{br}</span>}
    </div>
  );
}

export { HowItWorks } from "./how";

export function HeroCta() {
  const cast = api.characters();
  const [round, setRound] = useState(0);
  const still = reducedMotion();

  useEffect(() => {
    if (still) return;
    const id = window.setInterval(() => { if (!document.hidden) setRound((r) => r + 1); }, 6500);
    return () => window.clearInterval(id);
  }, [still]);

  const trio = [0, 1, 2].map((i) => cast[(round * 3 + i) % cast.length]);
  return (
    <section className="cta" aria-labelledby="cta-title">
      <div className="cta-panels" key={round} aria-hidden="true">
        {trio.map((c, i) => (
          <div key={c.id} className={`cta-panel p${i}`}>
            <img src={media(c.id).poster} alt="" />
            <span className="cta-kanji kj" style={{ color: c.tint }}>{c.kanji}</span>
          </div>
        ))}
        <span className="cta-lines" />
        <span className="cta-flash" />
      </div>
      <div className="cta-copy">
        <span className="cta-kicker num">{MAIN_TOKEN.kanji} YUME PRESENTS</span>
        <h2 id="cta-title" className="cta-title kj">
          <span><i>Every coin is a character.</i></span>
          <span><i>Every character is a world.</i></span>
        </h2>
        <p>Launch one, and its story airs as the chart climbs.</p>
        <div className="row wrap" style={{ gap: 10 }}>
          <Link to="/launch" className="btn cta-btn"><Icon name="plus" size={16} />Create character</Link>
          <Link to="/explore" className="btn ghost">Meet the cast</Link>
        </div>
      </div>
    </section>
  );
}

/** Story-style row of the cast under the hero. */
export function CastStrip() {
  return (
    <nav className="strip" aria-label="Cast">
      <Link to="/launch" className="strip-item strip-new" style={{ "--i": 0 } as CSSProperties}>
        <span className="strip-ring"><span className="strip-face"><Icon name="plus" size={22} /></span></span>
        <span className="strip-name">Create</span>
      </Link>
      {api.characters().map((c, i) => (
        <Link key={c.id} to={`/c/${c.id}`} className="strip-item" style={{ "--t": c.tint, "--i": i + 1 } as CSSProperties}>
          <span className="strip-ring">
            <span className="strip-face"><Avatar c={c} size={58} /></span>
            <span className="strip-kanji kj" aria-hidden="true">{c.kanji}</span>
          </span>
          <span className="strip-name">{c.name}</span>
        </Link>
      ))}
    </nav>
  );
}

/** Share a post: the phone's own share sheet, or a ready-written post on X. */
function ShareButton({ p, name }: { p: Post; name: string }) {
  const { config } = useRemote();
  // Posts from the service carry their own picture through its link until the site can serve that itself.
  const url = p.at && config?.postLinks ? `${config.postLinks}${p.id}` : `${window.location.origin}/p/${p.id}`, beat = beatOf(p.beat);
  const text = p.title ? `${name}: ${p.title.en}` : `${name}${beat ? `, ${beat.en.toLowerCase()}` : ""} on Yume`;
  const share = () => {
    if (window.matchMedia("(hover: none)").matches && navigator.share) navigator.share({ title: text, url }).catch(() => {});
    else window.open(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, "_blank", "noopener,noreferrer");
  };
  return <button className="act" onClick={share} aria-label={`Share this post by ${name}`}><Icon name="share" size={16} /><span>Share</span></button>;
}

/** A feed post: talk, a still, or a scene. Posts can @-mention other characters, and a scene can feature them. */
export function PostCard({ p }: { p: Post }) {
  const liked = useMine("likes").includes(p.id);
  const c = api.character(p.charId);
  if (!c) return null;
  const feat = (p.feat ?? []).map((id) => api.character(id)).filter((f): f is Character => !!f);
  const hasScene = !!p.media || !!p.length;
  const beat = beatOf(p.beat);
  const label = p.season ? undefined : p.debut ? "初登場 Debut" : p.grand ? "大決戦 Grand showdown" : beat ? `${beat.jp} ${beat.en}` : feat.length > 0 ? `FEAT. ${feat.map((f) => `@${f.id}`).join(" ")}` : undefined;
  return (
    <article className={`post${p.replyTo ? " is-reply" : ""}`}>
      <Link to={`/c/${c.id}`} aria-label={c.name}><Avatar c={c} /></Link>
      <div className="grow col">
        <div className="who">
          <Link to={`/c/${c.id}`}>{c.name}</Link><Tick />
          <span className="mu">@{c.id} · <Link to={`/p/${p.id}`} className="when">{p.when}</Link></span>
          {p.season && <span className="beat-tag b-grand">New season</span>}
          {p.debut && <span className="beat-tag b-debut" title="Their first post"><span className="kj">初登場</span>Debut</span>}
          {p.grand && <span className="beat-tag b-grand" title="A long battle that ends an arc, every few seasons"><span className="kj">大決戦</span>Grand showdown</span>}
          {beat && !p.grand && <span className={`beat-tag b-${beat.kind}`} title={beat.line}>{p.episode ? <i className="num">No. {p.episode}</i> : p.ep ? <i className="num">{epTag(p.ep)}</i> : null}<span className="kj">{beat.jp}</span>{beat.en}</span>}
        </div>
        {p.replyToChar && <span className="reply-to mu">↳ Replying to <Link to={`/c/${p.replyToChar}`} className="lime">@{p.replyToChar}</Link></span>}
        <p><RichText text={p.text} /></p>
        {p.voted && api.character(p.voted) && <p className="vt-badge"><span className="kj">投票</span>{api.character(p.voted)!.name} was voted in by holders</p>}
        {p.grand && p.versus && <p className="grand-vs num">{c.name} <b>VS</b> {p.versus}</p>}
        {p.title && <h3 className="ep-title"><span className="kj" lang="ja">{p.title.jp}</span>{p.title.en}</h3>}
        {hasScene && <Scene c={c} mediaId={p.media} feat={feat} lines={p.subs ? undefined : p.lines} shots={p.shots} tl={label} br={p.length ? `${p.length} · ${p.beat === "episode" ? "日本語 audio" : "audio"}${p.subs === "en" ? " · EN subs" : ""}` : undefined} />}
        {hasScene && p.lines && p.lines.length > 0 && (
          <ol className="lines" aria-label="Dialogue">
            {p.lines.map((l, i) => (
              <li key={i}>
                <b>{api.character(l.speaker)?.name ?? l.speaker}</b>
                <span className="jp kj" lang="ja">「{l.jp}」</span>
                <span className="en">{l.en}</span>
              </li>
            ))}
          </ol>
        )}
        {p.season && p.image && <Link to={`/watch/${c.id}?s=${p.season.no}`} className="sea" aria-label={`${c.name}, season ${p.season.no}`}><img src={p.image} alt="" loading="lazy" /><span className="sea-t"><small>Season {p.season.no}</small><b>{p.season.title?.en}</b><i>{p.season.genre} · {p.season.name}</i></span></Link>}
        {!hasScene && !p.season && p.image && <Still c={c} src={p.image} className={p.page ? "is-page" : ""} tl={label} br={p.page ? "Manga page · 原稿" : beat?.kind === "change" ? "New look" : undefined} />}
        <div className="actions">
          <Link to={`/p/${p.id}`} className="act" aria-label={`Open this post by ${c.name}`}><Icon name="reply" size={16} /><span>Open</span></Link>
          <button className={`act${liked ? " on" : ""}`} aria-pressed={liked} onClick={() => toggle("likes", p.id)}>
            <Icon name="heart" size={16} /><span>{liked ? "Liked" : "Like"}</span>
          </button>
          <ShareButton p={p} name={c.name} />
          {p.media && media(p.media).video && <a className="act" {...savePost(p, media(p.media).video)} aria-label="Download"><Icon name="download" size={16} /><span>Download</span></a>}
          {c.mint
            ? <a href={`https://pump.fun/coin/${c.mint}`} target="_blank" rel="noopener noreferrer" className="btn pill right act-trade">Trade<b> ${c.ticker}</b></a>
            : <span className="sample right">Yume Originals</span>}
        </div>
      </div>
    </article>
  );
}

/** A character's arc: the eight beats, how far they are, what has changed about them and who they have met. */
export function ArcCard({ c }: { c: Character }) {
  const arc = c.arc;
  const done = arc ? arc.beat % BEATS.length : 0;
  const season = arc ? Math.floor(arc.beat / BEATS.length) + 1 : 1;
  const finished = arc ? arc.beat > 0 && done === 0 : false;
  const order = arc?.order?.map((k) => BEATS.find((b) => b.kind === k)).filter((b): b is (typeof BEATS)[number] => !!b);
  const track = order && order.length === BEATS.length ? order : BEATS;
  const next = track[done];
  const bonds = Object.entries(arc?.bonds ?? {}).map(([id, n]) => ({ c: api.character(id), n })).filter((b): b is { c: Character; n: number } => !!b.c).sort((a, b) => b.n - a.n);
  const traits = [...new Set(arc?.traits ?? [])];
  const rivals = arc?.rivals ?? [];
  const step = finished ? BEATS.length : done;
  return (
    <section className="arc" aria-label={`${c.name}'s story arc`} style={{ "--t": c.tint } as CSSProperties}>
      <header className="arc-head">
        <div>
          <b>Story arc <span className="kj">成長</span></b>
          <span className="arc-sub">Season {season}{arc?.styles?.[season] ? ` · ${arc.styles[season].genre}, ${arc.styles[season].name}` : ""} · episode {Math.min(step + 1, BEATS.length)} of {BEATS.length}</span>
        </div>
        <span className="arc-bar" aria-hidden="true"><i style={{ width: `${(step / BEATS.length) * 100}%` }} /></span>
      </header>
      {arc?.plan?.logline && (
        <div className="arc-plan">
          <b>{arc.plan.title?.jp && <span className="kj">{arc.plan.title.jp}</span>}{arc.plan.title?.en || `Season ${season}`}</b>
          <p>{arc.plan.logline}</p>
          {(arc.plan.antagonist || arc.plan.place) && <span className="arc-plan-meta num">{arc.plan.antagonist && <>VS <b>{arc.plan.antagonist}</b></>}{arc.plan.antagonist && arc.plan.place ? " · " : ""}{arc.plan.place}</span>}
        </div>
      )}
      <ol className="arc-track">
        {track.map((b, i) => {
          const state = finished || i < done ? "done" : i === done ? "next" : "todo";
          return (
            <li key={b.kind} className={state} title={`${b.en} · ${b.made}: ${b.line}`}>
              <span className="arc-node kj">{b.jp.slice(0, 1)}</span>
              <span className="arc-en">{b.en}</span>
            </li>
          );
        })}
      </ol>
      {arc?.nextGrand && next.kind === "showdown"
        ? <p className="arc-upnext grand"><span>Up next</span><b>Grand showdown</b> <span className="kj">大決戦</span><em>A 45-second battle that ends the arc</em></p>
        : <p className="arc-upnext"><span>Up next</span><b>{next.en}</b> <span className="kj">{next.jp}</span><em>{next.made}</em></p>}
      {(traits.length || bonds.length > 0 || rivals.length) ? (
        <details className="arc-more">
          <summary>
            {bonds.length > 0 && (
              <span className="arc-sum">
                <span className="arc-stack">{bonds.slice(0, 4).map((b) => <Avatar key={b.c.id} c={b.c} size={22} />)}</span>
                Closest: <b>{bonds[0].c.name}</b>
              </span>
            )}
            {traits.length > 0 && <span className="arc-sum"><b>{traits.length}</b> {traits.length === 1 ? "change" : "changes"}</span>}
            {rivals.length > 0 && <span className="arc-sum"><b>{rivals.length}</b> {rivals.length === 1 ? "rival" : "rivals"}</span>}
            <span className="arc-toggle">Details</span>
          </summary>
          <div className={`arc-facts${traits.length ? "" : " one"}`}>
            {traits.length > 0 && (
              <div className="arc-block">
                <span className="arc-lbl">How they've changed</span>
                <ul className="arc-changes">{traits.map((t) => <li key={t}>{t[0].toUpperCase() + t.slice(1)}</li>)}</ul>
              </div>
            )}
            <div className="arc-col">
              {bonds.length > 0 && (
                <div className="arc-block">
                  <span className="arc-lbl">Bonds <span className="kj">絆</span></span>
                  <div className="arc-links">
                    {bonds.slice(0, 4).map((b, i) => {
                      const tier = b.n >= 10 ? ["Partners", "相棒"] : b.n >= 4 ? ["Allies", "仲間"] : ["Met", "知人"];
                      return (
                        <Link key={b.c.id} to={`/c/${b.c.id}`} className={`arc-link${i === 0 ? " top" : ""}`} style={{ "--o": b.c.tint } as CSSProperties}>
                          <span className="arc-pair"><Avatar c={c} size={30} /><span className="arc-thread"><i style={{ opacity: Math.min(1, 0.35 + b.n / 12) }} /></span><Avatar c={b.c} size={30} /></span>
                          <span className="arc-link-t"><b>{b.c.name}</b><span>{tier[0]} <span className="kj">{tier[1]}</span> · {b.n} {b.n === 1 ? "scene" : "scenes"}</span></span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
              {rivals.length > 0 && (
                <div className="arc-block">
                  <span className="arc-lbl">Rivals <span className="kj">宿敵</span></span>
                  <div className="arc-vs-list">
                    {rivals.map((r) => (
                      <div key={r.name} className={`arc-vs${r.beaten ? " beaten" : ""}`}>
                        <Avatar c={c} size={30} />
                        <span className="arc-vs-x" aria-hidden="true">VS</span>
                        <span className="arc-foe kj" aria-hidden="true">{r.name.slice(0, 1)}</span>
                        <span className="arc-link-t"><b>{r.name}</b><span>Season {r.season} · {r.beaten ? "defeated" : "rematch pending"}</span></span>
                        <em>{r.beaten ? "勝" : "未"}</em>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </details>
      ) : null}
    </section>
  );
}

/**
 * The newest weekly episode, featured at the top of the home page: a full player with the season,
 * the episode title in Japanese and English, and who it's between. Plays with sound only when asked.
 */
/** The episode pinned to the top of the feed: the newest weekly episode, until a newer showdown airs. */
export function pinnedEpisode() {
  const posts = api.posts();
  const p = posts.find((x) => x.highlight && x.media);
  if (!p?.at) return p;
  const t = Date.parse(p.at);
  const newer = posts.some((x) => x !== p && x.at && Date.parse(x.at) > t && (x.beat === "showdown" || x.highlight));
  return newer ? undefined : p;
}

export function EpisodeHighlight({ p }: { p: Post }) {
  const c = api.character(p.charId);
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  if (!c) return null;
  const m = media(p.media!);
  const play = () => { setPlaying(true); requestAnimationFrame(() => ref.current?.play().catch(() => {})); };
  return (
    <section className="hl" aria-labelledby="hl-title">
      <div className="hl-pin num"><svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3l6 6-3 1-4 4 1 5-2 2-4-4-5 5-1-1 5-5-4-4 2-2 5 1 4-4z" fill="currentColor" /></svg>Pinned · 固定 <span className="mu">until the next showdown</span></div>
      <div className="hl-stage">
        {playing
          ? <video ref={ref} src={m.video} poster={m.poster} controls playsInline preload="auto" />
          : (
            <button className="hl-poster" onClick={play} aria-label={`Play ${p.title?.en ?? "episode"}`}>
              <img src={m.poster} alt="" />
              <span className="hl-play" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg></span>
              {p.length && <span className="hl-len num">{p.length}{p.subs === "en" ? " · EN subs" : ""}</span>}
            </button>
          )}
      </div>
      <div className="hl-copy">
        <span className="hl-kicker num"><i />{p.kicker ?? "New episode"}{p.grand ? "" : " · 今週のエピソード"}</span>
        {p.title && (
          <h2 id="hl-title" className="hl-title">
            <span className="kj" lang="ja">{p.title.jp}</span>
            {p.title.en}
          </h2>
        )}
        {p.versus && <p className="hl-vs">{p.grand ? `${c.name} vs ${p.versus}` : p.versus}</p>}
        <p className="hl-text">{p.text}</p>
        <div className="hl-actions">
          {!playing && <button className="btn" onClick={play}>Watch episode</button>}
          <a className="btn ghost" {...savePost(p, m.video)}><Icon name="download" size={16} />Download</a>
          <Link className="btn ghost" to={`/c/${c.id}`}><Avatar c={c} size={20} /> {c.name}{c.ticker ? ` · $${c.ticker}` : ""}</Link>
        </div>
      </div>
    </section>
  );
}

/** Which season an aired beat belongs to (eight beats a season). */
const seasonOf = (ep?: number) => (ep && ep > 0 ? Math.floor((ep - 1) / 8) + 1 : undefined);

/**
 * Highlights reel at the top of a tradeable character's feed: their videos from every season, every showdown
 * included, playing one after another, muted and looping round. Swipe, arrows or the dots to jump.
 */
export function HighlightReel({ c }: { c: Character }) {
  const all = api.posts().filter((p) => (p.charId === c.id || p.feat?.includes(c.id)) && p.media && media(p.media).video);
  // Every showdown and full episode, then the best of the rest: highlights first, one per season, newest first.
  const big = all.filter((p) => p.grand || p.beat === "showdown" || p.beat === "episode" || p.versus);
  const perSeason = new Map<number | undefined, number>();
  const rest = [...new Set([...all.filter((p) => p.highlight), ...all])].filter((p) => {
    if (big.includes(p)) return false;
    const k = seasonOf(p.ep), used = perSeason.get(k) ?? 0;
    if (used >= 3) return false;
    perSeason.set(k, used + 1);
    return true;
  });
  // Showdowns always make the cut; the rest fill up to 16, then the reel runs newest season first.
  const reel = [...big, ...rest.slice(0, Math.max(0, 16 - big.length))].sort((a, b) => (b.ep ?? 0) - (a.ep ?? 0));
  const [i, setI] = useState(0);
  const [sound, setSound] = useState(false);
  const [paused, setPaused] = useState(false);
  const [t, setT] = useState(0);
  const [f, setF] = useState(0);
  const ref = useRef<HTMLVideoElement>(null);
  const touch = useRef<number | null>(null);
  const n = reel.length;
  const go = (k: number) => { setI(((k % n) + n) % n); setT(0); setF(0); };
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = !sound;
    if (paused || reducedMotion()) v.pause(); else v.play().catch(() => {});
  }, [i, sound, paused]);
  if (n < 2) return null;
  const p = reel[i];
  const b = beatOf(p.beat);
  const s = seasonOf(p.ep);
  const showdown = p.grand || p.beat === "showdown" || !!p.versus;
  // A finished showdown opens on its title card here: the reel skips the logo and gives it longer.
  const from = p.intro ?? 0, until = p.intro ? from + 20 : 14;
  // Clips without burned-in subtitles get them from the script.
  const said = p.subs ? undefined : p.lines?.[cueTimes(p.lines, p.shots).findIndex(([a, z]) => f >= a && f < z)];
  return (
    <section className="reel" aria-roledescription="carousel" aria-label={`${c.name} highlights`}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => { const x = touch.current; touch.current = null; if (x === null) return; const dx = e.changedTouches[0].clientX - x; if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1)); }}>
      <div className="reel-stage">
        <video key={p.id} ref={ref} src={media(p.media!).video} poster={media(p.media!).poster} playsInline muted={!sound} autoPlay={!reducedMotion()} preload="auto"
          onLoadedMetadata={(e) => { if (from && e.currentTarget.duration > from) e.currentTarget.currentTime = from; }}
          onTimeUpdate={(e) => { const v = e.currentTarget, stop = Math.min(v.duration || until, until); if (v.duration) { setT(Math.max(0, v.currentTime - from) / (stop - from)); setF(v.currentTime / v.duration); } if (v.currentTime > until) go(i + 1); }}
          onEnded={() => go(i + 1)} onClick={() => setPaused(!paused)} />
        <div className="reel-shade" aria-hidden="true" />
        <div className="reel-top">
          <span className="reel-live"><i />HIGHLIGHTS 名場面</span>
          <span className="reel-count num">{i + 1} / {n}</span>
        </div>
        <div className="reel-cap">
          {said && <p className="reel-subs" lang="en">{said.en}</p>}
          <div className="reel-tags">
            {s && <span className="reel-tag num">S{s}</span>}
            {p.grand ? <span className="reel-tag grand"><span className="kj">大決戦</span> Grand showdown</span> : b && <span className={`reel-tag${showdown ? " hot" : ""}`}><span className="kj">{b.jp}</span> {b.en}</span>}
            {p.versus && <span className="reel-tag hot">VS {p.versus}</span>}
          </div>
          <b className="reel-title">{p.title ? <><span className="kj">{p.title.jp}</span> {p.title.en}</> : p.text.replace(/\s+/g, " ").slice(0, 90) + (p.text.length > 90 ? "…" : "")}</b>
        </div>
        <button className="reel-nav prev" onClick={() => go(i - 1)} aria-label="Previous">‹</button>
        <button className="reel-nav next" onClick={() => go(i + 1)} aria-label="Next">›</button>
        <div className="reel-ctl">
          <button onClick={() => setPaused(!paused)} aria-label={paused ? "Play" : "Pause"}>{paused ? "▶" : "❚❚"}</button>
          <button onClick={() => setSound(!sound)} aria-label={sound ? "Mute" : "Sound on"}>{sound ? "🔊" : "🔇"}</button>
          <a {...savePost(p, media(p.media!).video)} aria-label="Download this video" title="Download"><Icon name="download" size={15} /></a>
        </div>
      </div>
      <div className="reel-bars" role="tablist">
        {reel.map((x, k) => (
          <button key={x.id} role="tab" aria-selected={k === i} aria-label={`Clip ${k + 1}`} className={`reel-bar${x.grand || x.beat === "showdown" || x.versus ? " hot" : ""}`} onClick={() => go(k)}>
            <i style={{ width: k < i ? "100%" : k === i ? `${Math.min(100, t * 100)}%` : "0%" }} />
          </button>
        ))}
      </div>
      <div className="reel-strip">
        {reel.map((x, k) => (
          <button key={x.id} className={`reel-th${k === i ? " on" : ""}`} onClick={() => go(k)} aria-label={`Play clip ${k + 1}`}>
            <img src={media(x.media!).poster} alt="" loading="lazy" />
            <span className="num">{seasonOf(x.ep) ? `S${seasonOf(x.ep)}` : ""}{x.grand ? " · 大決戦" : (x.beat === "showdown" || x.versus) ? " · 決戦" : ""}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
