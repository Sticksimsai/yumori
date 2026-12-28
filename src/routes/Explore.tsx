import { useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api, beatOf, type Character } from "../lib/data";
import { Avatar, Head, Icon, RailCard, Sample, Shell, Tick } from "../components/ui";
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
  const [q, setQ] = useState<string>(useLocation().state?.q ?? "");
  const needle = q.trim().toLowerCase();
  const list = api.characters()
    .filter(filters[f].test)
    .filter((c) => !needle || `${c.name} ${c.ticker ?? ""} ${c.world} ${c.worldJp} ${c.line}`.toLowerCase().includes(needle));

  // Newest clips first; launched coins' clips ahead of the Originals' sample ones.
  const scenes = api.posts()
    .filter((p) => !!p.media)
    .map((p, i) => ({ p, c: api.character(p.charId), i }))
    .filter((x): x is { p: typeof x.p; c: Character; i: number } => !!x.c)
    .sort((a, b) => Number(!!b.c.mint) - Number(!!a.c.mint) || a.i - b.i)
    .slice(0, 10);

  // Characters who share a world are listed together under it.
  const worlds: [string, string, Character[]][] = [];
  for (const c of api.characters()) {
    const name = c.world || "Unnamed world", at = worlds.find((w) => w[0] === name);
    if (at) at[2].push(c); else worlds.push([name, c.worldJp, [c]]);
  }
  const reel = useRef<HTMLDivElement>(null), slide = (d: number) => reel.current?.scrollBy({ left: d * reel.current.clientWidth * 0.9, behavior: "smooth" });

  const rail = (
    <>
      <RailCard title="Worlds 世界">
        {worlds.map(([world, jp, cast]) => (
          <div key={world} className="ex-world">
            <span>{jp && <span className="kj">{jp} </span>}{world}</span>
            <span className="ex-world-cast">{cast.map((c) => <Link key={c.id} to={`/c/${c.id}`} aria-label={c.name} title={c.name}><Avatar c={c} size={30} /></Link>)}</span>
          </div>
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
          <div className="ex-head"><span>Latest scenes <span className="kj mu">映像</span></span><span className="ex-nav"><button onClick={() => slide(-1)} aria-label="Earlier scenes"><Icon name="next" size={16} /></button><button onClick={() => slide(1)} aria-label="More scenes"><Icon name="next" size={16} /></button></span></div>
          <div className="ex-reel" ref={reel}>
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
              <span className="mu" style={{ fontSize: 13, lineHeight: 1.5 }}><span className="char-line">{c.line}</span></span>
            </Link>
          );
        })}
      </div>
    </Shell>
  );
}
