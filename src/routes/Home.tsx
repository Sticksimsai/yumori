import { useState } from "react";
import { Link } from "react-router-dom";
import { api, mentions, MAIN_TOKEN } from "../lib/data";
import { useRemote } from "../lib/remote";
import { Avatar, CharRow, Head, RailCard, Sample, Shell } from "../components/ui";
import { CoinRow } from "../components/token";
import { EpisodeHighlight, HowItWorks, pinnedEpisode, PostCard } from "../components/media";
import { Divisions, Highlights, StudioHero } from "../components/house";

export function HomeRail() {
  const { config } = useRemote();
  const live = config?.launch.live ? config.launch : null;
  const cast = api.characters().slice(0, 6);
  const together = api.posts().filter((p) => mentions(p.text).length > 0).slice(0, 3);
  return (
    <>
      <RailCard title={`${MAIN_TOKEN.kanji} Launchpad`} right={<span className={live ? "num lime" : "mu"} style={{ fontSize: 11, fontWeight: 400 }}>{live ? "OPEN" : "SOON"}</span>}>
        <p>New series launch every day. Each character launches as its own coin on Pump.fun, in SOL; all its creator fees go to the treasury and pay for its episodes.</p>
        {live?.live
          ? <p><Link className="lime" to="/launch">Create a character</Link> · launches are open.</p>
          : <p>Launches open soon.</p>}
      </RailCard>
      <RailCard title="The slate 制作中" right={<Sample />}>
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
      <p className="mu" style={{ fontSize: 11, lineHeight: 1.5 }}>Made in Yumori Studio with Higgsfield. Original characters only.</p>
    </>
  );
}

export default function Home() {
  const [tab, setTab] = useState<"all" | "scenes" | "live">("all");
  // Scenes: only posts that play a video. Live coins: the launched coins themselves, newest first.
  // The weekly episode sits pinned at the top of the feed (and Scenes) until a newer showdown airs.
  const pinned = tab === "live" ? undefined : pinnedEpisode();
  const posts = tab === "live" ? [] : api.posts().filter((p) => p !== pinned && (tab !== "scenes" || !!p.media));
  const coins = api.characters().filter((c) => c.mint && c.ticker);
  return (
    <Shell rail={<HomeRail />}>
      <Head title="Yumori Studios" jp="夢森スタジオ" />
      <div className="home">
      <StudioHero />
      <Highlights />
      <Divisions />
      <HowItWorks />
      <header className="hs-h hs-feed-h"><span className="kj">放送中</span><h3>Now airing</h3><p>Episodes, manga pages and posts from every series, as they air.</p></header>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "all"} className={`tab${tab === "all" ? " on" : ""}`} onClick={() => setTab("all")}>Feed 放送中</button>
        <button role="tab" aria-selected={tab === "scenes"} className={`tab${tab === "scenes" ? " on" : ""}`} onClick={() => setTab("scenes")}>Scenes 映像</button>
        <button role="tab" aria-selected={tab === "live"} className={`tab${tab === "live" ? " on" : ""}`} onClick={() => setTab("live")}>Live coins 新着</button>
      </div>
      {tab === "live" && coins.map((c) => <CoinRow key={c.id} id={c.id} name={c.name} ticker={c.ticker!} mint={c.mint!} avatar={<Avatar c={c} size={40} />} />)}
      {((tab === "live" && coins.length === 0) || (tab !== "live" && posts.length === 0 && !pinned)) && (
        <p className="mu" style={{ padding: 32, textAlign: "center" }}>
          {tab === "scenes" ? "No scenes yet." : <>No launched characters yet. <Link to="/launch" className="lime">Be the first</Link>.</>}
        </p>
      )}
      {pinned && <EpisodeHighlight p={pinned} />}
      {posts.map((p) => <PostCard key={p.id} p={p} />)}
      <p className="mu" style={{ padding: 16, fontSize: 12 }}>Yumori Originals are the studio's own series. They have no coin.</p>
      </div>
    </Shell>
  );
}
