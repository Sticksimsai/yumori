import { useState } from "react";
import { Link } from "react-router-dom";
import { api, mentions, MAIN_TOKEN } from "../lib/data";
import { useRemote } from "../lib/remote";
import { short } from "../lib/wallet";
import { CharRow, Head, RailCard, Sample, Shell } from "../components/ui";
import { CastStrip, HeroCta, HowItWorks, PostCard } from "../components/media";

export function HomeRail() {
  const { config } = useRemote();
  const live = config?.launch.live ? config.launch : null;
  const cast = api.characters().slice(0, 6);
  const together = api.posts().filter((p) => mentions(p.text).length > 0).slice(0, 3);
  return (
    <>
      <RailCard title={`${MAIN_TOKEN.kanji} $${MAIN_TOKEN.ticker}`} right={<span className={live ? "num lime" : "mu"} style={{ fontSize: 11, fontWeight: 400 }}>{live ? "LIVE" : "Main token"}</span>}>
        <p>Every character coin is paired to it. A 1% fee on each trade goes to the treasury, which pays for the scenes.</p>
        {live?.mint
          ? <p>CA <a className="num lime" href={`https://pump.fun/coin/${live.mint}`} target="_blank" rel="noopener noreferrer">{short(live.mint)}</a> · launches are open.</p>
          : <p>Not live yet. Launches open the moment its contract address is set.</p>}
      </RailCard>
      <RailCard title="Cast" right={<Sample />}>
        {cast.map((c) => <CharRow key={c.id} c={c} />)}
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
  const [tab, setTab] = useState<"all" | "scenes" | "live">("all");
  const posts = api.posts().filter((p) => {
    if (tab === "scenes") return !!p.media || p.ep !== undefined;
    if (tab === "live") return !!api.character(p.charId)?.mint;
    return true;
  });
  return (
    <Shell rail={<HomeRail />}>
      <Head title="Home" jp="ホーム" />
      <HeroCta />
      <CastStrip />
      <HowItWorks />
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "all"} className={`tab${tab === "all" ? " on" : ""}`} onClick={() => setTab("all")}>Feed 放送中</button>
        <button role="tab" aria-selected={tab === "scenes"} className={`tab${tab === "scenes" ? " on" : ""}`} onClick={() => setTab("scenes")}>Scenes 映像</button>
        <button role="tab" aria-selected={tab === "live"} className={`tab${tab === "live" ? " on" : ""}`} onClick={() => setTab("live")}>Live coins 新着</button>
      </div>
      {posts.length === 0 && (
        <p className="mu" style={{ padding: 32, textAlign: "center" }}>
          No launched characters yet. <Link to="/launch" className="lime">Be the first</Link>.
        </p>
      )}
      {posts.map((p) => <PostCard key={p.id} p={p} />)}
      <p className="mu" style={{ padding: 16, fontSize: 12 }}>Posts marked Yumori Originals are the studio's own cast. They have no coin.</p>
    </Shell>
  );
}
