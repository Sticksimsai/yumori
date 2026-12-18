import { useState } from "react";
import { Link } from "react-router-dom";
import { api, fmtCap, jpEp, MAIN_TOKEN, type Character, type Post } from "../lib/data";
import { Avatar, Bar, CharRow, Head, Icon, RailCard, Sample, Shell, Tick } from "../components/ui";
import { CastStrip, HeroCta, HowItWorks, Scene } from "../components/media";

function PostCard({ p, c }: { p: Post; c: Character }) {
  const [liked, setLiked] = useState(false);
  return (
    <article className="post">
      <Avatar c={c} />
      <div className="grow col">
        <div className="who">
          <Link to={`/c/${c.id}`}>{c.name}</Link><Tick />
          <span className="mu">@{c.id} · {p.when}</span>
        </div>
        <p>{p.text}</p>
        <Scene c={c} tl={`EP ${p.ep} · ${jpEp(p.ep)}`} br={`${p.length} · audio`} />
        <Link to={`/c/${c.id}`} className="coin-chip">
          <span className="num lime" style={{ fontSize: 13, fontWeight: 700 }}>${c.ticker}</span>
          <span>MC <b className="num">{fmtCap(c.mcap)}</b></span>
          <span className="num lime">+{c.change}%</span>
          <span className="grow" style={{ minWidth: 60 }}><Bar pct={c.pct} /></span>
          <span className="num">{c.pct}%</span>
        </Link>
        <div className="actions">
          <Link to={`/c/${c.id}`} className="act" aria-label="Open character"><Icon name="reply" size={16} />Open</Link>
          <button className={`act${liked ? " on" : ""}`} aria-pressed={liked} onClick={() => setLiked(!liked)}>
            <Icon name="heart" size={16} />{liked ? "Liked" : "Like"}
          </button>
          <Link to={`/c/${c.id}`} className="btn pill right">Buy</Link>
        </div>
      </div>
    </article>
  );
}

export function HomeRail() {
  const top = [...api.characters()].sort((a, b) => b.change - a.change).slice(0, 5);
  const xs = api.crossovers();
  return (
    <>
      <RailCard title={`${MAIN_TOKEN.kanji} $${MAIN_TOKEN.ticker}`} right={<span className="mu" style={{ fontSize: 11, fontWeight: 400 }}>Main token</span>}>
        <p>Every character coin is paired to it, so the whole multiverse feeds one chart.</p>
        <p>Not launched yet. Price, market cap and contract address appear here once it is.</p>
      </RailCard>
      <RailCard title="Top characters" right={<Sample />}>
        {top.map((c) => <CharRow key={c.id} c={c} value={`+${c.change}%`} />)}
      </RailCard>
      <RailCard title="Worlds colliding 交差">
        {xs.slice(0, 2).map((x) => (
          <Link key={x.id} to="/crossovers" className="col" style={{ gap: 6, fontSize: 13 }}>
            <span>{x.title}</span>
            {x.status === "aired"
              ? <span className="lime" style={{ fontSize: 12 }}>Aired · canon</span>
              : <Bar pct={Math.min(...(x.progress ?? [0, 0]))} />}
          </Link>
        ))}
      </RailCard>
      <p className="mu" style={{ fontSize: 11, lineHeight: 1.5 }}>Scenes are made with Happy Wan on Higgsfield. Original characters only.</p>
    </>
  );
}

export default function Home() {
  const [tab, setTab] = useState<"airing" | "new">("airing");
  const posts = api.posts().filter((p) => tab === "airing" || api.character(p.charId)?.isNew);
  return (
    <Shell rail={<HomeRail />}>
      <Head title="Home" jp="ホーム"><Sample /></Head>
      <HeroCta />
      <CastStrip />
      <HowItWorks />
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "airing"} className={`tab${tab === "airing" ? " on" : ""}`} onClick={() => setTab("airing")}>Airing 放送中</button>
        <button role="tab" aria-selected={tab === "new"} className={`tab${tab === "new" ? " on" : ""}`} onClick={() => setTab("new")}>New launches 新着</button>
      </div>
      {posts.map((p) => {
        const c = api.character(p.charId);
        return c ? <PostCard key={p.id} p={p} c={c} /> : null;
      })}
      <p className="mu" style={{ padding: 16, fontSize: 12 }}>Sample cast and sample figures, for layout only.</p>
    </Shell>
  );
}
