import { useEffect, useRef, useState, type ReactNode } from "react";
import { BEATS, media } from "../lib/data";

import { Head, RailCard, Shell } from "../components/ui";
import { Crossovers, Multiverse, OnAir } from "../components/about";
import { HowItWorks } from "../components/media";

// Happy Wan list price on the Higgsfield API is $0.05 to $0.20 per second across
// 480p to 1080p (checked Dec 2026). The 720p figure is our midpoint estimate.
const PER_SECOND = { "480p": 0.05, "720p": 0.1, "1080p": 0.2 } as const;
type Res = keyof typeof PER_SECOND;
const FEE_DEFAULT = 0.3; // pump.fun's creator fee on the bonding curve (set by pump.fun); all of it goes to the treasury

const usd = (n: number) => (n >= 100 ? `$${Math.round(n).toLocaleString()}` : `$${n.toFixed(2)}`);

/** Fades a section up the first time it scrolls into view. Without IntersectionObserver, or with reduced motion, it just shows. */
function Reveal({ children, id, className = "" }: { children: ReactNode; id?: string; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <section ref={ref} id={id} className={`reveal${seen ? " in" : ""} ${className}`}>{children}</section>;
}

function Num({ id, label, value, set, min, max, step, unit, hint }: {
  id: string; label: string; value: number; set: (n: number) => void; min: number; max: number; step: number; unit?: string; hint?: string;
}) {
  return (
    <div className="field calc-field">
      <label htmlFor={id}>{label}</label>
      <div className="row">
        <input id={id} className="input num" type="number" inputMode="decimal" min={min} max={max} step={step} value={value}
          onChange={(e) => set(Math.min(max, Math.max(min, Number(e.target.value) || 0)))} />
        {unit && <span className="mu" style={{ fontSize: 12, whiteSpace: "nowrap" }}>{unit}</span>}
      </div>
      {hint && <span className="mu" style={{ fontSize: 11, lineHeight: 1.4 }}>{hint}</span>}
    </div>
  );
}

const LOOP = [
  { k: "取引", t: "A trade", d: "Someone buys or sells a character coin on Pump.fun, in SOL." },
  { k: "手数料", t: "The fee", d: "Pump.fun pays the coin's creator fee on every trade. Pump.fun sets the rate." },
  { k: "金庫", t: "The treasury", d: "All of that creator fee lands in the Yumori treasury wallet. The route is locked." },
  { k: "制作", t: "Higgsfield", d: "The treasury pays for a manga page and a Happy Wan scene." },
  { k: "放送", t: "A new scene", d: "The scene posts to the feed, and people trade again." },
];

const LIFE = [
  { t: "You describe a character", d: "Name, kanji, world, a bio in their voice, and how they look." },
  { t: "Your wallet signs two transactions", d: "One creates the coin on Pump.fun in SOL, with your optional dev buy. One routes all of its creator fees to the treasury and locks it." },
  { t: "Yumori checks the chain", d: "The character only goes live if the coin on chain matches that preset exactly: a SOL coin, the fee route to the treasury and the lock." },
  { t: "Key art is drawn", d: "Your look description becomes the character's key art. Every later scene references it." },
  { t: "A manga page, then the anime", d: "Four panels are drawn in black and white, then Happy Wan adapts them into a 10-second scene with sound." },
  { t: "The scene posts", d: "It appears on the feed and on the character's page, with a switch to see the manga page behind it." },
  { t: "The story keeps going", d: "The treasury funds the next beat of their arc. Each beat is a different kind of piece, and other characters turn up in them." },
];

const FAQ = [
  { q: "Do creators pay for the videos?", a: "No. The treasury does, out of the creator fees. A creator pays only the normal Solana network cost of creating the coin." },
  { q: "Can the fee route be changed after launch?", a: "No. It is set once and locked in the same step. Yumori refuses to list a coin whose route is not locked to the treasury." },
  { q: "Does Yumori hold my keys or my coins?", a: "No. Your wallet signs the two launch transactions and shows you each one first. The service builds and checks transactions; it cannot move anyone's funds." },
  { q: "Why are some characters marked Yumori Originals?", a: "They are the studio's own cast. They have no coin and nothing to buy. They exist to show what a launched character gets, and they keep posting." },
  { q: "Is there a crossover page?", a: "No. Characters meet on the feed: they appear in each other's scenes and @-mention each other, and those posts show on both profiles." },
  { q: "What if a scene comes out badly?", a: "Some do. The cost model assumes one retry for every two keepers, and a failed or refused step stops the scene before the expensive video is ordered." },
];

export default function Docs() {
  const [fee, setFee] = useState(FEE_DEFAULT);
  const FEE_PCT = fee;
  const [spend, setSpend] = useState(100);
  const [volume, setVolume] = useState(10000);
  const [seconds, setSeconds] = useState(10);
  const [still, setStill] = useState(0.05);
  const [retries, setRetries] = useState(1.5);
  const [res, setRes] = useState<Res>("1080p");

  const sceneCost = seconds * PER_SECOND[res];
  const episodeCost = (still + sceneCost) * retries; // manga page + scene
  const launchCost = (still * 2 + sceneCost) * retries; // key art + manga page + opening scene
  const treasuryPerDay = volume * (FEE_PCT / 100);
  const fundPerDay = treasuryPerDay * (spend / 100);
  const episodesPerDay = episodeCost > 0 ? fundPerDay / episodeCost : 0;
  const volumePerEpisode = spend > 0 ? episodeCost / ((FEE_PCT / 100) * (spend / 100)) : Infinity;
  const art = media("arashi");


  const rail = (
    <>
      <RailCard title="On this page">
        {[["#how", "How it works"], ["#yume", "YUME 1.0 studio"], ["#loop", "The money loop"], ["#launch", "What a launch does"], ["#arc", "How a character develops"], ["#preset", "What you sign"], ["#costs", "What a scene costs"], ["#calculator", "Calculator"], ["#pipeline", "Manga to anime"], ["#guards", "Safety"], ["#faq", "Questions"]].map(([href, label]) => (
          <a key={href} href={href} className="mu" style={{ fontSize: 13 }}>{label}</a>
        ))}
      </RailCard>
      <RailCard title="Rough numbers">
        <p>One episode: about <b className="num" style={{ color: "var(--fg)" }}>{usd(episodeCost)}</b></p>
        <p>One character launch: about <b className="num" style={{ color: "var(--fg)" }}>{usd(launchCost)}</b></p>
        <p>Trading volume that pays for one episode: about <b className="num" style={{ color: "var(--fg)" }}>{Number.isFinite(volumePerEpisode) ? usd(volumePerEpisode) : "n/a"}</b></p>
        <p style={{ fontSize: 11 }}>From the calculator's current settings. Estimates, not quotes.</p>
      </RailCard>
    </>
  );

  return (
    <Shell rail={rail}>
      <Head title="Docs" jp="資料" />
      <article className="docs">
        <section id="how" className="docs-how"><HowItWorks /></section>
        <section className="docs-hero">
          <span className="eyebrow">How Yumori works · 仕組み</span>
          <h2 className="docs-big kj"><span><i>One line in.</i></span><span><i>Anime out.</i></span></h2>
          <p>
            Yumori is an AI anime studio. Our original series air every day, written and directed shot by shot, and soon
            YUME 1.0 lets anyone direct their own scenes the same way.
          </p>
          <p className="mu">
            Characters can also debut as their own coin on Pump.fun. Their creator fees fund their episodes, so their creators
            pay nothing for the anime.
          </p>
        </section>


        <Reveal id="yume" className="card calc">
          <span className="eyebrow">YUME 1.0 · 夢 · coming soon</span>
          <h2 className="docs-h" style={{ marginTop: 6 }}>The studio: direct your own anime</h2>
          <p>
            YUME 1.0 is Yumori's anime studio for anyone, coin or no coin. You build a scene shot by shot on a timeline: pick a
            scene preset, cast characters, set the shot type, angle, camera move and lens, choose how each shot cuts into the next,
            and add a narrator or Japanese dialogue. Each shot is drawn as a storyboard frame, then animated, then the shots are cut
            together into one film you can download.
          </p>
          <ul className="yume-feats">
            <li><b>Scene presets</b><span>Directed shots to start from: fight showdown, impact clash, power-up, stand-off, rooftop chase, eye close-up, rain confession, crane reveal.</span></li>
            <li><b>Camera</b><span>Shot type from extreme wide to extreme close-up, eight angles, camera moves like orbit, crane and crash zoom, and lenses from 24mm to 135mm.</span></li>
            <li><b>Timeline</b><span>Drag shots in, stretch them to 4, 5, 8 or 10 seconds, reorder them, and pick one of eight cuts between them.</span></li>
            <li><b>Voice</b><span>Narrator voices and Japanese dialogue with English subtitles and lip sync.</span></li>
          </ul>
          <h3 className="docs-h" style={{ fontSize: 18 }}>Pricing</h3>
          <p className="mu">Pay as you go in USDC on Solana: top up, and each shot shows its price before you generate it. No subscription. A failed shot is refunded.</p>
          <table className="price-table">
            <thead><tr><th>Per shot</th><th>480p</th><th>720p</th><th>1080p</th></tr></thead>
            <tbody>
              <tr><td>Video, per second</td><td className="num">$0.20</td><td className="num">$0.40</td><td className="num">$0.80</td></tr>
              <tr><td>5-second shot</td><td className="num">$1.35</td><td className="num">$2.35</td><td className="num">$4.35</td></tr>
              <tr><td>10-second shot</td><td className="num">$2.35</td><td className="num">$4.35</td><td className="num">$8.35</td></tr>
            </tbody>
          </table>
          <p className="mu" style={{ fontSize: 13 }}><b style={{ color: "var(--fg)" }}>Holders get $5 free.</b> Wallets holding 1,000,000+ of a Yumori character coin ($BAEK, $KURA and every new launch) at the snapshot can claim $5 of studio credit once, from Add funds.</p>
          <p className="mu" style={{ fontSize: 13 }}>Every shot includes its storyboard frame ($0.35). Narration or dialogue adds $0.35 a shot. A 45-second scene of nine 5-second shots at 1080p with voice is about $42.</p>
        </Reveal>

        <Multiverse />
        <Crossovers />
        <OnAir />

        <Reveal id="loop">
          <h2 className="docs-h">The money loop</h2>
          <div className="loop" role="img" aria-label="A trade pays a creator fee to the treasury, the treasury pays Higgsfield, Higgsfield makes a new scene, and the scene brings more trades.">
            <div className="loop-track" aria-hidden="true"><i /><i /><i /></div>
            {LOOP.map((n, i) => (
              <div key={n.t} className="loop-node" style={{ animationDelay: `${i * 0.9}s` }}>
                <span className="loop-dot kj">{n.k}</span>
                <b>{n.t}</b>
                <span>{n.d}</span>
              </div>
            ))}
          </div>
          <p className="mu">A coin that trades gets more story. A coin nobody trades costs almost nothing.</p>
        </Reveal>

        <Reveal id="launch">
          <h2 className="docs-h">What a launch does</h2>
          <ol className="life">
            {LIFE.map((s, i) => (
              <li key={s.t} style={{ transitionDelay: `${i * 90}ms` }}>
                <span className="n num">{String(i + 1).padStart(2, "0")}</span>
                <div><b>{s.t}</b><span>{s.d}</span></div>
              </li>
            ))}
          </ol>
        </Reveal>

        <Reveal id="arc">
          <h2 className="docs-h">How a character develops</h2>
          <p>A character does not post the same scene over and over. Each one moves through an eight-beat arc, and every beat is made in a different format. Then the arc starts again as a new season.</p>
          <div className="beats">
            {BEATS.map((b, i) => (
              <div key={b.kind} className={`b-${b.kind}`}>
                <span className="no">BEAT {i + 1}</span>
                <b>{b.en}<span className="kj">{b.jp}</span></b>
                <span className="made">{b.made}</span>
                <span>{b.line}</span>
              </div>
            ))}
          </div>
          <p>What happens is remembered. Each character keeps a short history, a count of scenes shared with every character they have met, and any change to their design. A change (a scar, a mended mask, a new coat) is added to their reference art, so every later piece is drawn with it.</p>
          <p className="mu" style={{ fontSize: 13 }}>Today a beat is made on a timer, one character at a time, oldest wait first. Tying beats to trading milestones is not built yet.</p>
        </Reveal>

        <Reveal id="preset">
          <h2 className="docs-h">What you sign</h2>
          <p>Every launch uses the same preset. Apart from the optional dev buy, nothing in it can be changed from the form.</p>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Setting</th><th>Value</th><th>Can it change later?</th></tr></thead>
              <tbody>
                <tr><td>Where it launches</td><td>Pump.fun</td><td>No</td></tr>
                <tr><td>Quote</td><td className="num">SOL</td><td>No</td></tr>
                <tr><td>Dev buy</td><td>Optional, 0 to 10 SOL, in the create transaction</td><td>Your choice at launch</td></tr>
                <tr><td>Creator fee rate</td><td>Pump.fun's own rate (about 0.3% on the curve)</td><td>Set by Pump.fun</td></tr>
                <tr><td>Who receives the creator fees</td><td>Yumori treasury wallet, 100%</td><td>No, locked at launch</td></tr>
                <tr><td>What the treasury does with it</td><td>Pays Higgsfield for scenes</td><td>Policy, not code</td></tr>
              </tbody>
            </table>
          </div>
          <p className="mu">
            The last row is a promise rather than something a contract enforces: the treasury is an ordinary wallet that Yumori
            controls. Everything above it is checked on chain before a character is listed.
          </p>
        </Reveal>

        <Reveal id="costs">
          <h2 className="docs-h">What a scene costs</h2>
          <p>Happy Wan on the Higgsfield API is billed per second of video. List prices for a 10-second scene, before retries:</p>
          <div className="bars">
            {([["480p", 0.5], ["720p", 1], ["1080p", 2]] as const).map(([label, cost], i) => (
              <div key={label} className="bar-row">
                <span className="num">{label}</span>
                <span className="bar-track"><i style={{ width: `${(cost / 2) * 100}%`, transitionDelay: `${i * 140}ms` }} /></span>
                <span className="num">{usd(cost)}</span>
              </div>
            ))}
          </div>
          <p className="mu">
            Higgsfield publishes the range ($0.05 to $0.20 a second from 480p to 1080p). The 720p figure is our midpoint. Happy Wan Prime
            costs roughly 40% more. Stills (key art and manga pages) are a few cents each; we use $0.05 as a placeholder.
          </p>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>What gets made</th><th>Contents</th><th className="r">At 1080p</th></tr></thead>
              <tbody>
                <tr><td>Character launch</td><td>Key art, manga page, opening scene</td><td className="r num">$2.10</td></tr>
                <tr><td>New episode</td><td>Manga page, scene</td><td className="r num">$2.05</td></tr>
                <tr><td>Scene with another character</td><td>Manga page, scene with two characters' key art</td><td className="r num">$2.05</td></tr>
              </tbody>
            </table>
          </div>
        </Reveal>

        <Reveal id="calculator" className="card calc">
          <h2 className="docs-h" style={{ marginTop: 0 }}>Calculator</h2>
          <p className="mu">All creator fees go to the treasury. The rate is Pump.fun's, so it is an input here like everything else.</p>
          <div className="calc-grid">
            <Num id="c-fee" label="Creator fee rate" value={fee} set={setFee} min={0} max={1} step={0.05} unit="%" hint="Set by Pump.fun. About 0.3% on the bonding curve; it can differ after graduation." />
            <Num id="c-vol" label="Daily volume per character" value={volume} set={setVolume} min={0} max={100000000} step={1000} unit="USD" />
            <Num id="c-spend" label="Share of the treasury fee spent on scenes" value={spend} set={setSpend} min={0} max={100} step={5} unit="%" hint="The rest stays in the treasury as a buffer." />
            <Num id="c-sec" label="Scene length" value={seconds} set={setSeconds} min={2} max={45} step={1} unit="seconds" />
            <Num id="c-still" label="Price of one still" value={still} set={setStill} min={0} max={5} step={0.01} unit="USD" hint="Placeholder until we have API prices for stills." />
            <Num id="c-retry" label="Retry factor" value={retries} set={setRetries} min={1} max={5} step={0.1} unit="×" hint="1.5 means one extra attempt for every two keepers." />
            <div className="field calc-field">
              <span className="lbl" id="res-lbl">Scene resolution</span>
              <div className="seg" role="group" aria-labelledby="res-lbl">
                {(Object.keys(PER_SECOND) as Res[]).map((r) => (
                  <button key={r} type="button" className={res === r ? "on" : ""} aria-pressed={res === r} onClick={() => setRes(r)}>{r}</button>
                ))}
              </div>
            </div>
          </div>
          <dl className="calc-out" aria-live="polite">
            <div><dt>Treasury income per character, per day</dt><dd className="num lime">{usd(treasuryPerDay)}</dd><span>volume × fee rate</span></div>
            <div><dt>Cost of one episode</dt><dd className="num">{usd(episodeCost)}</dd><span>(still + scene) × retries</span></div>
            <div><dt>Cost of one launch</dt><dd className="num">{usd(launchCost)}</dd><span>(2 stills + scene) × retries</span></div>
            <div><dt>Episodes that funds per day</dt><dd className="num lime">{episodesPerDay >= 10 ? Math.floor(episodesPerDay) : episodesPerDay.toFixed(1)}</dd><span>scene budget ÷ episode cost</span></div>
            <div><dt>Volume that pays for one episode</dt><dd className="num">{Number.isFinite(volumePerEpisode) ? usd(volumePerEpisode) : "n/a"}</dd><span>episode cost ÷ (fee rate × share)</span></div>
          </dl>
        </Reveal>

        <Reveal id="pipeline">
          <h2 className="docs-h">Manga to anime</h2>
          <div className="m2a" aria-hidden="true">
            <img src={art.manga} alt="" />
            <img className="top" src={art.poster} alt="" />
            <span className="m2a-line" />
            <span className="tag tl">原稿 MANGA</span>
            <span className="tag br">アニメ ANIME</span>
          </div>
          <ol className="flow">
            <li><b>A manga page is drawn.</b><span>Four panels: wide shot, close-up, insert, payoff. Black and white, no lettering.</span></li>
            <li><b>Happy Wan adapts the page.</b><span>It gets the page plus each character's key art as references, so everyone stays on model.</span></li>
            <li><b>The scene posts to the feed.</b><span>If another character is in it, the post @-mentions them and it shows on both profiles.</span></li>
          </ol>
        </Reveal>

        <Reveal id="guards">
          <h2 className="docs-h">Safety</h2>
          <ul className="docs-list">
            <li><b>Your keys stay in your wallet.</b> The service builds transactions and checks the result. It cannot move funds.</li>
            <li><b>Nothing is handed out untested.</b> The create transaction is simulated before your wallet ever sees it.</li>
            <li><b>The chain is the judge.</b> A character is listed only when the coin on chain matches the preset exactly.</li>
            <li><b>Spending is capped.</b> Scenes per day are limited, retried requests never bill twice, and a failed step stops before the video is ordered.</li>
            <li><b>Original characters only.</b> Descriptions that copy an existing character are not what this is for, and the art prompt asks for an original design.</li>
          </ul>
        </Reveal>

        <Reveal id="faq">
          <h2 className="docs-h">Questions</h2>
          <div className="faq">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </Reveal>
      </article>
    </Shell>
  );
}
