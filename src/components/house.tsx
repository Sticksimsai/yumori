// Yumori Studios, the house: the homepage hero, the three divisions (studio, series, launchpad)
// and the slate of series in production. The cast shown here is the studio's first slate; every
// new launch adds another series to it.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useRemote } from "../lib/remote";
import "../house.css";
import { api, media, type Character } from "../lib/data";
import { Icon } from "./ui";

const still = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** A muted looping clip that only plays while on screen; a still for reduced motion or if it fails. */
function Loop({ src, poster, className }: { src: string; poster: string; className?: string }) {
  const v = useRef<HTMLVideoElement>(null);
  const [off, setOff] = useState(still());
  useEffect(() => {
    const el = v.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) el.play().catch(() => {}); else el.pause(); }, { threshold: 0.15 });
    io.observe(el); return () => io.disconnect();
  }, [off]);
  return off
    ? <img className={className} src={poster} alt="" />
    : <video ref={v} className={className} src={src} poster={poster} muted loop playsInline preload="metadata" onError={() => setOff(true)} />;
}

const LINES = ["vision.", "story.", "hero.", "rivals.", "world.", "showdown.", "anime."];

/** The hero's second line types itself out, holds, deletes and moves to the next line, on a loop. */
function Typer() {
  const [i, setI] = useState(0);
  const [n, setN] = useState(still() ? LINES[0].length : 0);
  const [del, setDel] = useState(false);
  useEffect(() => {
    if (still()) return;
    const full = LINES[i];
    const id = window.setTimeout(() => {
      if (!del && n < full.length) setN(n + 1);
      else if (!del) setDel(true);
      else if (n > 0) setN(n - 1);
      else { setDel(false); setI((i + 1) % LINES.length); }
    }, !del && n === full.length ? 1500 : del ? 35 : 80);
    return () => window.clearTimeout(id);
  }, [i, n, del]);
  return <em className="hs-type" aria-hidden="true">{LINES[i].slice(0, n)}<span className="hs-caret" /></em>;
}

const seasonOf = (c: Character) => (c.arc ? Math.floor(c.arc.beat / 8) + 1 : 1);

export function StudioHero() {
  const studio = useRemote().config?.studio;
  return (
    <section className="hs-hero" aria-labelledby="hs-title">
      <Loop className="hs-hero-v" src="/studio/reel.mp4" poster="/studio/reel.jpg" />
      <div className="hs-hero-shade" aria-hidden="true" />
      <div className="hs-hero-copy">
        <h2 id="hs-title" className="hs-title" aria-label="Your vision. Your story. Your anime.">Your <Typer /></h2>
        <p className="hs-sub">Stop prompting. Start directing. Yumori turns one line into a fully directed anime scene, with camera, cuts and voice set shot by shot.</p>
        <div className="hs-ctas">
          <Link to="/launch" className="btn hs-btn"><Icon name="plus" size={16} />Launch a series</Link>
          {studio ? <Link to="/studio" className="btn ghost hs-btn"><Icon name="film" size={16} />Open the studio</Link> : <span className="hs-soon" aria-disabled="true">YUME 1.0 · coming soon</span>}
        </div>
      </div>
    </section>
  );
}

const DIVISIONS: { to: string; n: string; jp: string; en: string; line: string; video: string; poster: string; cta: string; soon?: boolean }[] = [
  { to: "/studio", n: "01", jp: "夢", en: "YUME 1.0", line: "Our anime studio: direct your own scenes with presets, camera, cuts and narration, rendered into one film.", video: "/studio/scenes/showdown.mp4", poster: "/studio/scenes/showdown.jpg", cta: "Open YUME 1.0", soon: true },
  { to: "/explore", n: "02", jp: "作品", en: "The Series", line: "Every character gets a running series: manga pages, stills and a weekly showdown.", video: "/studio/scenes/powerup.mp4", poster: "/studio/scenes/powerup.jpg", cta: "Browse the slate" },
  { to: "/launch", n: "03", jp: "デビュー", en: "Debuts", line: "Create a character and debut it as its own coin on Pump.fun. Its creator fees pay for every new episode.", video: "/studio/scenes/reveal.mp4", poster: "/studio/scenes/reveal.jpg", cta: "Debut a character" },
];

export function Divisions() {
  const studio = useRemote().config?.studio;
  return (
    <section className="hs-sec" aria-labelledby="hs-div">
      <header className="hs-h"><span className="kj">部門</span><h3 id="hs-div">Inside the studio</h3></header>
      <div className="hs-divs">
        {DIVISIONS.map((d) => d.soon && !studio ? (
          <div key={d.n} className="hs-div hs-div-soon" aria-label={`${d.en}, coming soon`}>
            <Loop className="hs-div-m" src={d.video} poster={d.poster} />
            <span className="hs-div-n num">{d.n}</span><span className="hs-soon-chip">COMING SOON · 近日公開</span>
            <span className="hs-div-t"><span className="kj">{d.jp}</span><b>{d.en}</b><small>{d.line}</small></span>
          </div>
        ) : (
          <Link key={d.n} to={d.to} className="hs-div">
            <Loop className="hs-div-m" src={d.video} poster={d.poster} />
            <span className="hs-div-n num">{d.n}</span>
            <span className="hs-div-t"><span className="kj">{d.jp}</span><b>{d.en}</b><small>{d.line}</small><em>{d.cta} →</em></span>
          </Link>
        ))}
      </div>
    </section>
  );
}

type Tile = { src: string; who: string; tag: string; tint: string; to: string };

/** Everything the series have aired: finales, scenes, stills and manga pages, newest first. */
function tiles(): Tile[] {
  const out: Tile[] = [];
  const seen = new Set<string>();
  const add = (t: Tile) => { if (t.src && !seen.has(t.src)) { seen.add(t.src); out.push(t); } };
  for (const p of api.posts()) {
    const c = api.character(p.charId); if (!c) continue;
    const src = p.media ? media(p.media).poster : p.image ?? "";
    const tag = p.highlight ? (p.kicker ?? "Finale") : p.page ? "Manga · 原稿" : p.media ? "Scene · 映像" : "Still · 一枚";
    add({ src, who: c.name, tag, tint: c.tint, to: `/c/${c.id}` });
  }
  add({ src: "/episodes/baek-s4-finale.jpg", who: "Baek Ryu", tag: "Season 4 · Finale", tint: "#6fb6e6", to: "/" });
  add({ src: "/episodes/kurayami-s4-finale.jpg", who: "Kurayami", tag: "Season 4 · Finale", tint: "#e24b4b", to: "/" });
  for (const c of api.characters()) {
    add({ src: media(c.id).manga, who: c.name, tag: "Manga · 原稿", tint: c.tint, to: `/c/${c.id}` });
    add({ src: media(c.id).poster, who: c.name, tag: `Season ${seasonOf(c)} · Key art`, tint: c.tint, to: `/c/${c.id}` });
  }
  return out.slice(0, 28);
}

/** Season highlights: two rows that scroll constantly in opposite directions, pausing under the pointer. */
export function Highlights() {
  const all = tiles();
  const rows = [all.filter((_, i) => i % 2 === 0), all.filter((_, i) => i % 2 === 1)];
  return (
    <section className="hs-sec hs-hl" aria-labelledby="hs-hl">
      <header className="hs-h"><span className="kj">名場面</span><h3 id="hs-hl">Season highlights</h3><Link to="/explore" className="hs-all">All series →</Link></header>
      <div className="hs-marquee" aria-label="Season highlights">
        {rows.map((r, ri) => (
          <div key={ri} className={`hs-track${ri ? " rev" : ""}`} style={{ "--n": r.length } as CSSProperties}>
            {[...r, ...r].map((t, i) => (
              <Link key={i} to={t.to} className="hs-tile" style={{ "--t": t.tint } as CSSProperties} aria-hidden={i >= r.length || undefined} tabIndex={i >= r.length ? -1 : undefined}>
                <img src={t.src} alt="" loading="lazy" />
                <span className="hs-tile-b"><small>{t.tag}</small><b>{t.who}</b></span>
              </Link>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
