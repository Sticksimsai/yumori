// Yumori Studios, the house: the homepage hero, the three divisions (studio, series, launchpad)
// and the slate of series in production. The cast shown here is the studio's first slate; every
// new launch adds another series to it.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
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

const seasonOf = (c: Character) => (c.arc ? Math.floor(c.arc.beat / 8) + 1 : 1);

export function StudioHero() {
  const cast = api.characters();
  const onAir = cast.filter((c) => c.mint).length;
  const season = Math.max(1, ...cast.map(seasonOf));
  return (
    <section className="hs-hero" aria-labelledby="hs-title">
      <Loop className="hs-hero-v" src="/studio/reel.mp4" poster="/studio/reel.jpg" />
      <div className="hs-hero-shade" aria-hidden="true" />
      <div className="hs-hero-copy">
        <span className="hs-kicker num"><i />夢森 YUMORI STUDIOS · AI ANIME STUDIO</span>
        <h2 id="hs-title" className="hs-title">An anime studio<br /><em>that never stops airing.</em></h2>
        <p className="hs-sub"><span className="kj" lang="ja">止まらないアニメスタジオ</span>Original series, weekly showdowns, and a studio anyone can direct in. Every new character becomes a new series.</p>
        <div className="hs-ctas">
          <Link to="/studio" className="btn hs-btn"><Icon name="film" size={16} />Open the Studio</Link>
          <Link to="/launch" className="btn ghost hs-ghost"><Icon name="plus" size={16} />Launch a series</Link>
        </div>
      </div>
      <dl className="hs-stats">
        <div><dt>Series in production</dt><dd className="num">{cast.length}</dd></div>
        <div><dt>On-chain</dt><dd className="num">{onAir || "Soon"}</dd></div>
        <div><dt>Now airing</dt><dd className="num">S{season}</dd></div>
        <div><dt>New episodes</dt><dd>Weekly</dd></div>
      </dl>
    </section>
  );
}

const DIVISIONS = [
  { to: "/studio", n: "01", jp: "スタジオ", en: "The Studio", line: "Direct your own scenes: presets, camera, cuts and narration, rendered into one film.", video: "/studio/scenes/showdown.mp4", poster: "/studio/scenes/showdown.jpg", cta: "Open the Studio" },
  { to: "/explore", n: "02", jp: "作品", en: "The Series", line: "Every character gets a running series: manga pages, stills and a weekly showdown.", video: "/studio/scenes/powerup.mp4", poster: "/studio/scenes/powerup.jpg", cta: "Browse the slate" },
  { to: "/launch", n: "03", jp: "発射台", en: "The Launchpad", line: "New characters launch as coins on Pump.fun. Their creator fees fund their episodes.", video: "/studio/scenes/chase.mp4", poster: "/studio/scenes/chase.jpg", cta: "Launch a character" },
];

export function Divisions() {
  return (
    <section className="hs-sec" aria-labelledby="hs-div">
      <header className="hs-h"><span className="kj">部門</span><h3 id="hs-div">Inside the studio</h3></header>
      <div className="hs-divs">
        {DIVISIONS.map((d) => (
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

/** The slate: every series as a poster, with the next open slot at the end. */
export function Slate() {
  const cast = api.characters();
  return (
    <section className="hs-sec" aria-labelledby="hs-slate">
      <header className="hs-h">
        <span className="kj">制作中</span><h3 id="hs-slate">In production</h3>
        <p>The first slate. New series join it with every launch.</p>
        <Link to="/explore" className="hs-all">All series →</Link>
      </header>
      <div className="hs-slate">
        {cast.map((c, i) => (
          <Link key={c.id} to={`/c/${c.id}`} className="hs-poster" style={{ "--t": c.tint, "--i": i } as CSSProperties}>
            <img src={media(c.id).poster} alt="" loading="lazy" />
            <span className="hs-poster-k kj" aria-hidden="true">{c.kanji}</span>
            <span className="hs-poster-tag">{c.mint ? <><i className="live" />${c.ticker}</> : "Original"}</span>
            <span className="hs-poster-b">
              <small className="num">SEASON {seasonOf(c)} · {c.worldJp}</small>
              <b>{c.name}</b>
              <span>{c.world}</span>
            </span>
          </Link>
        ))}
        <Link to="/launch" className="hs-poster hs-next">
          <span className="hs-next-i"><Icon name="plus" size={26} /></span>
          <b>Your series</b>
          <span>Next in production</span>
        </Link>
      </div>
    </section>
  );
}
