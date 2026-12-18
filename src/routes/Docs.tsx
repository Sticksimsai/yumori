import { useState } from "react";
import { MAIN_TOKEN } from "../lib/data";
import { Head, RailCard, Shell } from "../components/ui";

// Credit costs measured on our own Higgsfield runs for the example cast (Dec 2026).
const STILL = 0.75; // one key-art still or one manga page
const SCENE = { "720p": 20, "1080p": 40 } as const; // Happy Wan, 10 seconds, with audio
type Res = keyof typeof SCENE;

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
  const [perCredit, setPerCredit] = useState(0.049);
  const [retries, setRetries] = useState(1.5);
  const [res, setRes] = useState<Res>("720p");

  const episodeCredits = (STILL + SCENE[res]) * retries; // manga page + scene
  const launchCredits = (STILL * 2 + SCENE[res]) * retries; // key art + manga page + opening scene
  const episodeCost = episodeCredits * perCredit;
  const launchCost = launchCredits * perCredit;
  const fundPerDay = volume * (fee / 100) * (share / 100);
  const episodesPerDay = episodeCost > 0 ? fundPerDay / episodeCost : 0;
  const rate = (fee / 100) * (share / 100);
  const volumePerEpisode = rate > 0 ? episodeCost / rate : Infinity;

  const rail = (
    <>
      <RailCard title="On this page">
        <a href="#who-pays" className="mu" style={{ fontSize: 13 }}>Who pays for scenes</a>
        <a href="#costs" className="mu" style={{ fontSize: 13 }}>What a scene costs</a>
        <a href="#calculator" className="mu" style={{ fontSize: 13 }}>Calculator</a>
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
            scene fund pays Higgsfield for the art and video. Yumori holds the Higgsfield account and pays the bill; creators and
            holders never see it.
          </p>
        </section>

        <section id="who-pays">
          <h2 className="docs-h">Who pays for scenes</h2>
          <ol className="flow">
            <li><b>Someone trades a character coin.</b><span>The pair is always character / ${MAIN_TOKEN.ticker}.</span></li>
            <li><b>The trade pays a creator fee.</b><span>Collected in ${MAIN_TOKEN.ticker}.</span></li>
            <li><b>Part of that fee goes to the scene fund.</b><span>The rest is the creator's and the treasury's.</span></li>
            <li><b>The scene fund pays for generation.</b><span>When a coin hits a milestone, Yumori orders the next episode from Higgsfield.</span></li>
          </ol>
          <p className="mu">So a coin that trades gets more story, and a coin nobody trades costs almost nothing.</p>
        </section>

        <section id="costs">
          <h2 className="docs-h">What a scene costs</h2>
          <p>These are the credit costs we measured generating the example cast, before any retries.</p>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Step</th><th>Model</th><th className="r">Credits</th></tr></thead>
              <tbody>
                <tr><td>Key-art still</td><td>Higgsfield image</td><td className="r num">0.75</td></tr>
                <tr><td>Manga page (four panels)</td><td>Higgsfield image</td><td className="r num">0.75</td></tr>
                <tr><td>Cut scene, 10 s, 720p, audio</td><td>Happy Wan</td><td className="r num">20</td></tr>
                <tr><td>Cut scene, 10 s, 1080p, audio</td><td>Happy Wan</td><td className="r num">40</td></tr>
              </tbody>
            </table>
          </div>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>What gets made</th><th>Contents</th><th className="r">Credits at 720p</th></tr></thead>
              <tbody>
                <tr><td>Character launch</td><td>Key art, manga page, opening scene</td><td className="r num">21.5</td></tr>
                <tr><td>New episode</td><td>Manga page, scene</td><td className="r num">20.75</td></tr>
                <tr><td>Crossover</td><td>Manga page, scene with two character sheets</td><td className="r num">20.75</td></tr>
              </tbody>
            </table>
          </div>
          <p className="mu">
            Not every generation is usable. On our first run one still in seven failed and one whole style pass was thrown away, so the
            calculator multiplies by a retry factor.
          </p>
        </section>

        <section id="calculator" className="card calc">
          <h2 className="docs-h" style={{ marginTop: 0 }}>Calculator</h2>
          <p className="mu">Every input is an assumption you can change. Nothing here is a final fee or a quote.</p>
          <div className="calc-grid">
            <Num id="c-fee" label="Creator fee per trade" value={fee} set={setFee} min={0} max={10} step={0.1} unit="%" />
            <Num id="c-share" label="Share of fee to the scene fund" value={share} set={setShare} min={0} max={100} step={5} unit="%" />
            <Num id="c-vol" label="Daily volume per character" value={volume} set={setVolume} min={0} max={100000000} step={1000} unit="USD" />
            <Num id="c-credit" label="Price of one Higgsfield credit" value={perCredit} set={setPerCredit} min={0} max={1} step={0.001} unit="USD"
              hint="Default is the Plus subscription rate. The Higgsfield API bills in dollars at its own rates." />
            <Num id="c-retry" label="Retry factor" value={retries} set={setRetries} min={1} max={5} step={0.1} unit="×" hint="1.5 means one extra attempt for every two keepers." />
            <div className="field calc-field">
              <span className="lbl" id="res-lbl">Scene resolution</span>
              <div className="seg" role="group" aria-labelledby="res-lbl">
                {(Object.keys(SCENE) as Res[]).map((r) => (
                  <button key={r} type="button" className={res === r ? "on" : ""} aria-pressed={res === r} onClick={() => setRes(r)}>{r}</button>
                ))}
              </div>
            </div>
          </div>
          <dl className="calc-out" aria-live="polite">
            <div><dt>Cost of one episode</dt><dd className="num">{usd(episodeCost)}</dd><span>{episodeCredits.toFixed(1)} credits</span></div>
            <div><dt>Cost of one launch</dt><dd className="num">{usd(launchCost)}</dd><span>{launchCredits.toFixed(1)} credits</span></div>
            <div><dt>Scene fund per character, per day</dt><dd className="num lime">{usd(fundPerDay)}</dd><span>volume × fee × share</span></div>
            <div><dt>Episodes that funds per day</dt><dd className="num lime">{episodesPerDay >= 10 ? Math.floor(episodesPerDay) : episodesPerDay.toFixed(1)}</dd><span>fund ÷ episode cost</span></div>
            <div><dt>Volume that pays for one episode</dt><dd className="num">{Number.isFinite(volumePerEpisode) ? usd(volumePerEpisode) : "n/a"}</dd><span>episode cost ÷ (fee × share)</span></div>
          </dl>
        </section>

        <section id="open">
          <h2 className="docs-h">Not decided yet</h2>
          <ul className="docs-list">
            <li>The creator fee and how it splits between creator, treasury and scene fund.</li>
            <li>The Higgsfield API's real per-generation price. Subscription credits are a stand-in until we have an API account.</li>
            <li>The milestone schedule: which market caps unlock an episode, and how many episodes a coin can earn.</li>
            <li>Who pays for the opening scene before a coin has traded at all. A small launch fee would cover it.</li>
            <li>How ${MAIN_TOKEN.ticker} fees are converted to dollars to pay Higgsfield.</li>
          </ul>
        </section>
      </article>
    </Shell>
  );
}
