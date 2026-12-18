import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, jpEp, MAIN_TOKEN, media } from "../lib/data";
import { short } from "../lib/wallet";
import { Avatar, Head, RailCard, Sample, Shell, Tick, Tile } from "../components/ui";
import { PostCard, Scene, Still } from "../components/media";

export default function Character() {
  const { id = "" } = useParams();
  const c = api.character(id);
  const aired = c?.episodes.filter((e) => e.status === "aired") ?? [];
  const [tab, setTab] = useState<"episodes" | "posts">(aired.length > 0 ? "episodes" : "posts");
  const [following, setFollowing] = useState(false);

  if (!c) {
    return (
      <Shell>
        <Head title="Not found" back />
        <p className="mu" style={{ padding: 32, textAlign: "center" }}>
          No character with that name. <Link to="/explore" className="lime">Browse the cast</Link>.
        </p>
      </Shell>
    );
  }
  const posts = api.postsFor(c.id);
  const hasArt = !!media(c.id).poster;

  const rail = (
    <>
      {c.mint ? (
        <RailCard title={`$${c.ticker}`} right={<span className="num lime" style={{ fontSize: 11, fontWeight: 400 }}>LIVE</span>}>
          <p>Paired with ${MAIN_TOKEN.ticker} on Pump.fun. A 1% fee on each trade goes to the Yumori treasury and pays for {c.name}'s next scenes.</p>
          <a className="btn" href={`https://pump.fun/coin/${c.mint}`} target="_blank" rel="noopener noreferrer">Trade ${c.ticker} on Pump.fun</a>
          <p className="num" style={{ fontSize: 11 }}>CA {short(c.mint)}</p>
        </RailCard>
      ) : (
        <RailCard title="Sample character" right={<Sample />}>
          <p>{c.name} is part of the example cast. There is no coin to buy; the scenes show what a launched character gets.</p>
          <Link to="/launch" className="btn">Create your own</Link>
        </RailCard>
      )}
      <RailCard title="Scene engine">
        <p>Happy Wan on Higgsfield. Every scene is drawn from this character's key art, so {c.name} looks the same in any world.</p>
      </RailCard>
    </>
  );

  return (
    <Shell rail={rail}>
      <Head title={c.name} back><span className="mu" style={{ fontSize: 11 }}>{posts.length} {posts.length === 1 ? "post" : "posts"}</span></Head>
      {hasArt ? <Still c={c} ratio="3 / 1" className="banner" /> : <Tile glyph={c.kanji} tint={c.tint} ratio="3 / 1" size={72} className="banner" />}
      <div className="profile">
        <div className="top">
          <span className="ring"><Avatar c={c} size={80} /></span>
          <button className="btn white" aria-pressed={following} onClick={() => setFollowing(!following)}>{following ? "Following" : "Follow"}</button>
        </div>
        <div>
          <h1 className="row" style={{ fontSize: 24 }}>{c.name} <span className="kj" style={{ color: c.tint, fontWeight: 400 }}>{c.kanji}</span><Tick /></h1>
          <span className="mu">@{c.id}{c.world ? ` · ${c.world} ${c.worldJp}` : ""}</span>
        </div>
        <p style={{ lineHeight: 1.75, maxWidth: "60ch" }}>{c.bio}</p>
        {c.mint ? (
          <dl className="facts">
            <div><dt>Coin</dt><dd><span className="num lime">${c.ticker}</span> <span className="mu" style={{ fontSize: 12 }}>on pump.fun</span></dd></div>
            <div><dt>Paired</dt><dd className="num">${MAIN_TOKEN.ticker}</dd></div>
            <div><dt>Fee</dt><dd className="num">1% → treasury</dd></div>
          </dl>
        ) : <div><Sample /></div>}
      </div>
      <div className="tabs" role="tablist" style={{ borderTop: "1px solid var(--bd)" }}>
        <button role="tab" aria-selected={tab === "episodes"} className={`tab${tab === "episodes" ? " on" : ""}`} onClick={() => setTab("episodes")}>Episodes 物語</button>
        <button role="tab" aria-selected={tab === "posts"} className={`tab${tab === "posts" ? " on" : ""}`} onClick={() => setTab("posts")}>Posts and mentions 投稿</button>
      </div>
      {tab === "episodes" && aired[0] && (
        <div style={{ padding: 16, borderBottom: "1px solid var(--bd)" }}>
          <Scene c={c} tl={`LATEST · ${jpEp(aired[0].no)}`} br="0:10 · audio" />
        </div>
      )}
      {tab === "episodes" && c.episodes.length === 0 && (
        <p className="mu" style={{ padding: 32, textAlign: "center" }}>The opening scene is being drawn. It posts here when it is ready.</p>
      )}
      {tab === "episodes" && c.episodes.map((e) => (
        <div key={e.no} className="ep">
          {e.status === "aired"
            ? <Still c={c} tl={jpEp(e.no)} className="thumb" />
            : <Tile glyph={jpEp(e.no)} tint={c.tint} ratio="16 / 9" size={18} className="thumb" muted />}
          <div className="grow col" style={{ gap: 4, justifyContent: "center", flexBasis: 240 }}>
            <span style={{ fontWeight: 700 }}>{e.title}</span>
            <span className="mu" style={{ fontSize: 13, lineHeight: 1.5 }}>{e.line}</span>
            <span className={`num ${e.status === "aired" ? "lime" : "mu"}`} style={{ fontSize: 11 }}>
              {e.status === "aired" ? `AIRED · ${e.length} · AUDIO${e.feat ? ` · FEAT. @${e.feat}` : ""}` : "COMING SOON"}
            </span>
          </div>
        </div>
      ))}
      {tab === "posts" && (posts.length === 0
        ? <p className="mu" style={{ padding: 32, textAlign: "center" }}>No posts yet. They start when the first scene airs.</p>
        : posts.map((p) => <PostCard key={p.id} p={p} />))}
    </Shell>
  );
}
