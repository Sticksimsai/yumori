import { useState } from "react";
import { Link } from "react-router-dom";
import { api, beatOf, type Character } from "../lib/data";
import { Head, Icon, RailCard, Sample, Shell, Tick } from "../components/ui";
import { Scene, Still } from "../components/media";

const filters = {
  all: { label: "All", test: () => true },
  live: { label: "Live coins", test: (c: Character) => !!c.mint },
  fresh: { label: "New 新着", test: (c: Character) => !!c.isNew },
  cross: { label: "Seen with others 交差", test: (c: Character) => api.postsFor(c.id).some((p) => p.charId !== c.id || (p.feat?.length ?? 0) > 0) },
} satisfies Record<string, { label: string; test: (c: Character) => boolean }>;
type FilterKey = keyof typeof filters;

export default function Explore() {
  const [f, setF] = useState<FilterKey>("all");
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const list = api.characters()
    .filter(filters[f].test)
    .filter((c) => !needle || `${c.name} ${c.ticker ?? ""} ${c.world}`.toLowerCase().includes(needle));

  // Newest clips first; launched coins' clips ahead of the Originals' sample ones.
  const scenes = api.posts()
    .filter((p) => !!p.media)
    .map((p, i) => ({ p, c: api.character(p.charId), i }))
    .filter((x): x is { p: typeof x.p; c: Character; i: number } => !!x.c)
    .sort((a, b) => Number(!!b.c.mint) - Number(!!a.c.mint) || a.i - b.i)
    .slice(0, 6);

  const rail = (
    <>
      <RailCard title="Worlds 世界">
        {api.characters().map((c) => (
          <Link key={c.id} to={`/c/${c.id}`} className="row" style={{ minHeight: 32, fontSize: 13 }}>
            {c.worldJp && <span className="kj">{c.worldJp}</span>}<span className="mu">{c.world || "Unnamed world"}</span>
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
      <Head title="Explore" jp="探索" />
      <div className="col" style={{ padding: "12px 16px", borderBottom: "1px solid var(--bd)" }}>
        <label className="search">
          <Icon name="search" size={15} />
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search characters" placeholder="Search characters, tickers, worlds" />
        </label>
        <div className="row wrap ex-pills">
          {(Object.keys(filters) as FilterKey[]).map((k) => (
            <button key={k} className={`pill${f === k ? " on" : ""}`} aria-pressed={f === k} onClick={() => setF(k)}>{filters[k].label}</button>
          ))}
        </div>
      </div>
      {f === "all" && !needle && scenes.length > 0 && (
        <section className="ex-scenes" aria-label="Latest scenes">
          <div className="ex-head"><span>Latest scenes <span className="kj mu">映像</span></span><Link to="/" className="more">All on Home<Icon name="next" size={15} /></Link></div>
          <div className="ex-reel">
            {scenes.map(({ p, c }) => {
              const b = beatOf(p.beat);
              return (
                <div key={p.id} className="ex-clip">
                  <Scene c={c} mediaId={p.media} lines={p.lines} shots={p.shots} tl={p.title ? `${p.title.jp} ${p.title.en}` : b ? `${b.jp} ${b.en}` : undefined} br={`${p.length ?? "0:10"} · audio`} />
                  <Link to={`/c/${c.id}`} className="row" style={{ gap: 6, fontSize: 13 }}>
                    <span style={{ fontWeight: 700 }}>{c.name}</span>
                    {c.mint && <span className="num lime" style={{ fontSize: 12, fontWeight: 700 }}>${c.ticker}</span>}
                    {p.ep !== undefined && <span className="mu right">EP {p.ep}</span>}
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}
      {list.length === 0 && (
        <p className="mu" style={{ padding: 32, textAlign: "center" }}>
          {f === "live" ? "No coins have launched yet." : "No characters match. Try another filter."}
        </p>
      )}
      <div className="grid">
        {list.map((c) => {
          const posts = api.postsFor(c.id).length;
          return (
            <Link key={c.id} to={`/c/${c.id}`} className="card char-card">
              <Still c={c} tl={[c.world, c.worldJp].filter(Boolean).join(" ") || undefined} br={`${posts} ${posts === 1 ? "post" : "posts"}`} ratio="16 / 10" />
              <div className="row" style={{ gap: 6 }}>
                <span style={{ fontWeight: 700 }}>{c.name}</span><Tick />
                <span className="right">{c.mint ? <span className="num lime" style={{ fontSize: 12, fontWeight: 700 }}>${c.ticker}</span> : <Sample />}</span>
              </div>
              <span className="mu" style={{ fontSize: 13, lineHeight: 1.5 }}>{c.line}</span>
            </Link>
          );
        })}
      </div>
    </Shell>
  );
}
