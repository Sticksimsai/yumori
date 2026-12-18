import { useEffect, useState, type CSSProperties } from "react";
import { api, BEATS, MAIN_TOKEN, media, type BeatKind } from "../lib/data";
import { Avatar } from "./ui";

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const ACTS = [
  { n: "一", t: "Describe", d: "Type one description: a face, an outfit, a colour, one thing they always carry.", ms: 5600 },
  { n: "二", t: "Pick a look", d: "The same character is drawn in three art directions. Pick one, or draw three more.", ms: 5600 },
  { n: "三", t: "Launch", d: `Two approvals in your wallet: the coin is created against $${MAIN_TOKEN.ticker}, and its 1% fee is locked to the treasury that pays for the art.`, ms: 6400 },
  { n: "四", t: "Manga to anime", d: "A black and white page is drawn first. Happy Wan adapts it into a scene with sound, keeping the character on model.", ms: 6800 },
  { n: "五", t: "The story grows", d: "Beat by beat the character develops, and every beat is a different kind of piece. Other characters walk into it.", ms: 14400 },
];

const PROMPT = "A sky-pirate captain with short storm-grey hair, brass goggles, a patched flight jacket and a long red scarf.";

/** The reel in act five: real pieces from the example cast, one per beat, hard-cut together. */
const REEL: { beat: BeatKind; who: string; video?: string; img: string; page?: boolean }[] = [
  { beat: "origin", who: "arashi", video: "/cast/arashi.mp4#t=1.5", img: "/cast/arashi.jpg" },
  { beat: "quiet", who: "oni", img: "/cast/posts/oni-ramen.jpg" },
  { beat: "encounter", who: "arashi", video: "/cast/arashi-kitsune.mp4#t=4", img: "/cast/arashi-kitsune.jpg" },
  { beat: "flashback", who: "arashi", video: "/cast/arashi-flashback.mp4#t=3", img: "/cast/arashi-flashback.jpg" },
  { beat: "setback", who: "kitsune", img: "/cast/posts/kitsune-setback.jpg", page: true },
  { beat: "training", who: "tsuki", video: "/cast/tsuki-training.mp4#t=4.4", img: "/cast/tsuki-training.jpg" },
  { beat: "change", who: "kitsune", img: "/cast/posts/kitsune-form2.jpg" },
];
const CUT_MS = 1700;

function Describe({ still }: { still: boolean }) {
  const [n, setN] = useState(still ? PROMPT.length : 0);
  useEffect(() => {
    if (still) return;
    const start = window.setTimeout(() => {
      const id = window.setInterval(() => setN((v) => (v >= PROMPT.length ? (window.clearInterval(id), v) : v + 2)), 34);
      stop = () => window.clearInterval(id);
    }, 450);
    let stop = () => {};
    return () => { window.clearTimeout(start); stop(); };
  }, [still]);
  const done = n >= PROMPT.length;
  return (
    <div className="hw-act hw-a1">
      <span className="hw-ghost kj" aria-hidden="true">嵐</span>
      <div className="hw-prompt">
        <span className="hw-lbl"><i>1</i>Describe your character</span>
        <p>{PROMPT.slice(0, n)}{!done && <span className="hw-caret" />}</p>
        <span className="hw-count num">{Math.min(n, PROMPT.length)}/400</span>
      </div>
      <div className={`hw-gen${done ? " go" : ""}`}><span className="hw-spark" aria-hidden="true">✦</span>Generate 3 styles</div>
    </div>
  );
}

function PickLook() {
  const looks = [["Painted", "手描き", "painted"], ["Adventure", "冒険", "adventure"], ["Night", "夜", "night"]] as const;
  return (
    <div className="hw-act hw-a2">
      {looks.map(([en, jp, k], i) => (
        <div key={k} className={`hw-look ${k}${i === 1 ? " pick" : ""}`} style={{ "--i": i } as CSSProperties}>
          <span className="hw-look-art"><img src="/cast/arashi.jpg" alt="" /><i className="hw-shim" /><b className="hw-check" aria-hidden="true">✓</b></span>
          <span className="hw-look-name">{en} <span className="kj">{jp}</span></span>
        </div>
      ))}
      <svg className="hw-cursor" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 8-6 1.6L10.5 19z" fill="#efeeea" stroke="#090a0c" strokeWidth="1.5" strokeLinejoin="round" /></svg>
    </div>
  );
}

function Launch() {
  const a = api.character("arashi");
  return (
    <div className="hw-act hw-a3">
      <div className="hw-pair">
        <span className="hw-coin c1">{a && <Avatar c={a} size={64} />}</span>
        <span className="hw-link"><i /></span>
        <span className="hw-coin c2 kj">{MAIN_TOKEN.kanji}</span>
      </div>
      <div className="hw-tickers num"><span>$ARASHI</span><span className="mu">paired with</span><span className="lime">${MAIN_TOKEN.ticker}</span></div>
      <div className="hw-flow">
        <span className="hw-node">Every trade</span>
        <span className="hw-pipe"><i /><i /><i /><b className="num">1%</b></span>
        <span className="hw-node vault"><span className="kj">金庫</span>Treasury</span>
        <span className="hw-pipe short"><i /><i /></span>
        <span className="hw-node hf"><img src="/brand/higgsfield-mark.png" alt="" />Scenes</span>
      </div>
      <div className="hw-signs">
        <span className="s1"><b>✓</b>Create the coin</span>
        <span className="s2"><b>✓</b>Lock the fee route</span>
      </div>
      <span className="hw-locked">LOCKED<span className="kj">固定</span></span>
    </div>
  );
}

function MangaToAnime({ still }: { still: boolean }) {
  const m = media("arashi");
  return (
    <div className="hw-act hw-a4">
      <img className="hw-page" src={m.manga} alt="" />
      {[1, 2, 3, 4].map((q) => <span key={q} className={`hw-ink q${q}`}><i className="num">{q}</i></span>)}
      <span className="hw-tag manga">原稿 MANGA PAGE</span>
      <div className="hw-anime">
        <video src={`${m.video}#t=0.2`} poster={m.poster} autoPlay={!still} muted loop playsInline preload="metadata" />
        <span className="hw-tag anime">アニメ HAPPY WAN · WITH SOUND</span>
      </div>
      <span className="hw-burst" aria-hidden="true" />
      <span className="hw-white" aria-hidden="true" />
    </div>
  );
}

function StoryReel({ still }: { still: boolean }) {
  const [cut, setCut] = useState(0);
  useEffect(() => {
    if (still) return;
    const id = window.setInterval(() => setCut((c) => Math.min(c + 1, REEL.length)), CUT_MS);
    return () => window.clearInterval(id);
  }, [still]);
  const end = cut >= REEL.length;
  const r = REEL[Math.min(cut, REEL.length - 1)];
  const b = BEATS.find((x) => x.kind === r.beat)!;
  const who = api.character(r.who);
  return (
    <div className="hw-act hw-a5">
      <div key={cut} className={`hw-cut b-${r.beat}${r.page ? " page" : ""}${end ? " end" : ""}`}>
        {r.video && !end && !still
          ? <video src={r.video} poster={r.img} autoPlay muted playsInline preload="auto" />
          : <img src={r.img} alt="" />}
        {!end && (
          <>
            <span className="hw-slate"><span className="kj">{b.jp}</span><b>{b.en}</b><i className="num">EP {cut + 1}</i></span>
            <span className="hw-made num">{b.made}</span>
            {who && <span className="hw-who"><Avatar c={who} size={22} />@{who.id}</span>}
          </>
        )}
        {end && (
          <span className="hw-next"><i className="kj">次回</i><b>Next: Showdown</b><span>One long take, beside their closest ally.</span></span>
        )}
        <span className="hw-white" aria-hidden="true" />
      </div>
      <span className="hw-bars" aria-hidden="true" />
      <ol className="hw-arc" aria-hidden="true">
        {BEATS.map((x, i) => (
          <li key={x.kind} className={i < cut || (end && i < REEL.length) ? "done" : i === cut ? "on" : ""}><span className="kj">{x.jp.slice(0, 1)}</span></li>
        ))}
      </ol>
    </div>
  );
}

export function HowItWorks() {
  const [step, setStep] = useState(0);
  const [round, setRound] = useState(0);
  const [paused, setPaused] = useState(false);
  const still = reducedMotion();

  useEffect(() => {
    if (still || paused) return;
    const id = window.setTimeout(() => {
      if (!document.hidden) setStep((s) => (s + 1) % ACTS.length);
      setRound((r) => r + 1);
    }, ACTS[step].ms);
    return () => window.clearTimeout(id);
  }, [still, paused, step, round]);

  const go = (i: number) => { setStep((i + ACTS.length) % ACTS.length); setRound((r) => r + 1); };
  const act = ACTS[step];

  return (
    <section className="card hw" aria-labelledby="hw-title">
      <div className="hw-head">
        <div className="col" style={{ gap: 6 }}>
          <span className="eyebrow">How it works · 仕組み</span>
          <p className="hw-title" id="hw-title">From one line of text to an anime with its own coin.</p>
        </div>
        <div className="hw-ctl">
          <button type="button" onClick={() => go(step - 1)} aria-label="Previous step">‹</button>
          <button type="button" onClick={() => setPaused(!paused)} aria-pressed={paused} aria-label={paused ? "Play" : "Pause"}>{paused ? "▶" : "❙❙"}</button>
          <button type="button" onClick={() => go(step + 1)} aria-label="Next step">›</button>
        </div>
      </div>
      <ol className="hw-steps">
        {ACTS.map((s, i) => (
          <li key={s.n}>
            <button type="button" className={i === step ? "on" : i < step ? "seen" : ""} aria-current={i === step ? "step" : undefined} onClick={() => go(i)}>
              <span className="n kj">{s.n}</span><span className="t">{s.t}</span>
              {i === step && !still && <span key={round} className={`hw-bar${paused ? " paused" : ""}`} style={{ animationDuration: `${s.ms}ms` }} aria-hidden="true" />}
            </button>
          </li>
        ))}
      </ol>
      <div className={`hw-stage${paused ? " paused" : ""}`}>
        <span className="hw-scene num" aria-hidden="true">SCENE {String(step + 1).padStart(2, "0")} / 05</span>
        <div key={`${step}-${round}`} className="hw-frame">
          {step === 0 && <Describe still={still} />}
          {step === 1 && <PickLook />}
          {step === 2 && <Launch />}
          {step === 3 && <MangaToAnime still={still} />}
          {step === 4 && <StoryReel still={still || paused} />}
        </div>
      </div>
      <p className="hw-desc" aria-live="polite"><b>{act.t}.</b> {act.d}</p>
    </section>
  );
}
