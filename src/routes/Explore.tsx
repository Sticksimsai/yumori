import { useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { api, beatOf, epTag, media, type Character } from "../lib/data";
import { Avatar, Icon, RailCard, Shell, Tick } from "../components/ui";
import { PostCard, Scene } from "../components/media";
import { Follow } from "../components/house";
import { Paged } from "../components/paged";
import { useKept } from "../lib/kept";

const filters = {
  all: { label: "All", test: () => true },
  live: { label: "Live coins", test: (c: Character) => !!c.mint },
  fresh: { label: "New", test: (c: Character) => !!c.isNew },
  cross: { label: "Crossovers", test: (c: Character) => api.postsFor(c.id).some((p) => p.charId !== c.id || (p.feat?.length ?? 0) > 0) },
} satisfies Record<string, { label: string; test: (c: Character) => boolean }>;
type FilterKey = keyof typeof filters;

export default function Explore() {
  const [f, setF] = useKept<FilterKey>("tab", "all");
  const [q, setQ] = useKept<string>("q", useLocation().state?.q ?? "");
  const needle = q.trim().toLowerCase();
  const list = api.characters()
    .filter(filters[f].test)
    .filter((c) => !needle || `${c.name} ${c.ticker ?? ""} ${c.world} ${c.worldJp} ${c.line}`.toLowerCase().includes(needle));

  const said = needle.length > 1 ? api.posts().filter((p) => `${p.text} ${p.title?.en ?? ""}`.toLowerCase().includes(needle)) : [];
  // The newest pictures of each character, for the strip under their name.
  const art = (id: string) => [...new Set(api.posts().filter((p) => p.charId === id && !p.page).map((p) => (p.media ? media(p.media).poster : p.image)).filter((x): x is string => !!x))].slice(0, 3);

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
      <RailCard title="Worlds">
        {worlds.map(([world, , cast]) => (
          <button key={world} className="ex-world" onClick={() => { setF("all"); setQ(world); window.scrollTo(0, 0); }}>
            <span><b>{world}</b><small>{cast.length} {cast.length === 1 ? "character" : "characters"}</small></span>
            <span className="ex-world-cast">{cast.slice(0, 4).map((c) => <Avatar key={c.id} c={c} size={30} />)}</span>
          </button>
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
      <div className="ex-top">
        <h1 className="sr">Explore</h1>
        <label className="rail-s">
          <Icon name="search" size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search characters, tickers, worlds and posts" placeholder="Search characters, worlds, posts" />
          {q && <button type="button" onClick={() => setQ("")} aria-label="Clear search">×</button>}
        </label>
        <div className="tabs" role="tablist">
          {(Object.keys(filters) as FilterKey[]).map((k) => (
            <button key={k} role="tab" aria-selected={f === k} className={`tab${f === k ? " on" : ""}`} onClick={() => setF(k)}>{filters[k].label}</button>
          ))}
        </div>
      </div>
      {f === "all" && !needle && scenes.length > 0 && (
        <section className="ex-scenes" aria-label="Latest scenes">
          <div className="ex-head"><h2>Latest scenes</h2><span className="ex-nav"><button onClick={() => slide(-1)} aria-label="Earlier scenes"><Icon name="next" size={16} /></button><button onClick={() => slide(1)} aria-label="More scenes"><Icon name="next" size={16} /></button></span></div>
          <div className="ex-reel" ref={reel}>
            {scenes.map(({ p, c }) => {
              const b = beatOf(p.beat);
              return (
                <div key={p.id} className="ex-clip">
                  <Scene c={c} mediaId={p.media} lines={p.lines} shots={p.shots} tl={p.title ? `${p.title.jp} ${p.title.en}` : b ? `${b.jp} ${b.en}` : undefined} br={`${p.length ?? "0:10"} · audio`} />
                  <Link to={`/c/${c.id}`} className="row" style={{ gap: 6, fontSize: 13 }}>
                    <span style={{ fontWeight: 700 }}>{c.name}</span>
                    {c.mint && <span className="num lime" style={{ fontSize: 12, fontWeight: 700 }}>${c.ticker}</span>}
                    {p.ep !== undefined && <span className="mu right">{epTag(p.ep)}</span>}
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}
      {list.length === 0 && said.length === 0 && (
        <p className="mu" style={{ padding: 32, textAlign: "center" }}>
          {needle ? `Nothing found for "${q.trim()}".` : f === "live" ? "No coins have launched yet." : "No one here yet. Try another tab."}
        </p>
      )}
      {list.length > 0 && <h2 className="ex-h">Characters</h2>}
      {list.map((c) => {
        const pics = art(c.id);
        return (
          <article key={c.id} className="pr">
            <Link to={`/c/${c.id}`} tabIndex={-1} aria-hidden="true"><Avatar c={c} size={48} /></Link>
            <div className="pr-b">
              <div className="pr-h">
                <Link to={`/c/${c.id}`}><b>{c.name}<Tick /></b><small>@{c.id}{c.mint && ` · $${c.ticker}`}</small></Link>
                <Follow id={c.id} name={c.name} />
              </div>
              <p>{c.line}</p>
              {pics.length > 0 && <Link to={`/c/${c.id}`} className={`pr-p n${pics.length}`} tabIndex={-1} aria-hidden="true">{pics.map((x) => <img key={x} src={x} alt="" loading="lazy" />)}</Link>}
            </div>
          </article>
        );
      })}
      {said.length > 0 && <><h2 className="ex-h">Posts</h2><Paged id={`ex-${needle}`} items={said}>{(p) => <PostCard key={p.id} p={p} />}</Paged></>}
    </Shell>
  );
}
