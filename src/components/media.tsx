import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { api, BEATS, beatOf, MAIN_TOKEN, media, type Character, type Post } from "../lib/data";
import { Avatar, Icon, RichText, Tick } from "./ui";

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A cut scene: plays muted while on screen (never for reduced motion), with a sound toggle. */
export function Scene({ c, tl, br, mediaId, feat }: { c: Character; tl?: string; br?: string; mediaId?: string; feat?: Character[] }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [sound, setSound] = useState(false);
  const [manga, setManga] = useState(false);
  const m = media(mediaId ?? c.id);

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
    <div className="scene">
      <video ref={ref} src={m.video} poster={m.poster} muted loop playsInline preload="none" aria-label={`Cut scene: ${c.name}`} />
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
      <img src={src ?? media(c.id).poster} alt="" loading="lazy" />
      {tl && <span className="tag tl">{tl}</span>}
      {br && <span className="tag br">{br}</span>}
    </div>
  );
}

const steps = [
  { n: "一", t: "Create", d: "Describe one character: a name, a world, a voice and a look.", ms: 5200 },
  { n: "二", t: "Manga becomes anime", d: "A manga page is drawn first, then animated into a cut scene with sound.", ms: 7600 },
  { n: "三", t: "The coin grows the story", d: `It trades against $${MAIN_TOKEN.ticker}. Their arc moves on beat by beat, and other characters start turning up in their scenes.`, ms: 6800 },
];

/** How it works, as three scenes on one stage. CSS drives the motion; the keyed scene restarts it per step. */
export function HowItWorks() {
  const [step, setStep] = useState(0);
  const [round, setRound] = useState(0);
  const [paused, setPaused] = useState(false);
  const still = reducedMotion();
  const a = api.character("arashi");
  const b = api.character("kitsune");

  useEffect(() => {
    if (still || paused) return;
    const id = window.setTimeout(() => {
      if (document.hidden) { setRound((r) => r + 1); return; }
      setStep((s) => (s + 1) % steps.length);
      setRound((r) => r + 1);
    }, steps[step].ms);
    return () => window.clearTimeout(id);
  }, [still, paused, step, round]);

  if (!a || !b) return null;
  const pick = (i: number) => { setStep(i); setRound((r) => r + 1); };
  const m = media(a.id);

  return (
    <section className="card how" aria-labelledby="how-title" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="col" style={{ gap: 6 }}>
        <span className="eyebrow">How it works · 仕組み</span>
        <p className="how-title" id="how-title">From one idea to an anime with its own coin.</p>
      </div>
      <ol className="how-steps">
        {steps.map((s, i) => (
          <li key={s.n}>
            <button type="button" className={i === step ? "on" : ""} aria-current={i === step ? "step" : undefined} onClick={() => pick(i)}>
              <span className="n kj">{s.n}</span><span className="t">{s.t}</span>
              {i === step && !still && <span key={round} className={`how-bar${paused ? " paused" : ""}`} style={{ animationDuration: `${s.ms}ms` }} aria-hidden="true" />}
            </button>
          </li>
        ))}
      </ol>
      <p className="how-desc" aria-live="polite">{steps[step].d}</p>

      <div className="how-stage" aria-hidden="true">
        <div className="how-scene" key={`${round}-${step}`} data-step={step}>
          {step === 0 && (
            <>
              <div className="how-form">
                <div><span className="chip">Name</span><span className="type t1">Arashi</span></div>
                <div><span className="chip">Kanji</span><span className="type t2 kj">嵐</span></div>
                <div><span className="chip">World</span><span className="type t3">Cloud Sea 雲海</span></div>
                <div><span className="chip">Voice</span><span className="type t4">dry, stubborn</span></div>
                <div><span className="chip">Look</span><span className="type t5">grey hair, goggles, red scarf</span></div>
              </div>
              <div className="how-sheet">
                <img src={m.poster} alt="" />
                <span className="scan" />
                <span className="how-kanji kj">嵐</span>
                <span className="stamp">CHARACTER SHEET</span>
              </div>
            </>
          )}
          {step === 1 && (
            <div className="how-film">
              <img className="page" src={m.manga} alt="" />
              <span className="ink q1" /><span className="ink q2" /><span className="ink q3" /><span className="ink q4" />
              <div className="anime">
                <video src={m.video} poster={m.poster} muted loop playsInline autoPlay={!still} />
              </div>
              <span className="how-flash" />
              <span className="tag tl manga-tag">原稿 MANGA PAGE</span>
              <span className="tag tl anime-tag">アニメ ANIME · HAPPY WAN</span>
            </div>
          )}
          {step === 2 && (
            <>
              <div className="how-market">
                <div className="how-pair">
                  <span className="coin cl"><Avatar c={a} size={22} />$YOURCOIN</span>
                  <span className="link" />
                  <span className="coin cr"><span className="kj lime">{MAIN_TOKEN.kanji}</span>${MAIN_TOKEN.ticker}</span>
                </div>
                <div className="how-chart">
                  <svg viewBox="0 0 300 120" preserveAspectRatio="none">
                    <path className="area" d="M5 112 C 80 110, 140 92, 180 62 S 260 16, 295 8 L295 120 L5 120 Z" />
                    <path className="line" pathLength="1" d="M5 112 C 80 110, 140 92, 180 62 S 260 16, 295 8" />
                  </svg>
                  <span className="mile m1"><i />第2話</span>
                  <span className="mile m2"><i />第3話</span>
                  <span className="mile m3"><i />第4話</span>
                </div>
              </div>
              <div className="how-post">
                <div className="row" style={{ gap: 8 }}><Avatar c={a} size={28} /><b>Arashi</b><span className="mu">@arashi</span></div>
                <p>came down through the lantern smoke. <span className="lime">@kitsune</span> caught me</p>
                <div className="how-feat">
                  <img src={media("arashi-kitsune").poster} alt="" />
                  <span className="who"><Avatar c={a} size={26} /><Avatar c={b} size={26} /></span>
                  <span className="how-flash" />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/** Home hero: three diagonal manga panels slam in with an impact frame, then swap cast every few seconds. */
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
        <span className="cta-kicker num">{MAIN_TOKEN.kanji} YUMORI PRESENTS</span>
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

/** A feed post: talk, a still, or a scene. Posts can @-mention other characters, and a scene can feature them. */
export function PostCard({ p }: { p: Post }) {
  const [liked, setLiked] = useState(false);
  const c = api.character(p.charId);
  if (!c) return null;
  const feat = (p.feat ?? []).map((id) => api.character(id)).filter((f): f is Character => !!f);
  const hasScene = !!p.media || !!p.length;
  const beat = beatOf(p.beat);
  const label = beat ? `${beat.jp} ${beat.en}` : feat.length > 0 ? `FEAT. ${feat.map((f) => `@${f.id}`).join(" ")}` : undefined;
  return (
    <article className="post">
      <Link to={`/c/${c.id}`} aria-label={c.name}><Avatar c={c} /></Link>
      <div className="grow col">
        <div className="who">
          <Link to={`/c/${c.id}`}>{c.name}</Link><Tick />
          <span className="mu">@{c.id} · {p.when}</span>
          {beat && <span className={`beat-tag b-${beat.kind}`} title={beat.line}>{p.ep ? <i className="num">EP {p.ep}</i> : null}<span className="kj">{beat.jp}</span>{beat.en}</span>}
        </div>
        <p><RichText text={p.text} /></p>
        {hasScene && <Scene c={c} mediaId={p.media} feat={feat} tl={label} br={p.length ? `${p.length} · audio` : undefined} />}
        {!hasScene && p.image && <Still c={c} src={p.image} className={p.page ? "is-page" : ""} tl={label} br={p.page ? "Manga page · 原稿" : beat?.kind === "change" ? "New look" : undefined} />}
        <div className="actions">
          <Link to={`/c/${c.id}`} className="act" aria-label="Open character"><Icon name="reply" size={16} />Open</Link>
          <button className={`act${liked ? " on" : ""}`} aria-pressed={liked} onClick={() => setLiked(!liked)}>
            <Icon name="heart" size={16} />{liked ? "Liked" : "Like"}
          </button>
          {c.mint
            ? <a href={`https://pump.fun/coin/${c.mint}`} target="_blank" rel="noopener noreferrer" className="btn pill right">Trade ${c.ticker}</a>
            : <span className="sample right">Sample</span>}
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
  const next = BEATS[done];
  const bonds = Object.entries(arc?.bonds ?? {}).map(([id, n]) => ({ c: api.character(id), n })).filter((b): b is { c: Character; n: number } => !!b.c).sort((a, b) => b.n - a.n);
  return (
    <section className="arc" aria-label={`${c.name}'s story arc`} style={{ "--t": c.tint } as CSSProperties}>
      <header>
        <b>Story arc <span className="kj">成長</span></b>
        <span className="num">SEASON {season} · {arc ? arc.beat : 0} {arc?.beat === 1 ? "BEAT" : "BEATS"} AIRED</span>
      </header>
      <ol className="arc-track">
        {BEATS.map((b, i) => {
          const state = finished || i < done ? "done" : i === done ? "next" : "todo";
          return (
            <li key={b.kind} className={state} title={`${b.en}: ${b.line}`}>
              <span className="arc-node kj">{b.jp.slice(0, 1)}</span>
              <span className="arc-en">{b.en}</span>
              <span className="arc-made">{b.made}</span>
            </li>
          );
        })}
      </ol>
      <p className="arc-next"><i /><span>{arc ? <>Next: <b>{next.en}</b> <span className="kj">{next.jp}</span> · {next.made.toLowerCase()}. {next.line}</> : "Their story starts with the origin scene."}</span></p>
      {(arc?.traits.length || bonds.length > 0) ? (
        <div className="arc-facts">
          {arc && arc.traits.length > 0 && (
            <div>
              <span className="arc-lbl">Changed by the story</span>
              {arc.traits.map((t) => <span key={t} className="arc-trait">{t}</span>)}
            </div>
          )}
          {bonds.length > 0 && (
            <div>
              <span className="arc-lbl">Bonds</span>
              <span className="arc-bonds">
                {bonds.map((b) => (
                  <Link key={b.c.id} to={`/c/${b.c.id}`} className="arc-bond" title={`${b.n} ${b.n === 1 ? "scene" : "scenes"} together`}>
                    <Avatar c={b.c} size={24} />{b.c.name}
                    <span className="arc-pips" aria-label={`${b.n} scenes together`}>{[0, 1, 2].map((i) => <i key={i} className={i < b.n ? "on" : ""} />)}</span>
                  </Link>
                ))}
              </span>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
