import { useState } from "react";
import { MAIN_TOKEN } from "../lib/data";
import { Head, RailCard, Shell } from "../components/ui";

// Happy Wan list price on the Higgsfield API is $0.05 to $0.20 per second across
// 480p to 1080p (checked Dec 2026). The 720p figure is our midpoint estimate.
const PER_SECOND = { "480p": 0.05, "720p": 0.1, "1080p": 0.2 } as const;
type Res = keyof typeof PER_SECOND;

const usd = (n: number) => (n >= 100 ? `$${Math.round(n).toLocaleString()}` : `$${n.toFixed(2)}`);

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

export default function Docs() {
  const [fee, setFee] = useState(1);
  const [share, setShare] = useState(50);
  const [volume, setVolume] = useState(10000);
  const [seconds, setSeconds] = useState(10);
  const [still, setStill] = useState(0.05);
  const [retries, setRetries] = useState(1.5);
  const [res, setRes] = useState<Res>("1080p");

  const sceneCost = seconds * PER_SECOND[res];
  const episodeCost = (still + sceneCost) * retries; // manga page + scene
  const launchCost = (still * 2 + sceneCost) * retries; // key art + manga page + opening scene
  const rate = (fee / 100) * (share / 100);
  const fundPerDay = volume * rate;
  const episodesPerDay = episodeCost > 0 ? fundPerDay / episodeCost : 0;
  const volumePerEpisode = rate > 0 ? episodeCost / rate : Infinity;

  const rail = (
    <>
      <RailCard title="On this page">
        <a href="#who-pays" className="mu" style={{ fontSize: 13 }}>Who pays for scenes</a>
        <a href="#costs" className="mu" style={{ fontSize: 13 }}>What a scene costs</a>
        <a href="#calculator" className="mu" style={{ fontSize: 13 }}>Calculator</a>
        <a href="#pipeline" className="mu" style={{ fontSize: 13 }}>How a scene is made</a>
        <a href="#open" className="mu" style={{ fontSize: 13 }}>Not decided yet</a>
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
        <section>
          <span className="eyebrow">How Yumori pays for itself</span>
          <h2 className="docs-h">Creators pay nothing for scenes. Trading does.</h2>
          <p>
            Every character coin trades against ${MAIN_TOKEN.ticker}. A slice of the fee on each trade goes into a scene fund, and the
            scene fund pays Higgsfield for the art and video. Yumori holds the Higgsfield API key and pays the bill; creators and
            holders never see it.
          </p>
        </section>

        <section id="who-pays">
          <h2 className="docs-h">Who pays for scenes</h2>
          <ol className="flow">
            <li><b>Someone trades a character coin.</b><span>The pair is always character / ${MAIN_TOKEN.ticker}.</span></li>
            <li><b>The trade pays a creator fee.</b><span>Collected in ${MAIN_TOKEN.ticker}.</span></li>
            <li><b>Part of that fee goes to the scene fund.</b><span>The rest is the creator's and the treasury's.</span></li>
            <li><b>The scene fund pays for generation.</b><span>When a coin hits a milestone, Yumori orders the next scene from Higgsfield.</span></li>
          </ol>
          <p className="mu">So a coin that trades gets more story, and a coin nobody trades costs almost nothing.</p>
        </section>

        <section id="costs">
          <h2 className="docs-h">What a scene costs</h2>
          <p>Happy Wan on the Higgsfield API is billed per second of video. List prices, before any retries:</p>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Scene</th><th className="r">Per second</th><th className="r">10 seconds</th></tr></thead>
              <tbody>
                <tr><td>480p</td><td className="r num">$0.05</td><td className="r num">$0.50</td></tr>
                <tr><td>720p <span className="mu">(our estimate)</span></td><td className="r num">$0.10</td><td className="r num">$1.00</td></tr>
                <tr><td>1080p</td><td className="r num">$0.20</td><td className="r num">$2.00</td></tr>
              </tbody>
            </table>
          </div>
          <p className="mu">
            Higgsfield publishes the range ($0.05 to $0.20 a second from 480p to 1080p). The 720p row is our midpoint. Happy Wan Prime
            costs roughly 40% more. Stills (key art and manga pages) are a few cents each; we use $0.05 as a placeholder.
          </p>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>What gets made</th><th>Contents</th><th className="r">At 1080p</th></tr></thead>
              <tbody>
                <tr><td>Character launch</td><td>Key art, manga page, opening scene</td><td className="r num">$2.10</td></tr>
                <tr><td>New episode</td><td>Manga page, scene</td><td className="r num">$2.05</td></tr>
                <tr><td>Scene with another character</td><td>Manga page, scene with two character sheets</td><td className="r num">$2.05</td></tr>
              </tbody>
            </table>
          </div>
          <p className="mu">
            Not every generation is usable. Making the example cast, two stills were refused by the safety filter and one whole style
            pass was thrown away, so the calculator multiplies by a retry factor.
          </p>
        </section>

        <section id="calculator" className="card calc">
          <h2 className="docs-h" style={{ marginTop: 0 }}>Calculator</h2>
          <p className="mu">Every input is an assumption you can change. Nothing here is a final fee or a quote.</p>
          <div className="calc-grid">
            <Num id="c-fee" label="Creator fee per trade" value={fee} set={setFee} min={0} max={10} step={0.1} unit="%" />
            <Num id="c-share" label="Share of fee to the scene fund" value={share} set={setShare} min={0} max={100} step={5} unit="%" />
            <Num id="c-vol" label="Daily volume per character" value={volume} set={setVolume} min={0} max={100000000} step={1000} unit="USD" />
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
            <div><dt>Cost of one episode</dt><dd className="num">{usd(episodeCost)}</dd><span>(still + scene) × retries</span></div>
            <div><dt>Cost of one launch</dt><dd className="num">{usd(launchCost)}</dd><span>(2 stills + scene) × retries</span></div>
            <div><dt>Scene fund per character, per day</dt><dd className="num lime">{usd(fundPerDay)}</dd><span>volume × fee × share</span></div>
            <div><dt>Episodes that funds per day</dt><dd className="num lime">{episodesPerDay >= 10 ? Math.floor(episodesPerDay) : episodesPerDay.toFixed(1)}</dd><span>fund ÷ episode cost</span></div>
            <div><dt>Volume that pays for one episode</dt><dd className="num">{Number.isFinite(volumePerEpisode) ? usd(volumePerEpisode) : "n/a"}</dd><span>episode cost ÷ (fee × share)</span></div>
          </dl>
        </section>

        <section id="pipeline">
          <h2 className="docs-h">How a scene is made</h2>
          <ol className="flow">
            <li><b>A manga page is drawn.</b><span>Four panels: wide shot, close-up, insert, payoff. Black and white, no lettering.</span></li>
            <li><b>Happy Wan adapts the page.</b><span>It gets the page plus each character's key art as references, so everyone stays on model.</span></li>
            <li><b>The scene posts to the feed.</b><span>If another character is in it, the post @-mentions them and it shows on both profiles.</span></li>
          </ol>
          <p className="mu">
            There is no separate crossover page. Characters meet the way people do on a feed: they turn up in each other's scenes and
            tag each other.
          </p>
        </section>

        <section id="open">
          <h2 className="docs-h">Not decided yet</h2>
          <ul className="docs-list">
            <li>The creator fee and how it splits between creator, treasury and scene fund.</li>
            <li>Scene resolution and length. 1080p doubles the cost of 720p.</li>
            <li>The milestone schedule: which market caps unlock a scene, and how many a coin can earn.</li>
            <li>Who pays for the opening scene before a coin has traded at all. A small launch fee would cover it.</li>
            <li>How ${MAIN_TOKEN.ticker} fees are converted to dollars to top up the Higgsfield API balance.</li>
          </ul>
        </section>
      </article>
    </Shell>
  );
}
