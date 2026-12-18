import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, MAIN_TOKEN, media, type Character } from "../lib/data";
import { Avatar, Icon } from "./ui";

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A cut scene: plays muted while on screen (never for reduced motion), with a sound toggle. */
export function Scene({ c, tl, br }: { c: Character; tl?: string; br?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [sound, setSound] = useState(false);
  const [manga, setManga] = useState(false);
  const m = media(c.id);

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
      <button type="button" className="scene-flip" onClick={() => setManga(!manga)} aria-pressed={manga}>
        {manga ? "アニメ Anime" : "原稿 Manga"}
      </button>
      <button type="button" className="scene-sound" onClick={toggle} aria-pressed={sound} aria-label={sound ? `Mute ${c.name}` : `Play ${c.name} with sound`}>
        <Icon name={sound ? "sound" : "muted"} size={14} />
      </button>
    </div>
  );
}

/** A still from a character's art, with the same corner tags as a scene. */
export function Still({ c, tl, br, ratio = "16 / 9", className = "" }: { c: Character; tl?: string; br?: string; ratio?: string; className?: string }) {
  return (
    <div className={`scene ${className}`} style={{ aspectRatio: ratio }}>
      <img src={media(c.id).poster} alt="" loading="lazy" />
      {tl && <span className="tag tl">{tl}</span>}
      {br && <span className="tag br">{br}</span>}
    </div>
  );
}

const steps = [
  { n: "一", t: "Create a character", d: "Name, world, voice and look." },
  { n: "二", t: "The coin launches", d: `On Pump.fun, paired to $${MAIN_TOKEN.ticker}.` },
  { n: "三", t: "The story grows", d: "Milestones unlock scenes and crossovers." },
];
const STEP_MS = 5000;

/** How it works, as a three-scene animation. Pure CSS inside; the keyed scene restarts it per step. */
export function HowItWorks() {
  const [step, setStep] = useState(0);
  const [round, setRound] = useState(0);
  const [paused, setPaused] = useState(false);
  const still = reducedMotion();
  const a = api.character("arashi");
  const b = api.character("kitsune");

  useEffect(() => {
    if (still || paused) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setStep((s) => (s + 1) % steps.length);
      setRound((r) => r + 1);
    }, STEP_MS);
    return () => window.clearInterval(id);
  }, [still, paused, step]);

  if (!a || !b) return null;
  const pick = (i: number) => { setStep(i); setRound((r) => r + 1); };

  return (
    <section className="card hiw" aria-labelledby="hiw-title" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="hiw-copy">
        <span className="eyebrow">How it works · 仕組み</span>
        <p className="big" id="hiw-title">Three steps from an idea to an anime.</p>
        <ol className="hiw-steps">
          {steps.map((s, i) => (
            <li key={s.n}>
              <button type="button" className={i === step ? "on" : ""} aria-current={i === step ? "step" : undefined} onClick={() => pick(i)}>
                <span className="n">{s.n}</span>
                <span className="txt"><span className="t">{s.t}</span><span className="d">{s.d}</span></span>
                {i === step && !still && <span key={round} className={`hiw-bar${paused ? " paused" : ""}`} aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className="hiw-stage" aria-hidden="true">
        <div className="hiw-scene" key={`${round}-${step}`} data-step={step}>
          {step === 0 && (
            <>
              <div className="hiw-form">
                <div><span className="chip">Name</span><span className="type t1">Arashi</span></div>
                <div><span className="chip">Kanji</span><span className="type t2 kj">嵐</span></div>
                <div><span className="chip">World</span><span className="type t3">Cloud Sea 雲海</span></div>
                <div><span className="chip">Look</span><span className="type t4">storm-grey hair, brass goggles</span></div>
              </div>
              <div className="hiw-sheet">
                <img src={media(a.id).poster} alt="" />
                <span className="scan" />
                <span className="stamp">CHARACTER SHEET</span>
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <div className="hiw-pair">
                <span className="coin left"><Avatar c={a} size={22} />${a.ticker}</span>
                <span className="link" />
                <span className="coin right"><span className="kj lime">{MAIN_TOKEN.kanji}</span>${MAIN_TOKEN.ticker}</span>
              </div>
              <svg className="hiw-chart" viewBox="0 0 300 120" preserveAspectRatio="none">
                <path className="area" d="M5 112 C 80 110, 140 92, 180 62 S 260 16, 295 8 L295 120 L5 120 Z" />
                <path className="line" pathLength="1" d="M5 112 C 80 110, 140 92, 180 62 S 260 16, 295 8" />
              </svg>
              <span className="hiw-dot" />
              <span className="stamp live">LIVE ON PUMP.FUN</span>
            </>
          )}
          {step === 2 && (
            <>
              <div className="hiw-mile"><span className="fill" /><i /><i /><i /></div>
              <div className="hiw-eps">
                {[1, 2, 3].map((n) => (
                  <div key={n} className={`ep-tile e${n}`}>
                    <img src={media(a.id).poster} alt="" style={{ objectPosition: `${n * 30}% 40%` }} />
                    <span className="lock">LOCKED</span>
                    <span className="no kj">第{n}話</span>
                  </div>
                ))}
              </div>
              <div className="hiw-cross">
                <span className="who a"><Avatar c={a} size={44} /></span>
                <span className="x kj">×</span>
                <span className="who b"><Avatar c={b} size={44} /></span>
                <span className="flash" />
                <span className="label">CROSSOVER 交差</span>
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
      {api.characters().map((c) => (
        <Link key={c.id} to={`/c/${c.id}`} className="strip-item">
          <span className="strip-ring" style={{ borderColor: c.tint }}><Avatar c={c} size={56} /></span>
          <span className="strip-name">{c.name}</span>
          <span className="num lime" style={{ fontSize: 10 }}>+{c.change}%</span>
        </Link>
      ))}
    </nav>
  );
}
