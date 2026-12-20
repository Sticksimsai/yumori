import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { get } from "../lib/remote";
import { api, media } from "../lib/data";
import { Avatar, Head, RailCard, Shell } from "../components/ui";

type Coin = {
  id: string; name: string; ticker: string; mint: string; launchedAt?: string;
  marketCapUsd: number | null; holders: number | null;
  unclaimedSol?: number | null; paidSol?: number; earnedSol?: number | null;
  spendUsd: number; pieces: number; videos: number;
};
type Bucket = { spendUsd: number; images: number; videos: number };
type Day = Bucket & { day: string };
type Hour = Bucket & { hour: string };
type Stats = {
  updatedAt: string;
  totals: { pieces: number; done: number; failed: number; images: number; videos: number; episodes: number; mangaPages: number; stills: number; videoSeconds: number; spendUsd: number; previewImages: number; posts: number; characters: number; launched: number };
  fees: { earnedSol: number; unclaimedSol: number; treasurySol: number | null; solUsd: number | null; earnedUsd: number | null };
  coins: Coin[];
  days: Day[];
  hours?: Hour[];
  note: string;
  spend?: { higgsfieldUsd: number; writerUsd: number; writerCalls: number; adjustUsd: number; since: string | null };
};

const TREASURY = "FxtU3BwFyRC6qGtTd1nvfdBbUjJ94rDkT2iP25A3R6es";

const usd = (n: number | null | undefined, exact = false) => {
  if (n == null || !Number.isFinite(n)) return "—";
  if (!exact && n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (!exact && n >= 1e4) return `$${(n / 1e3).toFixed(1)}K`;
  if (n >= 100) return `$${Math.round(n).toLocaleString()}`;
  return `$${n.toFixed(2)}`;
};
const solN = (n: number | null | undefined) => (n == null || !Number.isFinite(n) ? "—" : n < 10 ? n.toFixed(3) : n.toFixed(2));
const mins = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s` : `${s}s`);
const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Counts up to a number the first time it is shown, then follows it. */
function useCount(target: number, ms = 1100) {
  const [v, setV] = useState(reduced() ? target : 0);
  const from = useRef(0);
  useEffect(() => {
    if (reduced()) { setV(target); return; }
    const start = performance.now(), a = from.current;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - start) / ms)), e = 1 - (1 - k) ** 3;
      setV(a + (target - a) * e);
      if (k < 1) raf = requestAnimationFrame(step); else from.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}
function Count({ value, format }: { value: number; format: (n: number) => string }) {
  return <>{format(useCount(value))}</>;
}

/** Fees against spend: two plain bars on one scale, labelled, so nothing rests on colour. */
function Cover({ earnedUsd, spendUsd }: { earnedUsd: number | null; spendUsd: number }) {
  const max = Math.max(earnedUsd ?? 0, spendUsd, 1);
  const pct = earnedUsd != null && spendUsd > 0 ? Math.round((earnedUsd / spendUsd) * 100) : null;
  return (
    <div className="sx-cover">
      <div className="sx-cover-pct">
        <b className="num"><Count value={pct ?? 0} format={(n) => (pct == null ? "—" : `${Math.round(n)}%`)} /></b>
        <span>of the anime's API bill<br />is paid by its own coins</span>
      </div>
      <div className="sx-bars" role="img" aria-label={`Fees earned ${usd(earnedUsd)} against API spend ${usd(spendUsd)}`}>
        <div className="sx-bar-row">
          <span className="sx-bar-l">Fees earned</span>
          <span className="sx-track"><i className="sx-fill fees" style={{ width: `${((earnedUsd ?? 0) / max) * 100}%` }} /></span>
          <span className="sx-bar-v num">{usd(earnedUsd)}</span>
        </div>
        <div className="sx-bar-row">
          <span className="sx-bar-l">API spend</span>
          <span className="sx-track"><i className="sx-fill spend" style={{ width: `${(spendUsd / max) * 100}%` }} /></span>
          <span className="sx-bar-v num">{usd(spendUsd)}</span>
        </div>
      </div>
    </div>
  );
}

/** One series: spend per hour (last 48h) or per day, as rounded columns with a hover readout. */
function SpendChart({ data, label }: { data: (Bucket & { key: string; tick: string; title: string })[]; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  if (!data.some((d) => d.spendUsd > 0)) return <p className="mu" style={{ padding: "24px 0" }}>Nothing spent in this window yet.</p>;
  const W = 720, H = 220, P = { l: 48, r: 8, t: 16, b: 26 };
  const max = Math.max(...data.map((d) => d.spendUsd));
  const e = 10 ** Math.floor(Math.log10(max)), m = max / e;
  const nice = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * e;
  const bw = (W - P.l - P.r) / data.length;
  const y = (v: number) => H - P.b - (v / nice) * (H - P.t - P.b);
  const every = Math.ceil(data.length / (data.length <= 24 ? 4 : 8));
  const h = hover != null ? data[hover] : null;
  return (
    <figure className="sx-chart" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}, peak ${usd(max)}`}>
        {[0, nice / 2, nice].map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} className="sx-grid" />
            <text x={P.l - 8} y={y(t) + 4} textAnchor="end" className="sx-axis">{usd(t)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = P.l + i * bw, w = Math.max(2, Math.min(26, bw - 2)), cx = x + (bw - w) / 2, top = y(d.spendUsd), r = Math.min(4, w / 2);
          return (
            <g key={d.key} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={d.spendUsd > 0 ? 0 : -1} aria-label={`${d.title}: ${usd(d.spendUsd)}, ${d.images} images, ${d.videos} videos`}>
              <rect x={x} y={P.t} width={bw} height={H - P.t - P.b} fill="transparent" />
              {d.spendUsd > 0 && <path className={`sx-col${hover === i ? " on" : ""}`} d={`M${cx},${H - P.b} V${top + r} Q${cx},${top} ${cx + r},${top} H${cx + w - r} Q${cx + w},${top} ${cx + w},${top + r} V${H - P.b} Z`} />}
              {(i % every === 0 || i === data.length - 1) && <text x={x + bw / 2} y={H - 8} textAnchor="middle" className="sx-axis">{d.tick}</text>}
            </g>
          );
        })}
        <line x1={P.l} x2={W - P.r} y1={H - P.b} y2={H - P.b} className="sx-base" />
      </svg>
      {h && (
        <div className="sx-tip" style={{ left: `${Math.min(88, Math.max(12, ((P.l + (hover! + 0.5) * bw) / W) * 100))}%` }}>
          <b>{h.title}</b>
          <span><i className="num">{usd(h.spendUsd)}</i> spent</span>
          <span><i className="num">{h.images}</i> images · <i className="num">{h.videos}</i> videos</span>
        </div>
      )}
    </figure>
  );
}

function Made({ kanji, label, value, sub }: { kanji: string; label: string; value: number; sub?: string }) {
  return (
    <div className="sx-made">
      <span className="sx-made-k kj" aria-hidden="true">{kanji}</span>
      <span className="sx-made-l">{label}</span>
      <b className="num"><Count value={value} format={(n) => Math.round(n).toLocaleString()} /></b>
      {sub && <span className="sx-made-s">{sub}</span>}
    </div>
  );
}

function CoinCard({ c }: { c: Coin }) {
  const ch = api.character(c.id);
  const poster = media(c.id).poster;
  return (
    <article className="sx-coin">
      {poster && <img className="sx-coin-bg" src={poster} alt="" loading="lazy" />}
      <div className="sx-coin-top">
        <Link to={`/c/${c.id}`} className="sx-coin-who">
          {ch && <Avatar c={ch} size={40} />}
          <span className="col" style={{ gap: 0 }}><b>{c.name}</b><span className="num lime">${c.ticker}</span></span>
        </Link>
        <a className="btn pill" href={`https://pump.fun/coin/${c.mint}`} target="_blank" rel="noopener noreferrer">Trade</a>
      </div>
      <dl className="sx-coin-grid">
        <div><dt>Market cap</dt><dd className="num">{usd(c.marketCapUsd)}</dd></div>
        <div><dt>Holders</dt><dd className="num">{c.holders ?? "—"}</dd></div>
        <div><dt>Fees earned</dt><dd className="num">{solN(c.earnedSol)} <small>SOL</small></dd></div>
        <div><dt>API spend</dt><dd className="num">{usd(c.spendUsd)}</dd></div>
        <div><dt>Videos</dt><dd className="num">{c.videos}</dd></div>
        <div><dt>Unclaimed</dt><dd className="num">{solN(c.unclaimedSol)} <small>SOL</small></dd></div>
      </dl>
    </article>
  );
}

export default function Stats() {
  const [s, setS] = useState<Stats | null>(null);
  const [failed, setFailed] = useState(false);
  const [range, setRange] = useState<"48h" | "30d">("48h");
  const [table, setTable] = useState(false);
  useEffect(() => {
    let live = true;
    const load = () => get<Stats>("/v1/stats").then((x) => { if (live) { setS(x); setFailed(false); } }, () => live && setFailed(true));
    load();
    const t = setInterval(load, 60_000);
    return () => { live = false; clearInterval(t); };
  }, []);

  const series = useMemo(() => {
    if (!s) return [];
    if (range === "48h" && s.hours?.length) {
      // Phones get the last 24 hours, so the columns stay readable.
      const narrow = typeof window !== "undefined" && window.matchMedia?.("(max-width: 600px)").matches;
      return s.hours.slice(narrow ? -24 : 0).map((h) => {
        const d = new Date(h.hour);
        const hh = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        return { ...h, key: h.hour, tick: d.toLocaleTimeString([], { hour: "numeric" }), title: `${d.toLocaleDateString([], { month: "short", day: "numeric" })}, ${hh}` };
      });
    }
    return s.days.map((d) => ({ ...d, key: d.day, tick: d.day.slice(5), title: d.day }));
  }, [s, range]);

  // The latest finished art, newest first, for the strip under the hero.
  const reel = useMemo(() => api.posts().map((p) => p.image ?? (p.media ? media(p.media).poster : "")).filter(Boolean).slice(0, 10), [s]);

  const rail = (
    <>
      <RailCard title="How it's counted">
        <p><b>Fees</b> are read live on Solana from each coin's Pump.fun creator-fee vault. Every creator fee is routed to the treasury.</p>
        <p><b>API spend</b> is estimated from Higgsfield's published API rates for every finished step. Failed steps are not billed and not counted.</p>
      </RailCard>
      <RailCard title="Treasury 金庫">
        <p className="num" style={{ fontSize: 12, wordBreak: "break-all" }}>{TREASURY}</p>
        <a className="lime" href={`https://solscan.io/account/${TREASURY}`} target="_blank" rel="noopener noreferrer">View on Solscan ↗</a>
      </RailCard>
    </>
  );

  const t = s?.totals;
  return (
    <Shell rail={rail}>
      <Head title="Stats" jp="統計" />
      {!s && <p className="mu" style={{ padding: 32, textAlign: "center" }}>{failed ? "Stats are unavailable right now. Try again in a minute." : "Loading the numbers…"}</p>}
      {s && t && (
        <div className="sx">
          <section className="sx-hero">
            <div className="sx-hero-top">
              <span className="sx-eyebrow"><i className="sx-live" />夢森 YUMORI · LIVE LEDGER</span>
              <span className="sx-upd num">updated {new Date(s.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
            </div>
            <h2 className="sx-title">The anime pays for itself.</h2>
            <div className="sx-hero-figs">
              <div className="sx-fig">
                <span>Fees earned <span className="kj">手数料</span></span>
                <b className="num"><Count value={s.fees.earnedSol} format={(n) => n.toFixed(3)} /><small> SOL</small></b>
                <em>{s.fees.earnedUsd != null ? `≈ ${usd(s.fees.earnedUsd)} · ` : ""}{t.launched} coin{t.launched === 1 ? "" : "s"}, all time</em>
              </div>
              <div className="sx-fig">
                <span>API spend <span className="kj">制作費</span></span>
                <b className="num"><Count value={t.spendUsd} format={(n) => usd(n, true)} /></b>
                <em>{s.spend ? `${usd(s.spend.higgsfieldUsd)} art & video · ${usd(s.spend.writerUsd)} story writer` : "estimated · Higgsfield API"}</em>
              </div>
            </div>
            <Cover earnedUsd={s.fees.earnedUsd} spendUsd={t.spendUsd} />
            {reel.length > 0 && (
              <div className="sx-reel" aria-hidden="true">
                <div className="sx-reel-track">{[...reel, ...reel].map((src, i) => <img key={i} src={src} alt="" decoding="async" />)}</div>
              </div>
            )}
          </section>

          <section className="sx-sec">
            <h2 className="sx-h">Made so far <span className="kj">制作</span></h2>
            <div className="sx-made-grid">
              <Made kanji="画" label="Images" value={t.images} sub={`${t.stills} stills · ${t.previewImages} launch previews`} />
              <Made kanji="稿" label="Manga pages" value={t.mangaPages} />
              <Made kanji="映" label="Anime videos" value={t.videos} sub={`${mins(t.videoSeconds)} of footage`} />
              <Made kanji="本" label="Full episodes" value={t.episodes} sub="weekly · Kling 4.5 · Japanese" />
              <Made kanji="話" label="Posts" value={t.posts} sub={`${t.characters} characters posting`} />
              <Made kanji="成" label="Success rate %" value={t.pieces ? Math.round((t.done / t.pieces) * 100) : 0} sub={`${t.failed} failed · not billed`} />
            </div>
          </section>

          <section className="sx-sec">
            <div className="sx-h-row">
              <h2 className="sx-h">API spend <span className="kj">推移</span></h2>
              <div className="row" style={{ gap: 6 }}>
                {(["48h", "30d"] as const).map((r) => <button key={r} className={`pill${range === r ? " on" : ""}`} aria-pressed={range === r} onClick={() => setRange(r)}>{r === "48h" ? "Hourly" : "Daily"}</button>)}
                <button className="pill" aria-pressed={table} onClick={() => setTable(!table)}>{table ? "Chart" : "Table"}</button>
              </div>
            </div>
            {table ? (
              <div className="sx-scroll">
                <table className="sx-table">
                  <thead><tr><th>{range === "48h" ? "Hour" : "Day"}</th><th className="r">Spend</th><th className="r">Images</th><th className="r">Videos</th></tr></thead>
                  <tbody>{[...series].reverse().filter((d) => d.spendUsd > 0).map((d) => <tr key={d.key}><td>{d.title}</td><td className="r num">{usd(d.spendUsd)}</td><td className="r num">{d.images}</td><td className="r num">{d.videos}</td></tr>)}</tbody>
                </table>
              </div>
            ) : <SpendChart data={series} label={range === "48h" ? "API spend per hour, recent hours" : "API spend per day"} />}
          </section>

          <section className="sx-sec">
            <h2 className="sx-h">Coins <span className="kj">銘柄</span></h2>
            {s.coins.length === 0 ? <p className="mu">No coins have launched yet. <Link to="/launch" className="lime">Be the first</Link>.</p> : (
              <div className="sx-coins">{s.coins.map((c) => <CoinCard key={c.id} c={c} />)}</div>
            )}
          </section>

          <p className="sx-note">{s.note} Treasury balance: {solN(s.fees.treasurySol)} SOL · unclaimed in coin vaults: {solN(s.fees.unclaimedSol)} SOL.</p>
        </div>
      )}
    </Shell>
  );
}
