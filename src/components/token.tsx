import { useRemote } from "../lib/remote";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { get } from "../lib/remote";
import { short } from "../lib/wallet";

type Stats = { mint: string; priceUsd: number | null; marketCapUsd: number | null; holders: number | null; holdersCapped?: boolean; graduated: boolean | null; updatedAt: string };

const usd = (n: number | null) => {
  if (n == null) return "—";
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${n.toFixed(0)}`;
};
const SUB = "₀₁₂₃₄₅₆₇₈₉";
/** Small prices the way traders read them: $0.0₅56 means five zeros after the decimal point, then 56. */
const price = (n: number | null) => {
  if (n == null || !Number.isFinite(n)) return "—";
  if (n >= 0.01) return `$${n.toFixed(4)}`;
  const frac = n.toFixed(14).split(".")[1];
  const zeros = frac.match(/^0*/)![0].length;
  const sig = frac.slice(zeros, zeros + 3).replace(/0+$/, "") || "0";
  return zeros >= 3 ? `$0.0${String(zeros).split("").map((d) => SUB[+d]).join("")}${sig}` : `$0.${"0".repeat(zeros)}${sig}`;
};

/** Live numbers for a character's coin, asked for again every 30 seconds while they're on screen. */
function useCoin(id: string) {
  const [s, setS] = useState<Stats | null>(null), [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    const load = () => get<Stats>(`/v1/coin/${id}`).then((x) => { if (live) { setS(x); setFailed(false); } }, () => live && setFailed(true));
    load();
    const t = setInterval(load, 30_000);
    return () => { live = false; clearInterval(t); };
  }, [id]);
  return { s, failed, loading: !s && !failed };
}
const holders = (s: Stats | null) => (s?.holders == null ? "—" : `${s.holders.toLocaleString()}${s.holdersCapped ? "+" : ""}`);

/** The coin in one line, under a character's bio. */
export function CoinLine({ id, ticker, mint }: { id: string; ticker: string; mint: string }) {
  const { s, loading } = useCoin(id), [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard?.writeText(mint).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600); }, () => {});
  return (
    <div className="cl">
      <b>${ticker}</b>
      <span><b className={loading ? "sk" : ""}>{loading ? "" : usd(s?.marketCapUsd ?? null)}</b> market cap</span>
      <span><b className={loading ? "sk" : ""}>{loading ? "" : holders(s)}</b> holders</span>
      <button type="button" onClick={copy} aria-label={`Copy contract address ${mint}`}>{copied ? "Copied" : <>Copy <Ca mint={mint} /></>}</button>
    </div>
  );
}

/** The coin behind a launched character: copyable CA, live market cap, holders, price, links. */
export function TokenPanel({ id, ticker, mint }: { id: string; ticker: string; mint: string }) {
  const { s, failed, loading } = useCoin(id);
  const [copied, setCopied] = useState(false);

  const copy = () => navigator.clipboard?.writeText(mint).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600); }, () => {});

  return (
    <section className="tok" aria-label={`$${ticker} coin`}>
      <header className="tok-head">
        <span className="tok-tick num">${ticker}</span>
        <span className="tok-live"><i />{s?.graduated ? "Graduated" : "Live on Pump.fun"}</span>
      </header>

      <button type="button" className={`tok-ca${copied ? " ok" : ""}`} onClick={copy} aria-label={`Copy contract address ${mint}`}>
        <span className="tok-ca-lbl">CA</span>
        <span className="num tok-ca-full"><Ca mint={mint} full /></span>
        <span className="num tok-ca-short"><Ca mint={mint} /></span>
        <span className="tok-ca-btn">{copied ? "Copied ✓" : "Copy"}</span>
      </button>

      <div className="tok-stats">
        <div><span>Market cap</span><b className={`num${loading ? " sk" : ""}`}>{loading ? "" : usd(s?.marketCapUsd ?? null)}</b></div>
        <div><span>Holders</span><b className={`num${loading ? " sk" : ""}`}>{loading ? "" : holders(s)}</b></div>
        <div><span>Price</span><b className={`num${loading ? " sk" : ""}`}>{loading ? "" : price(s?.priceUsd ?? null)}</b></div>
      </div>

      <div className="tok-links">
        <a className="btn" href={`https://pump.fun/coin/${mint}`} target="_blank" rel="noopener noreferrer">Trade ${ticker}</a>
        <a className="btn ghost" href={`https://dexscreener.com/solana/${mint}`} target="_blank" rel="noopener noreferrer">Chart ↗</a>
        <a className="btn ghost" href={`https://solscan.io/token/${mint}`} target="_blank" rel="noopener noreferrer">Solscan ↗</a>
      </div>

      <footer className="tok-foot num">
        <span>Quote SOL</span><span>Creator fees → treasury</span>
        <span>{failed ? "Live numbers unavailable" : s ? `Updated ${new Date(s.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Loading…"}</span>
      </footer>
    </section>
  );
}

/** One live coin in a list: avatar, name and ticker, market cap and holders (refreshed every 30s), trade link. */
export function CoinRow({ id, name, ticker, mint, avatar }: { id: string; name: string; ticker: string; mint: string; avatar: React.ReactNode }) {
  const { s, loading } = useCoin(id);  return (
    <div className="coin-row">
      <Link to={`/c/${id}`} className="coin-who">
        {avatar}
        <span className="col" style={{ gap: 0 }}>
          <b>{name}</b>
          <span className="num lime" style={{ fontSize: 12 }}>${ticker} <span className="mu">· <Ca mint={mint} /></span></span>
        </span>
      </Link>
      <span className="coin-stat"><small>Market cap</small><b className={`num${loading ? " sk" : ""}`}>{loading ? "" : usd(s?.marketCapUsd ?? null)}</b></span>
      <span className="coin-stat"><small>Holders</small><b className={`num${loading ? " sk" : ""}`}>{loading ? "" : holders(s)}</b></span>
      <a className="btn pill" href={`https://pump.fun/coin/${mint}`} target="_blank" rel="noopener noreferrer">Trade</a>
    </div>
  );
}

/**
 * A contract address, short or full, with the site's vanity ending picked out in lime when the mint has one
 * (launches made here end in the suffix the API reports, e.g. "…mori").
 */
export function Ca({ mint, full = false }: { mint: string; full?: boolean }) {
  const { config } = useRemote();
  const suffix = config?.launch.vanity;
  const n = suffix && mint.toLowerCase().endsWith(suffix.toLowerCase()) ? suffix.length : 0;
  if (!n) return <>{full ? mint : short(mint)}</>;
  return <>{full ? mint.slice(0, -n) : `${mint.slice(0, 4)}…`}<b className="lime" style={{ fontWeight: 700 }}>{mint.slice(-n)}</b></>;
}
