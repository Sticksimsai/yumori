import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { get } from "../lib/remote";
import { api } from "../lib/data";
import { Avatar, Head, RailCard, Shell } from "../components/ui";

type Coin = {
  id: string; name: string; ticker: string; mint: string; launchedAt?: string;
  marketCapUsd: number | null; holders: number | null;
  unclaimedSol?: number | null; paidSol?: number; earnedSol?: number | null;
  spendUsd: number; pieces: number; videos: number;
};
type Day = { day: string; spendUsd: number; images: number; videos: number };
type Stats = {
  updatedAt: string;
  totals: { pieces: number; done: number; failed: number; images: number; videos: number; episodes: number; mangaPages: number; stills: number; videoSeconds: number; spendUsd: number; previewImages: number; posts: number; characters: number; launched: number };
  fees: { earnedSol: number; unclaimedSol: number; treasurySol: number | null; solUsd: number | null; earnedUsd: number | null };
  coins: Coin[];
  days: Day[];
  note: string;
};

const usd = (n: number | null | undefined) => {
  if (n == null || !Number.isFinite(n)) return "—";
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e4) return `$${(n / 1e3).toFixed(1)}K`;
  if (n >= 100) return `$${Math.round(n).toLocaleString()}`;
  return `$${n.toFixed(2)}`;
};
const solN = (n: number | null | undefined) => (n == null || !Number.isFinite(n) ? "—" : n < 10 ? n.toFixed(3) : n.toFixed(1));
const sol = (n: number | null | undefined) => (n == null || !Number.isFinite(n) ? "—" : `${solN(n)} SOL`);
const count = (n: number) => n.toLocaleString();
const mins = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`);

function Tile({ label, jp, value, unit, sub, accent }: { label: string; jp: string; value: string; unit?: string; sub?: string; accent?: boolean }) {
  return (
    <div className={`st-tile${accent ? " accent" : ""}`}>
      <span className="st-tile-l">{label} <span className="kj">{jp}</span></span>
      <b className="num">{value}{unit && value !== "—" && <small> {unit}</small>}</b>
      {sub && <span className="st-tile-s">{sub}</span>}
    </div>
  );
}

/** One series, one colour: API spend per day as columns, with a hover readout. */
function SpendChart({ days }: { days: Day[] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (!days.length) return <p className="mu" style={{ padding: 16 }}>No spend recorded yet.</p>;
  const W = 640, H = 200, P = { l: 44, r: 8, t: 12, b: 24 };
  const max = Math.max(...days.map((d) => d.spendUsd), 1);
  const nice = (() => { const e = 10 ** Math.floor(Math.log10(max)); const m = max / e; return (m <= 2 ? 2 : m <= 5 ? 5 : 10) * e; })();
  const bw = (W - P.l - P.r) / days.length;
  const y = (v: number) => H - P.b - (v / nice) * (H - P.t - P.b);
  const ticks = [0, nice / 2, nice];
  const h = hover != null ? days[hover] : null;
  return (
    <figure className="st-chart" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`API spend per day, last ${days.length} days, peak ${usd(max)}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} className="st-grid" />
            <text x={P.l - 8} y={y(t) + 4} textAnchor="end" className="st-axis">{usd(t)}</text>
          </g>
        ))}
        {days.map((d, i) => {
          const x = P.l + i * bw;
          const top = y(d.spendUsd), w = Math.max(2, Math.min(28, bw - 4));
          const cx = x + (bw - w) / 2;
          return (
            <g key={d.day} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${d.day}: ${usd(d.spendUsd)}, ${d.images} images, ${d.videos} videos`}>
              <rect x={x} y={P.t} width={bw} height={H - P.t - P.b} fill="transparent" />
              {d.spendUsd > 0 && <path className={`st-bar${hover === i ? " on" : ""}`} d={`M${cx},${H - P.b} V${top + 4} Q${cx},${top} ${cx + 4},${top} H${cx + w - 4} Q${cx + w},${top} ${cx + w},${top + 4} V${H - P.b} Z`} />}
              {(days.length <= 8 || i % Math.ceil(days.length / 6) === 0 || i === days.length - 1) && (
                <text x={x + bw / 2} y={H - 6} textAnchor="middle" className="st-axis">{d.day.slice(5)}</text>
              )}
            </g>
          );
        })}
        <line x1={P.l} x2={W - P.r} y1={H - P.b} y2={H - P.b} className="st-base" />
      </svg>
      {h && (
        <div className="st-tip" style={{ left: `${((P.l + (hover! + 0.5) * bw) / W) * 100}%` }}>
          <b>{h.day}</b>
          <span><i className="num">{usd(h.spendUsd)}</i> spent</span>
          <span><i className="num">{h.images}</i> images · <i className="num">{h.videos}</i> videos</span>
        </div>
      )}
    </figure>
  );
}

export default function Stats() {
  const [s, setS] = useState<Stats | null>(null);
  const [failed, setFailed] = useState(false);
  const [table, setTable] = useState(false);
  useEffect(() => {
    let live = true;
    const load = () => get<Stats>("/v1/stats").then((x) => { if (live) { setS(x); setFailed(false); } }, () => live && setFailed(true));
    load();
    const t = setInterval(load, 60_000);
    return () => { live = false; clearInterval(t); };
  }, []);

  const cover = useMemo(() => {
    if (!s?.fees.earnedUsd || !s.totals.spendUsd) return null;
    return s.fees.earnedUsd / s.totals.spendUsd;
  }, [s]);

  const rail = (
    <>
      <RailCard title="How these are counted">
        <p><b>API spend</b> is estimated from Higgsfield's published API rates for every finished step: images, Happy Wan scenes and Kling episodes. A failed step is not counted.</p>
        <p><b>Fees</b> are read on chain from each coin's Pump creator-fee vault. Every fee is routed to the treasury, which pays for the anime.</p>
      </RailCard>
      <RailCard title="Treasury 金庫">
        <p className="num" style={{ fontSize: 13, wordBreak: "break-all" }}>FxtU3BwFyRC6qGtTd1nvfdBbUjJ94rDkT2iP25A3R6es</p>
        <a className="lime" href="https://solscan.io/account/FxtU3BwFyRC6qGtTd1nvfdBbUjJ94rDkT2iP25A3R6es" target="_blank" rel="noopener noreferrer">View on Solscan ↗</a>
      </RailCard>
    </>
  );

  const t = s?.totals;
  return (
    <Shell rail={rail}>
      <Head title="Stats" jp="統計" />
      {!s && (
        <p className="mu" style={{ padding: 32, textAlign: "center" }}>{failed ? "Stats are unavailable right now. Try again in a minute." : "Loading the numbers…"}</p>
      )}
      {s && t && (
        <div className="st-page">
          <section className="st-sec">
            <h2 className="st-h">Treasury <span className="kj">金庫</span></h2>
            <div className="st-tiles">
              <Tile accent label="Fees earned" jp="手数料" value={solN(s.fees.earnedSol)} unit="SOL" sub={s.fees.earnedUsd != null ? `≈ ${usd(s.fees.earnedUsd)} · all coins, all time` : "all coins, all time"} />
              <Tile label="API spend" jp="制作費" value={usd(t.spendUsd)} sub="estimated, on Higgsfield" />
              <Tile label="Treasury" jp="残高" value={solN(s.fees.treasurySol)} unit="SOL" sub={s.fees.treasurySol != null && s.fees.solUsd ? `≈ ${usd(s.fees.treasurySol * s.fees.solUsd)}` : undefined} />
              <Tile label="Fees cover" jp="自給率" value={cover == null ? "—" : `${Math.round(cover * 100)}%`} sub="of API spend so far" />
            </div>
          </section>

          <section className="st-sec">
            <h2 className="st-h">Made so far <span className="kj">制作</span></h2>
            <div className="st-tiles st-tiles-6">
              <Tile label="Images" jp="画像" value={count(t.images)} sub={`${count(t.stills)} stills · ${count(t.previewImages)} launch previews`} />
              <Tile label="Manga pages" jp="原稿" value={count(t.mangaPages)} />
              <Tile label="Anime videos" jp="映像" value={count(t.videos)} sub={`${mins(t.videoSeconds)} of footage`} />
              <Tile label="Full episodes" jp="本編" value={count(t.episodes)} sub="weekly, Kling 4.5" />
              <Tile label="Posts" jp="投稿" value={count(t.posts)} sub={`${t.characters} characters`} />
              <Tile label="Success rate" jp="成功率" value={t.pieces ? `${Math.round((t.done / t.pieces) * 100)}%` : "—"} sub={`${count(t.failed)} failed, not billed`} />
            </div>
          </section>

          <section className="st-sec">
            <div className="st-h-row">
              <h2 className="st-h">API spend per day <span className="kj">日別</span></h2>
              <button className="pill" aria-pressed={table} onClick={() => setTable(!table)}>{table ? "Chart" : "Table"}</button>
            </div>
            {table ? (
              <table className="st-table">
                <thead><tr><th>Day</th><th className="r">Spend</th><th className="r">Images</th><th className="r">Videos</th></tr></thead>
                <tbody>{[...s.days].reverse().map((d) => <tr key={d.day}><td>{d.day}</td><td className="r num">{usd(d.spendUsd)}</td><td className="r num">{d.images}</td><td className="r num">{d.videos}</td></tr>)}</tbody>
              </table>
            ) : <SpendChart days={s.days} />}
          </section>

          <section className="st-sec">
            <h2 className="st-h">Coins <span className="kj">銘柄</span></h2>
            {s.coins.length === 0 ? <p className="mu">No coins have launched yet.</p> : (
              <div className="st-scroll">
                <table className="st-table">
                  <thead><tr><th>Coin</th><th className="r">Market cap</th><th className="r">Holders</th><th className="r">Fees earned</th><th className="r">Unclaimed</th><th className="r">API spend</th><th className="r">Videos</th></tr></thead>
                  <tbody>
                    {s.coins.map((c) => {
                      const ch = api.character(c.id);
                      return (
                        <tr key={c.id}>
                          <td><Link to={`/c/${c.id}`} className="st-coin">{ch && <Avatar c={ch} size={28} />}<span><b>{c.name}</b> <span className="num lime">${c.ticker}</span></span></Link></td>
                          <td className="r num">{usd(c.marketCapUsd)}</td>
                          <td className="r num">{c.holders ?? "—"}</td>
                          <td className="r num">{sol(c.earnedSol)}</td>
                          <td className="r num">{sol(c.unclaimedSol)}</td>
                          <td className="r num">{usd(c.spendUsd)}</td>
                          <td className="r num">{c.videos}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <p className="mu" style={{ fontSize: 12, padding: "0 16px 24px" }}>{s.note} Updated {new Date(s.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.</p>
        </div>
      )}
    </Shell>
  );
}
