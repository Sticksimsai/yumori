import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, fmtCap, jpEp, MAIN_TOKEN, type Character as Char } from "../lib/data";
import { Avatar, Bar, Head, RailCard, Sample, Shell, Tick, Tile } from "../components/ui";
import { Scene, Still } from "../components/media";

function Trade({ c }: { c: Char }) {
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState(false);
  const unit = side === "buy" ? MAIN_TOKEN.ticker : c.ticker;
  return (
    <section className="card col" style={{ padding: 16, gap: 14 }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <span className="num lime" style={{ fontWeight: 700, fontSize: 16 }}>${c.ticker}</span>
        <span className="num lime" style={{ fontSize: 12 }}>+{c.change}%</span>
      </div>
      <div className="seg" role="group" aria-label="Trade side">
        <button className={side === "buy" ? "on" : ""} aria-pressed={side === "buy"} onClick={() => setSide("buy")}>Buy 買う</button>
        <button className={side === "sell" ? "on" : ""} aria-pressed={side === "sell"} onClick={() => setSide("sell")}>Sell 売る</button>
      </div>
      <div className="field">
        <label htmlFor="amt" className="eyebrow">Amount in ${unit}</label>
        <input id="amt" className="input num" inputMode="decimal" placeholder="0.00" value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} style={{ fontSize: 18, minHeight: 48 }} />
      </div>
      <button className="btn block" style={{ minHeight: 48 }} onClick={() => setNote(true)}>
        {side === "buy" ? "Buy" : "Sell"} ${c.ticker}
      </button>
      {note && <p className="notice" role="status">Trading isn't connected yet. This is a preview with sample data; nothing was bought or sold.</p>}
      <p className="mu" style={{ fontSize: 11, lineHeight: 1.5 }}>Will route through ${MAIN_TOKEN.ticker} on Pump.fun.</p>
    </section>
  );
}

export default function Character() {
  const { id = "" } = useParams();
  const c = api.character(id);
  const [tab, setTab] = useState<"episodes" | "crossovers">("episodes");
  const [following, setFollowing] = useState(false);

  if (!c) {
    return (
      <Shell>
        <Head title="Not found" back />
        <p className="mu" style={{ padding: 32, textAlign: "center" }}>
          No character with that name. <Link to="/explore" className="lime">Browse the cast</Link>.
        </p>
      </Shell>
    );
  }
  const aired = c.episodes.filter((e) => e.status === "aired");
  const next = c.episodes.find((e) => e.status === "locked");
  const xs = api.crossoversFor(c.id);

  const rail = (
    <>
      <Trade c={c} />
      <RailCard title="Bonding curve" right={<Sample />}>
        <Bar pct={c.pct} height={8} />
        <p><b className="num" style={{ color: "var(--fg)" }}>{c.pct}%</b> bonded.{next ? ` Episode ${next.no}: ${next.line.toLowerCase()}` : ""}</p>
      </RailCard>
      <RailCard title="Scene engine">
        <p>Happy Wan on Higgsfield. Every scene is drawn from this character sheet with voice and sound, so {c.name} looks and sounds the same in any world.</p>
      </RailCard>
    </>
  );

  return (
    <Shell rail={rail}>
      <Head title={c.name} back><span className="mu" style={{ fontSize: 11 }}>{aired.length} {aired.length === 1 ? "episode" : "episodes"}</span></Head>
      <Still c={c} ratio="3 / 1" className="banner" />
      <div className="profile">
        <div className="top">
          <span className="ring"><Avatar c={c} size={80} /></span>
          <button className="btn white" aria-pressed={following} onClick={() => setFollowing(!following)}>{following ? "Following" : "Follow"}</button>
        </div>
        <div>
          <h1 className="row" style={{ fontSize: 24 }}>{c.name} <span className="kj" style={{ color: c.tint, fontWeight: 400 }}>{c.kanji}</span><Tick /></h1>
          <span className="mu">@{c.id} · {c.world} {c.worldJp}</span>
        </div>
        <p style={{ lineHeight: 1.75, maxWidth: "60ch" }}>{c.bio}</p>
        <dl className="facts">
          <div><dt>Coin</dt><dd><span className="num lime">${c.ticker}</span> <span className="mu" style={{ fontSize: 12 }}>on pump.fun</span></dd></div>
          <div><dt>Paired</dt><dd className="num">${MAIN_TOKEN.ticker}</dd></div>
          <div><dt>Holders</dt><dd className="num">{c.holders.toLocaleString()}</dd></div>
          <div><dt>Market cap</dt><dd className="num">{fmtCap(c.mcap)}</dd></div>
        </dl>
        <div><Sample /></div>
      </div>
      <div className="tabs" role="tablist" style={{ borderTop: "1px solid var(--bd)" }}>
        <button role="tab" aria-selected={tab === "episodes"} className={`tab${tab === "episodes" ? " on" : ""}`} onClick={() => setTab("episodes")}>Episodes 物語</button>
        <button role="tab" aria-selected={tab === "crossovers"} className={`tab${tab === "crossovers" ? " on" : ""}`} onClick={() => setTab("crossovers")}>Crossovers 交差</button>
      </div>
      {tab === "episodes" && aired[0] && (
        <div style={{ padding: 16, borderBottom: "1px solid var(--bd)" }}>
          <Scene c={c} tl={`LATEST · ${jpEp(aired[0].no)}`} br="0:10 · audio" />
        </div>
      )}
      {tab === "episodes" && c.episodes.map((e) => (
        <div key={e.no} className="ep">
          {e.status === "aired"
            ? <Still c={c} tl={jpEp(e.no)} className="thumb" />
            : <Tile glyph={jpEp(e.no)} tint={c.tint} ratio="16 / 9" size={18} className="thumb" muted />}
          <div className="grow col" style={{ gap: 4, justifyContent: "center", flexBasis: 240 }}>
            <span style={{ fontWeight: 700 }}>{e.title}</span>
            <span className="mu" style={{ fontSize: 13, lineHeight: 1.5 }}>{e.line}</span>
            <span className={`num ${e.status === "aired" ? "lime" : "mu"}`} style={{ fontSize: 11 }}>
              {e.status === "aired" ? `AIRED · ${e.length} · AUDIO${e.crossover ? ` · CROSSOVER ${e.crossover}` : ""}` : "LOCKED"}
            </span>
          </div>
        </div>
      ))}
      {tab === "crossovers" && (xs.length === 0
        ? <p className="mu" style={{ padding: 32, textAlign: "center" }}>No crossovers yet. They unlock when two coins hit the same milestone.</p>
        : xs.map((x) => {
            const other = api.character(x.a === c.id ? x.b : x.a);
            return other && (
              <Link key={x.id} to={`/c/${other.id}`} className="post">
                <Avatar c={other} />
                <div className="grow col" style={{ gap: 4 }}>
                  <span style={{ fontWeight: 700 }}>{x.title}</span>
                  <span className="mu" style={{ fontSize: 13, lineHeight: 1.5 }}>{x.line}</span>
                  <span className={`num ${x.status === "aired" ? "lime" : "mu"}`} style={{ fontSize: 11 }}>{x.status === "aired" ? "AIRED · CANON" : "LOCKED"}</span>
                </div>
              </Link>
            );
          }))}
    </Shell>
  );
}
