import { useState } from "react";
import { Link } from "react-router-dom";
import { api, fmtCap, type Character } from "../lib/data";
import { Bar, Head, Icon, RailCard, Sample, Shell, Tick } from "../components/ui";
import { Still } from "../components/media";

const filters = {
  all: { label: "All", test: () => true },
  airing: { label: "Airing now 放送中", test: (c: Character) => c.episodes.filter((e) => e.status === "aired").length > 1 },
  fresh: { label: "New 新着", test: (c: Character) => !!c.isNew },
  bonding: { label: "Near bonding", test: (c: Character) => c.pct >= 50 },
  cross: { label: "Seen with others 交差", test: (c: Character) => api.postsFor(c.id).some((p) => p.charId !== c.id || (p.feat?.length ?? 0) > 0) },
} satisfies Record<string, { label: string; test: (c: Character) => boolean }>;
type FilterKey = keyof typeof filters;

export default function Explore() {
  const [f, setF] = useState<FilterKey>("all");
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const list = api.characters()
    .filter(filters[f].test)
    .filter((c) => !needle || `${c.name} ${c.ticker} ${c.world}`.toLowerCase().includes(needle));
  const worlds = api.characters();

  const rail = (
    <>
      <RailCard title="Worlds 世界">
        {worlds.map((c) => (
          <Link key={c.id} to={`/c/${c.id}`} className="row" style={{ minHeight: 32, fontSize: 13 }}>
            <span className="kj">{c.worldJp}</span><span className="mu">{c.world}</span>
            <span className="num mu right" style={{ fontSize: 12 }}>{c.name}</span>
          </Link>
        ))}
      </RailCard>
      <RailCard title="Open a new world">
        <p>A new character can join an existing world or start their own.</p>
        <Link to="/launch" className="btn"><Icon name="plus" size={16} />Create character</Link>
      </RailCard>
    </>
  );

  return (
    <Shell rail={rail}>
      <Head title="Explore" jp="探索"><Sample /></Head>
      <div className="col" style={{ padding: "12px 16px", borderBottom: "1px solid var(--bd)" }}>
        <label className="search">
          <Icon name="search" size={15} />
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search characters" placeholder="Search characters, tickers, worlds" />
        </label>
        <div className="row wrap">
          {(Object.keys(filters) as FilterKey[]).map((k) => (
            <button key={k} className={`pill${f === k ? " on" : ""}`} aria-pressed={f === k} onClick={() => setF(k)}>{filters[k].label}</button>
          ))}
        </div>
      </div>
      {list.length === 0 && <p className="mu" style={{ padding: 32, textAlign: "center" }}>No characters match. Try another filter.</p>}
      <div className="grid">
        {list.map((c) => (
          <Link key={c.id} to={`/c/${c.id}`} className="card char-card">
            <Still c={c} tl={`${c.world} ${c.worldJp}`} br={`${c.episodes.filter((e) => e.status === "aired").length} aired`} ratio="16 / 10" />
            <div className="row" style={{ gap: 6 }}>
              <span style={{ fontWeight: 700 }}>{c.name}</span><Tick />
              <span className="num lime right" style={{ fontSize: 12, fontWeight: 700 }}>${c.ticker}</span>
            </div>
            <span className="mu" style={{ fontSize: 13, lineHeight: 1.5 }}>{c.line}</span>
            <Bar pct={c.pct} />
            <div className="row mu" style={{ justifyContent: "space-between", fontSize: 12 }}>
              <span>MC <b className="num" style={{ color: "var(--fg)" }}>{fmtCap(c.mcap)}</b></span>
              <span className="num">{c.pct}% bonded</span>
            </div>
          </Link>
        ))}
      </div>
    </Shell>
  );
}
