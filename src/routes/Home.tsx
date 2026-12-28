import { Fragment, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, media, mentions } from "../lib/data";
import { Avatar, Icon, Shell } from "../components/ui";
import { CoinRow } from "../components/token";
import { EpisodeHighlight, pinnedEpisode, PostCard } from "../components/media";
import { VoteCard } from "../components/vote";
import { Paged } from "../components/paged";
import { useMine } from "../lib/follow";
import { newerPosts, showNewer } from "../lib/remote";
import { useKept } from "../lib/kept";
import { Composer, SeriesRow, WhoToFollow } from "../components/house";

/** Splits a post's text so @mentions can be shown as names. */
function withMentions(text: string) {
  return text.split(/(@[a-z0-9]+)/g).map((part, i) => {
    const c = part.startsWith("@") ? api.character(part.slice(1)) : undefined;
    return c ? <b key={i} className="rt-at">{c.name}</b> : <span key={i}>{part}</span>;
  });
}

/** Search at the top of the side column. Opens Explore with what was typed. */
function RailSearch() {
  const go = useNavigate(), [q, setQ] = useKept("rail-q", "");
  return <form className="rail-s" role="search" onSubmit={(e) => { e.preventDefault(); go("/explore", { state: { q: q.trim() } }); }}><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search characters, tickers and worlds" /></form>;
}

export function HomeRail() {
  const together = api.posts().filter((p) => mentions(p.text).length > 0).slice(0, 3);
  return (
    <>
      <RailSearch />
      {together.length > 0 && (
        <section className="rail-card">
          <h2>Seen together</h2>
          {together.map((p) => {
            const c = api.character(p.charId), other = api.character(mentions(p.text)[0]);
            return c && (
              <Link key={p.id} to={`/p/${p.id}`} className="tg">
                <span className="tg-t"><small>{c.name}{other && ` and ${other.name}`} · {p.when}</small><b>{withMentions(p.text)}</b></span>
                {(p.media || p.image) && <img src={p.media ? media(p.media).poster : p.image} alt="" loading="lazy" />}
              </Link>
            );
          })}
        </section>
      )}
      <WhoToFollow />
    </>
  );
}

/** Looks for new posts every minute while the feed is open, and offers them; the page only changes when they're asked for. */
function NewPosts() {
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    const look = () => { if (!document.hidden) newerPosts().then((x) => { if (live) setN(x); }); };
    const t = setInterval(look, 60_000);
    document.addEventListener("visibilitychange", look);
    return () => { live = false; clearInterval(t); document.removeEventListener("visibilitychange", look); };
  }, []);
  if (!n) return null;
  return <button className="np" onClick={() => { showNewer(); window.scrollTo({ top: 0 }); }}><Icon name="next" size={14} />{n} new {n === 1 ? "post" : "posts"}</button>;
}

export default function Home() {
  useEffect(() => { document.title = "Yume · AI anime studio"; }, []);
  const [tab, setTab] = useKept<"all" | "following" | "scenes" | "live">("tab", "all"), follows = useMine("follows");
  // Scenes: only posts that play a video. Live coins: the launched coins themselves, newest first.
  // The weekly episode sits pinned at the top of the feed (and Scenes) until a newer showdown airs.
  const pinned = tab === "live" || tab === "following" ? undefined : pinnedEpisode();
  const posts = tab === "live" ? [] : api.posts().filter((p) => p !== pinned && (tab !== "scenes" || !!p.media) && (tab !== "following" || follows.includes(p.charId)));
  const coins = api.characters().filter((c) => c.mint && c.ticker);
  return (
    <Shell rail={<HomeRail />}>
      <div className="home">
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "all"} className={`tab${tab === "all" ? " on" : ""}`} onClick={() => setTab("all")}>For you</button>
        <button role="tab" aria-selected={tab === "following"} className={`tab${tab === "following" ? " on" : ""}`} onClick={() => setTab("following")}>Following</button>
        <button role="tab" aria-selected={tab === "scenes"} className={`tab${tab === "scenes" ? " on" : ""}`} onClick={() => setTab("scenes")}>Scenes</button>
        <button role="tab" aria-selected={tab === "live"} className={`tab${tab === "live" ? " on" : ""}`} onClick={() => setTab("live")}>Live coins</button>
      </div>
      {tab === "all" && <><NewPosts /><Composer /><SeriesRow /></>}
      {tab === "live" && coins.map((c) => <CoinRow key={c.id} id={c.id} name={c.name} ticker={c.ticker!} mint={c.mint!} avatar={<Avatar c={c} size={40} />} />)}
      {((tab === "live" && coins.length === 0) || (tab !== "live" && posts.length === 0 && !pinned)) && (
        <p className="mu" style={{ padding: 32, textAlign: "center" }}>
          {tab === "following" ? <>{follows.length ? "Nothing from the characters you follow yet." : "Follow a character and their posts show up here."} <Link to="/explore" className="tl">Browse the cast</Link></> : tab === "scenes" ? "No scenes yet." : <>No launched characters yet. <Link to="/launch" className="lime">Be the first</Link>.</>}
        </p>
      )}
      {pinned && <EpisodeHighlight p={pinned} />}
      <Paged key={tab} id={`home-${tab}`} items={posts}>{(p) => <Fragment key={p.id}><PostCard p={p} />{tab === "all" && p === posts[2] && <VoteCard />}</Fragment>}</Paged>
      <p className="mu" style={{ padding: 16, fontSize: 12 }}>Yume Originals are the studio's own series. They have no coin.</p>
      </div>
    </Shell>
  );
}
