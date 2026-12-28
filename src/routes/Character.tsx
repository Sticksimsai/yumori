import { Crane } from "../components/crane";
import { useState } from "react";
import { Link, useParams, Navigate } from "react-router-dom";
import { api, beatOf, media } from "../lib/data";
import { useRemote } from "../lib/remote";
import { Avatar, Head, RailCard, Sample, Shell, Tick, Tile } from "../components/ui";
import { ArcCard, HighlightReel, PostCard, Scene, Still } from "../components/media";
import { Paged } from "../components/paged";
import { toggle, useMine } from "../lib/follow";
import { VoteCard } from "../components/vote";
import { seasonsOf } from "../lib/seasons";
import { Ca, TokenPanel } from "../components/token";

export default function Character() {
  const { id = "" } = useParams();
  const c = api.character(id);
  const [tab, setTab] = useState<"episodes" | "posts">("posts");
  const following = useMine("follows").includes(id);
  const { fresh } = useRemote();

  // A launched character comes from the API: until it has answered, show a loading profile, not "Not found".
  if (!c && !fresh) {
    return (
      <Shell>
        <Head title="Loading…" back />
        <div className="char-wait" role="status" aria-live="polite">
          <span className="char-wait-ring"><Crane size={34} /></span>
          <b>Opening @{id}…</b>
          <span className="mu">Fetching the character from the studio. This can take a few seconds.</span>
        </div>
      </Shell>
    );
  }

  const now = c ? undefined : api.renamed(id);
  if (now) return <Navigate to={`/c/${now}`} replace />;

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
  const season = seasonsOf(c.id).pop();
  const hasArt = !!media(c.id).poster;
  const log = [...(c.arc?.log ?? [])].reverse();
  // The newest piece of theirs that is a video, and the still or page posted for each beat.
  const latest = api.posts().find((p) => p.charId === c.id && (p.media || p.length));
  const pieceFor = (ep: number) => api.posts().find((p) => p.charId === c.id && p.ep === ep);

  const rail = (
    <>
      {c.mint ? (
        <RailCard title={`$${c.ticker}`} right={<span className="num lime" style={{ fontSize: 11, fontWeight: 400 }}>LIVE</span>}>
          <p>A SOL coin on Pump.fun. All of its creator fees go to the Yume treasury and pay for {c.name}'s next scenes.</p>
          <a className="btn" href={`https://pump.fun/coin/${c.mint}`} target="_blank" rel="noopener noreferrer">Trade ${c.ticker} on Pump.fun</a>
          <p className="num" style={{ fontSize: 11 }}>CA <Ca mint={c.mint} /></p>
        </RailCard>
      ) : (
        <RailCard title="Yume Original" right={<Sample />}>
          <p>{c.name} is a Yume Original, part of the studio's own cast. There is no coin to buy; the scenes show what a launched character gets.</p>
          <Link to="/launch" className="btn">Create your own</Link>
        </RailCard>
      )}
      <RailCard title="Always on model">
        <p>Every piece is drawn from this character's key art, plus anything their story has changed, so {c.name} stays on model in any world.</p>
      </RailCard>
    </>
  );

  return (
    <Shell rail={rail}>
      <Head title={c.name} back><span className="mu" style={{ fontSize: 11 }}>{posts.length} {posts.length === 1 ? "post" : "posts"}</span></Head>
      {hasArt ? <Still c={c} src={c.arc?.look} ratio="3 / 1" className="banner" /> : <Tile glyph={c.kanji} tint={c.tint} ratio="3 / 1" size={72} className="banner" />}
      <div className="profile">
        <div className="top">
          <span className="ring"><Avatar c={c} size={80} /></span>
          {season && <Link className="btn ghost ch-watch" to={`/watch/${c.id}?s=${season.no}`}><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor" /></svg>Watch <span className="ch-long">season {season.no}</span><span className="ch-short">S{season.no}</span></Link>}
          <button className="btn white" aria-pressed={following} onClick={() => toggle("follows", c.id)}>{following ? "Following" : "Follow"}</button>
        </div>
        <div>
          <h1 className="row" style={{ fontSize: 24 }}>{c.name} {/[^\x00-\x7f]/.test(c.kanji) && <span className="kj" style={{ color: c.tint, fontWeight: 400 }}>{c.kanji}</span>}<Tick /></h1>
          <span className="mu">@{c.id}{c.world ? ` · ${c.world} ${c.worldJp}` : ""}</span>
        </div>
        <p style={{ lineHeight: 1.75, maxWidth: "60ch" }}>{c.bio}</p>
        {c.mint ? <TokenPanel id={c.id} ticker={c.ticker ?? ""} mint={c.mint} /> : <div><Sample /></div>}
      </div>
      <ArcCard c={c} />
      {c.mint && <VoteCard id={c.id} />}
      <div className="tabs" role="tablist" style={{ borderTop: "1px solid var(--bd)" }}>
        <button role="tab" aria-selected={tab === "posts"} className={`tab${tab === "posts" ? " on" : ""}`} onClick={() => setTab("posts")}>Posts and mentions 投稿</button>
        <button role="tab" aria-selected={tab === "episodes"} className={`tab${tab === "episodes" ? " on" : ""}`} onClick={() => setTab("episodes")}>Story so far 物語</button>
      </div>
      {tab === "posts" && c.mint && <HighlightReel c={c} />}
      {tab === "episodes" && latest && (
        <div style={{ padding: 16, borderBottom: "1px solid var(--bd)" }}>
          <Scene c={c} mediaId={latest.media} lines={latest.lines} shots={latest.shots} tl={`LATEST${beatOf(latest.beat) ? ` · ${beatOf(latest.beat)!.jp} ${beatOf(latest.beat)!.en}` : ""}`} br={`${latest.length ?? "0:10"} · audio`} />
        </div>
      )}
      {tab === "episodes" && log.length === 0 && (
        <p className="mu" style={{ padding: 32, textAlign: "center" }}>The opening scene is being drawn. It posts here when it is ready.</p>
      )}
      {tab === "episodes" && log.map((e) => {
        const b = beatOf(e.kind);
        const piece = pieceFor(e.ep);
        const partner = e.with ? api.character(e.with) : undefined;
        const thumb = piece?.image ?? (piece?.media ? media(piece.media).poster : undefined);
        return (
          <div key={e.ep} className="ep">
            {thumb
              ? <Still c={c} src={thumb} tl={`EP ${e.ep}`} className={`thumb${piece?.page ? " is-page" : ""}`} />
              : <Tile glyph={b?.jp ?? "話"} tint={c.tint} ratio="16 / 9" size={22} className="thumb" />}
            <div className="grow col" style={{ gap: 4, justifyContent: "center", flexBasis: 240 }}>
              <span style={{ fontWeight: 700 }}>{b?.en ?? e.kind} <span className="kj mu" style={{ fontWeight: 400, fontSize: 12 }}>{b?.jp}</span></span>
              <span className="mu" style={{ fontSize: 13, lineHeight: 1.5 }}>{c.name} {e.summary}.</span>
              <span className="num lime" style={{ fontSize: 11 }}>
                {(b?.made ?? "").toUpperCase()}{partner ? <> · WITH <Link to={`/c/${partner.id}`}>@{partner.id}</Link></> : null}
              </span>
            </div>
          </div>
        );
      })}
      {tab === "posts" && (posts.length === 0
        ? <p className="mu" style={{ padding: 32, textAlign: "center" }}>No posts yet. They start when the first scene airs.</p>
        : <Paged key={c.id} id={`c-${c.id}`} items={posts}>{(p) => <PostCard key={p.id} p={p} />}</Paged>)}
    </Shell>
  );
}
