import { useState } from "react";
import { Link } from "react-router-dom";
import { api, mentions } from "../lib/data";
import { useRemote } from "../lib/remote";
import { Avatar, Head, Icon, Shell } from "../components/ui";
import { CoinRow } from "../components/token";
import { EpisodeHighlight, pinnedEpisode, PostCard } from "../components/media";
import { VoteCard } from "../components/vote";
import { Paged } from "../components/paged";
import { useMine } from "../lib/follow";
import { Divisions, Highlights, StudioHero } from "../components/house";

/** Splits a post's text so @mentions can be shown as names. */
function withMentions(text: string) {
  return text.split(/(@[a-z0-9]+)/g).map((part, i) => {
    const c = part.startsWith("@") ? api.character(part.slice(1)) : undefined;
    return c ? <b key={i} className="rt-at">{c.name}</b> : <span key={i}>{part}</span>;
  });
}

export function HomeRail() {
  const { config } = useRemote();
  const live = !!config?.launch.live;
  const all = api.characters();
  const onChain = all.filter((c) => c.ticker).slice(0, 6);
  const originals = all.filter((c) => !c.ticker).slice(0, onChain.length > 3 ? 2 : 4);
  const together = api.posts().filter((p) => mentions(p.text).length > 0).slice(0, 3);
  return (
    <>
      <section className="rt-debut">
        <img src="/studio/scenes/reveal.jpg" alt="" aria-hidden="true" />
        <div className="rt-debut-body">
          <span className={`rt-pill${live ? " on" : ""}`}><i />{live ? "Open now" : "Opening soon"}</span>
          <h2>Debut a character <span className="kj">デビュー</span></h2>
          <p>Launch your character as its own coin on Pump.fun. Its creator fees pay for every new episode.</p>
          {live ? <Link to="/launch" className="btn rt-btn"><Icon name="plus" size={14} />Create a character</Link> : <span className="btn ghost rt-btn" aria-disabled="true">Coming soon</span>}
        </div>
      </section>

      <section className="rail-card rt-slate">
        <h2>The slate <span className="kj mu">制作中</span></h2>
        {onChain.length > 0 && <span className="rt-label">On chain</span>}
        {onChain.map((c) => (
          <Link key={c.id} to={`/c/${c.id}`} className="rt-row">
            <Avatar c={c} size={36} />
            <span className="grow col" style={{ gap: 1 }}><b>{c.name}</b><span className="mu">{c.world}</span></span>
            <span className="rt-tick num">${c.ticker}</span>
          </Link>
        ))}
        <span className="rt-label">Yumori Originals</span>
        {originals.map((c) => (
          <Link key={c.id} to={`/c/${c.id}`} className="rt-row">
            <Avatar c={c} size={36} />
            <span className="grow col" style={{ gap: 1 }}><b>{c.name}</b><span className="mu">{c.world}</span></span>
            <span className="rt-go" aria-hidden="true">→</span>
          </Link>
        ))}
        <Link to="/explore" className="rt-more">See every series →</Link>
      </section>

      {together.length > 0 && (
        <section className="rail-card rt-together">
          <h2>Seen together <span className="kj mu">交差</span></h2>
          {together.map((p) => {
            const c = api.character(p.charId);
            const other = api.character(mentions(p.text)[0]);
            return c && (
              <Link key={p.id} to={`/c/${c.id}`} className="rt-msg">
                <span className="rt-pair" aria-hidden="true"><Avatar c={c} size={28} />{other && <Avatar c={other} size={28} />}</span>
                <span className="col grow" style={{ gap: 4, minWidth: 0 }}>
                  <span className="rt-who"><b>{c.name}</b>{other && <span className="mu"> with {other.name}</span>}<span className="mu"> · {p.when}</span></span>
                  <span className="rt-text">{withMentions(p.text)}</span>
                </span>
              </Link>
            );
          })}
        </section>
      )}
      <p className="mu" style={{ fontSize: 11, lineHeight: 1.5 }}>Made by Yumori Studios. Original characters only.</p>
    </>
  );
}

export default function Home() {
  const [tab, setTab] = useState<"all" | "following" | "scenes" | "live">("all"), follows = useMine("follows");
  // Scenes: only posts that play a video. Live coins: the launched coins themselves, newest first.
  // The weekly episode sits pinned at the top of the feed (and Scenes) until a newer showdown airs.
  const pinned = tab === "live" || tab === "following" ? undefined : pinnedEpisode();
  const posts = tab === "live" ? [] : api.posts().filter((p) => p !== pinned && (tab !== "scenes" || !!p.media) && (tab !== "following" || follows.includes(p.charId)));
  const coins = api.characters().filter((c) => c.mint && c.ticker);
  return (
    <Shell rail={<HomeRail />}>
      <Head title="夢森 Yumori" jp="Anime Studio · アニメスタジオ" />
      <div className="home">
      <StudioHero />
      <Divisions />
      <Highlights />
      <VoteCard />
      <header className="hs-h hs-feed-h"><span className="kj">放送中</span><h3>Now airing</h3><p>Episodes, manga pages and posts from every series, as they air.</p></header>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "all"} className={`tab${tab === "all" ? " on" : ""}`} onClick={() => setTab("all")}>Feed <span className="kj">放送中</span></button>
        <button role="tab" aria-selected={tab === "following"} className={`tab${tab === "following" ? " on" : ""}`} onClick={() => setTab("following")}>Following <span className="kj">推し</span></button>
        <button role="tab" aria-selected={tab === "scenes"} className={`tab${tab === "scenes" ? " on" : ""}`} onClick={() => setTab("scenes")}>Scenes <span className="kj">映像</span></button>
        <button role="tab" aria-selected={tab === "live"} className={`tab${tab === "live" ? " on" : ""}`} onClick={() => setTab("live")}>Live coins <span className="kj">新着</span></button>
      </div>
      {tab === "live" && coins.map((c) => <CoinRow key={c.id} id={c.id} name={c.name} ticker={c.ticker!} mint={c.mint!} avatar={<Avatar c={c} size={40} />} />)}
      {((tab === "live" && coins.length === 0) || (tab !== "live" && posts.length === 0 && !pinned)) && (
        <p className="mu" style={{ padding: 32, textAlign: "center" }}>
          {tab === "following" ? <>{follows.length ? "Nothing from the characters you follow yet." : "Follow a character and their posts show up here."} <Link to="/explore" className="tl">Browse the cast</Link></> : tab === "scenes" ? "No scenes yet." : <>No launched characters yet. <Link to="/launch" className="lime">Be the first</Link>.</>}
        </p>
      )}
      {pinned && <EpisodeHighlight p={pinned} />}
      <Paged key={tab} id={`home-${tab}`} items={posts}>{(p) => <PostCard key={p.id} p={p} />}</Paged>
      <p className="mu" style={{ padding: 16, fontSize: 12 }}>Yumori Originals are the studio's own series. They have no coin.</p>
      </div>
    </Shell>
  );
}
