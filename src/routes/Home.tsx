import { useState } from "react";
import { Link } from "react-router-dom";
import { api, mentions, MAIN_TOKEN } from "../lib/data";
import { CharRow, Head, RailCard, Sample, Shell } from "../components/ui";
import { CastStrip, HeroCta, HowItWorks, PostCard } from "../components/media";

export function HomeRail() {
  const top = [...api.characters()].sort((a, b) => b.change - a.change).slice(0, 5);
  const together = api.posts().filter((p) => mentions(p.text).length > 0).slice(0, 3);
  return (
    <>
      <RailCard title={`${MAIN_TOKEN.kanji} $${MAIN_TOKEN.ticker}`} right={<span className="mu" style={{ fontSize: 11, fontWeight: 400 }}>Main token</span>}>
        <p>Every character coin is paired to it, so the whole multiverse feeds one chart.</p>
        <p>Not launched yet. Price, market cap and contract address appear here once it is.</p>
      </RailCard>
      <RailCard title="Top characters" right={<Sample />}>
        {top.map((c) => <CharRow key={c.id} c={c} value={`+${c.change}%`} />)}
      </RailCard>
      <RailCard title="Seen together 交差">
        {together.map((p) => {
          const c = api.character(p.charId);
          return c && (
            <Link key={p.id} to={`/c/${c.id}`} className="col" style={{ gap: 2, fontSize: 13 }}>
              <span><b>{c.name}</b> <span className="mu">· {p.when}</span></span>
              <span className="mu" style={{ lineHeight: 1.45 }}>{p.text}</span>
            </Link>
          );
        })}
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
      {posts.map((p) => <PostCard key={p.id} p={p} />)}
      <p className="mu" style={{ padding: 16, fontSize: 12 }}>Sample cast and sample figures, for layout only.</p>
    </Shell>
  );
}
