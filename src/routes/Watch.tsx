import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api, beatOf, epNo, media } from "../lib/data";
import { clipOf, seasonsOf } from "../lib/seasons";
import { toggle, useMine } from "../lib/follow";
import { useRemote } from "../lib/remote";
import { cueTimes } from "../components/media";
import { Avatar, Head, Icon, Shell } from "../components/ui";

const PAGE_SECONDS = 7, NEXT_SECONDS = 6;

/** A character's story played back to back: videos run, pages and stills hold for a few seconds, and one season leads into the next. */
export default function Watch() {
  const { id = "" } = useParams(), [q, setQ] = useSearchParams(), { fresh, version } = useRemote();
  const c = api.character(id), following = useMine("follows").includes(id);
  const seasons = useMemo(() => seasonsOf(id), [id, version]);
  const want = Number(q.get("s")), si = Math.max(0, seasons.findIndex((s) => s.no === want) >= 0 ? seasons.findIndex((s) => s.no === want) : seasons.length - 1);
  const season = seasons[si], next = seasons[si + 1];
  const [cur, setCur] = useState<string | null>(q.get("p"));
  const [play, setPlay] = useState(true), [sound, setSound] = useState(true), [f, setF] = useState(0), [ended, setEnded] = useState(false), [wait, setWait] = useState(NEXT_SECONDS);
  const video = useRef<HTMLVideoElement>(null), stage = useRef<HTMLDivElement>(null), list = useRef<HTMLOListElement>(null);
  const items = season?.items ?? [], i = Math.max(0, items.findIndex((p) => p.id === cur)), p = items[i], clip = p && clipOf(p);

  const go = useCallback((k: number) => { setF(0); if (k >= items.length) { setEnded(true); setWait(NEXT_SECONDS); return; } setEnded(false); setCur(items[Math.max(0, k)]?.id ?? null); setPlay(true); }, [items]);
  const openSeason = (no: number) => { setCur(null); setF(0); setEnded(false); setPlay(true); setQ({ s: String(no) }, { replace: true }); };

  // Videos: with sound if the browser allows it, muted if it doesn't.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.muted = !sound;
    if (!play || ended) return v.pause();
    v.play().catch(() => { if (v.muted) return setPlay(false); v.muted = true; setSound(false); v.play().catch(() => setPlay(false)); });
  }, [p?.id, play, sound, ended]);

  // Pages and stills: a timer stands in for the video.
  useEffect(() => {
    if (!p || clip || !play || ended) return;
    const t = window.setInterval(() => setF((x) => Math.min(1, x + 0.1 / PAGE_SECONDS)), 100);
    return () => window.clearInterval(t);
  }, [p?.id, !!clip, play, ended]);
  useEffect(() => { if (p && !clip && f >= 1) go(i + 1); }, [f]);

  // The next season starts by itself after a moment.
  useEffect(() => {
    if (!ended || !next) return;
    if (wait <= 0) return openSeason(next.no);
    const t = window.setTimeout(() => setWait((x) => x - 1), 1000);
    return () => window.clearTimeout(t);
  }, [ended, wait, next?.no]);

  // Keep the playing episode in view inside its own list, without moving the page.
  useEffect(() => {
    const ol = list.current, li = ol?.children[i] as HTMLElement | undefined;
    if (ol && li) ol.scrollTo({ top: li.offsetTop - ol.clientHeight / 2 + li.clientHeight / 2, left: li.offsetLeft - ol.clientWidth / 2 + li.clientWidth / 2, behavior: "smooth" });
  }, [p?.id]);

  const full = () => { const el = stage.current, v = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null; if (document.fullscreenElement) document.exitFullscreen(); else if (el?.requestFullscreen) el.requestFullscreen().catch(() => {}); else v?.webkitEnterFullscreen?.(); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest("input,textarea,a,button,[role=dialog]")) return;
      if (e.key === " " || e.key === "k") { e.preventDefault(); setPlay((x) => !x); }
      else if (e.key === "ArrowRight") go(i + 1); else if (e.key === "ArrowLeft") go(i - 1);
      else if (e.key === "m") setSound((x) => !x); else if (e.key === "f") full();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, i]);

  if (!c || !p) return (
    <Shell><Head title={fresh ? "Nothing to watch yet" : "Opening the season…"} back />
      <p className="mu" style={{ padding: 32, textAlign: "center" }}>{fresh ? <>{c ? `${c.name}'s first episode is still being made.` : "No character with that name."} <Link className="tl" to={c ? `/c/${c.id}` : "/explore"}>{c ? `Back to ${c.name}` : "Browse the cast"}</Link></> : "One moment…"}</p>
    </Shell>
  );

  const beat = beatOf(p.beat), said = clip && !p.subs ? p.lines?.[cueTimes(p.lines, p.shots).findIndex(([a, z]) => f >= a && f < z)] : undefined;
  const label = p.grand ? "Grand showdown" : beat?.en ?? "Episode", name = p.title?.en ?? label;
  const after = clip && items[i + 1] ? clipOf(items[i + 1]) : null;
  return (
    <Shell wide>
      <Head title={`${c.name}, season ${season.no}`} back><Link className="tl" to={`/c/${c.id}`} style={{ fontSize: 13 }}>{c.name}'s page</Link></Head>
      <div className="wt">
        <div className="wt-main">
          <div className={`wt-stage${play && !ended ? "" : " still"}`} ref={stage}>
            {clip
              ? <video key={p.id} ref={video} src={clip.video} poster={clip.poster} playsInline preload="auto" onClick={() => setPlay(!play)}
                  // The logo opens the season once; after that every episode starts on its own title.
                  onLoadedMetadata={(e) => { const v = e.currentTarget; if (i > 0 && p.intro && v.duration > p.intro + 5) v.currentTime = p.intro; }}
                  onTimeUpdate={(e) => { const v = e.currentTarget; if (v.duration) setF(v.currentTime / v.duration); }}
                  onError={() => setTimeout(() => go(i + 1), 1500)} onEnded={() => go(i + 1)} />
              : <button className="wt-page" onClick={() => setPlay(!play)} aria-label={play ? "Pause" : "Play"}>
                  <img className="wt-blur" src={p.image} alt="" aria-hidden="true" />
                  <img key={p.id} className={p.page ? "" : "drift"} src={p.image} alt={`${c.name}: ${name}`} />
                </button>}
            {after && f > 0.5 && <video className="wt-warm" src={after.video} preload="auto" muted aria-hidden="true" />}
            {said && !ended && <p className="wt-subs" lang="en">{said.en}</p>}
            {!clip && !ended && <p className="wt-cap">{p.text}</p>}
            {ended && (
              <div className="wt-end">
                <span className="num">{next ? "Up next" : "You're up to date"}</span>
                <b>{next ? `Season ${next.no}${next.title?.en ? `: ${next.title.en}` : ""}` : `That's every episode of ${c.name} so far`}</b>
                <div className="row wrap" style={{ justifyContent: "center" }}>
                  {next ? <button className="btn" onClick={() => openSeason(next.no)}>Play now ({wait})</button> : following ? <Link className="btn" to={`/c/${c.id}`}>Back to {c.name}</Link> : <button className="btn" onClick={() => toggle("follows", c.id)}>Follow for the next one</button>}
                  <button className="btn ghost" onClick={() => go(0)}>Watch again</button>
                </div>
              </div>
            )}
            <div className="wt-ctl">
              <div className="wt-bars" role="group" aria-label="Episodes in this season">{items.map((x, k) => <button key={x.id} onClick={() => go(k)} aria-label={`Go to episode ${k + 1}`}><i style={{ width: `${k < i || ended ? 100 : k === i ? f * 100 : 0}%` }} /></button>)}</div>
              <div className="wt-row">
                <button onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous episode"><Icon name="back" size={18} /></button>
                <button className="big" onClick={() => (ended ? go(0) : setPlay(!play))} aria-label={play ? "Pause" : "Play"}><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d={play && !ended ? "M7 5h4v14H7zM14 5h4v14h-4z" : "M8 5v14l11-7z"} fill="currentColor" /></svg></button>
                <button onClick={() => go(i + 1)} aria-label="Next episode"><Icon name="next" size={18} /></button>
                <span className="num wt-n">{i + 1} / {items.length}</span>
                <button className="right" onClick={() => setSound(!sound)} aria-label={sound ? "Mute" : "Sound on"}><Icon name={sound ? "sound" : "muted"} size={18} /></button>
                <button onClick={full} aria-label="Full screen"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg></button>
              </div>
            </div>
          </div>
          <div className="wt-now">
            <Avatar c={c} size={44} />
            <div className="grow"><span className="num lime">{p.ep ? `Episode ${epNo(p.ep)} · ` : ""}{label}</span><h2>{name}</h2><p className="mu">{p.text}</p></div>
            <Link className="btn ghost" to={`/p/${p.id}`}>Open post</Link>
          </div>
        </div>
        <aside className="wt-side">
          <div className="wt-seasons" role="tablist" aria-label="Seasons">{[...seasons].reverse().map((s) => <button key={s.no} role="tab" aria-selected={s === season} className={`pill${s === season ? " on" : ""}`} onClick={() => openSeason(s.no)}>Season {s.no}{s.style && <small> {s.style.name}</small>}</button>)}</div>
          <h3>{season.title?.jp && <span className="kj">{season.title.jp}</span>}{season.title?.en ?? `Season ${season.no}`}</h3>
          {season.style && <p className="mu wt-style">{season.style.genre}, drawn in {season.style.name}</p>}
          <ol className="wt-list" ref={list}>
            {items.map((x, k) => { const m = clipOf(x), b = beatOf(x.beat); return (
              <li key={x.id}><button className={x.id === p.id ? "on" : ""} aria-current={x.id === p.id} onClick={() => go(k)}>
                <span className="wt-th"><img src={m?.poster || x.image || media(c.id).poster} alt="" loading="lazy" /><i className="num">{m ? x.length ?? "0:10" : x.page ? "Page" : "Art"}</i></span>
                <span className="col" style={{ gap: 2, minWidth: 0 }}><b>{x.title?.en ?? (x.grand ? "Grand showdown" : b?.en ?? "Episode")}</b><span className="mu">{x.ep ? `Episode ${epNo(x.ep)}` : b?.jp}</span></span>
              </button></li>); })}
          </ol>
        </aside>
      </div>
    </Shell>
  );
}
