import { Fragment } from "react";
import { Crane } from "../components/crane";
import { Link, useParams, Navigate } from "react-router-dom";
import { api, beatOf, epTag, media } from "../lib/data";
import { useRemote } from "../lib/remote";
import { Avatar, Head, Icon, RailCard, Shell, Tick, Tile } from "../components/ui";
import { ArcCard, HighlightReel, PostCard, Still } from "../components/media";
import { Paged } from "../components/paged";
import { useKept } from "../lib/kept";
import { Follow, SeasonRow, WhoToFollow } from "../components/house";
import { clipOf, seasonsOf } from "../lib/seasons";
import { VoteCard } from "../components/vote";
import { Ca, CoinLine, TokenPanel } from "../components/token";

export default function Character() {
  const { id = "" } = useParams();
  const c = api.character(id);
  const [tab, setTab] = useKept<"posts" | "scenes" | "story" | "coin">("tab", "posts");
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
  const scenes = api.posts().filter((p) => p.charId === c.id && clipOf(p));
  // The still or page posted for each beat.
  const pieceFor = (ep: number) => api.posts().find((p) => p.charId === c.id && p.ep === ep) ?? api.posts().find((p) => p.feat?.includes(c.id) && p.beat === c.arc?.log?.find((e) => e.ep === ep)?.kind);

  const rail = (
    <>
      {c.mint ? (
        <RailCard title={`$${c.ticker}`} right={<span className="num lime" style={{ fontSize: 11, fontWeight: 400 }}>LIVE</span>}>
          <p>A SOL coin on Pump.fun. All of its creator fees go to the Yume treasury and pay for {c.name}'s next scenes.</p>
          <a className="btn" href={`https://pump.fun/coin/${c.mint}`} target="_blank" rel="noopener noreferrer">Trade ${c.ticker} on Pump.fun</a>
          <p className="num" style={{ fontSize: 11 }}>CA <Ca mint={c.mint} /></p>
        </RailCard>
      ) : (
        <RailCard title="Yume Original">
          <p>{c.name} is a Yume Original, part of the studio's own cast. There is no coin to buy; the scenes show what a launched character gets.</p>
          <Link to="/launch" className="btn">Create your own</Link>
        </RailCard>
      )}
      <WhoToFollow not={c.id} />
    </>
  );

  return (
    <Shell rail={rail}>
      <Head title={c.name} back><span className="mu" style={{ fontSize: 13 }}>{posts.length} {posts.length === 1 ? "post" : "posts"}</span></Head>
      {hasArt ? <Still c={c} src={c.arc?.look} ratio="3 / 1" className="banner" /> : <Tile glyph={c.kanji} tint={c.tint} ratio="3 / 1" size={72} className="banner" />}
      <div className="profile">
        <div className="top">
          <span className="ring"><Avatar c={c} size={124} /></span>
          {c.mint && <a className="btn ghost" href={`https://pump.fun/coin/${c.mint}`} target="_blank" rel="noopener noreferrer">Trade</a>}
          <Follow id={c.id} name={c.name} white />
        </div>
        <div>
          <h1 className="row">{c.name}<Tick /></h1>
          <span className="mu">@{c.id}</span>
        </div>
        <p>{c.bio}</p>
        <div className="pf-meta">
          {c.world && <span><Icon name="search" size={16} /><Link to="/explore" state={{ q: c.world }}>{c.world}</Link></span>}
          {season && <span><Icon name="film" size={16} /><Link to={`/watch/${c.id}?s=${season.no}`}>Watch season {season.no}</Link></span>}
          {!c.mint && <span>Yume Original, no coin</span>}
        </div>
        {c.mint && <CoinLine id={c.id} ticker={c.ticker ?? ""} mint={c.mint} />}
      </div>
      <div className="tabs pf-tabs" role="tablist">
        {([["posts", "Posts"], ["scenes", "Scenes"], ["story", "Story"], ...(c.mint ? [["coin", "Coin"]] : [])] as [typeof tab, string][]).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`tab${tab === k ? " on" : ""}`} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      {tab !== "coin" && <SeasonRow id={c.id} />}
      {tab === "posts" && c.mint && <HighlightReel c={c} />}
      {tab === "coin" && c.mint && <><TokenPanel id={c.id} ticker={c.ticker ?? ""} mint={c.mint} /><VoteCard id={c.id} /></>}
      {tab === "scenes" && (scenes.length === 0
        ? <p className="mu" style={{ padding: 32, textAlign: "center" }}>No scenes yet. The first one posts here when it's drawn.</p>
        : <div className="sg">{scenes.map((p) => <Link key={p.id} to={`/p/${p.id}`} aria-label={p.title?.en ?? p.text}><img src={clipOf(p)?.poster || p.image || media(c.id).poster} alt="" loading="lazy" /><span><b>{p.title?.en ?? beatOf(p.beat)?.en ?? "Scene"}</b><small>{p.length ?? "0:10"}</small></span></Link>)}</div>)}
      {tab === "story" && <ArcCard c={c} />}
      {tab === "story" && log.length === 0 && (
        <p className="mu" style={{ padding: 32, textAlign: "center" }}>The opening scene is being drawn. It posts here when it is ready.</p>
      )}
      {tab === "story" && log.map((e) => {
        const b = beatOf(e.kind);
        const piece = pieceFor(e.ep);
        const partner = e.with ? api.character(e.with) : undefined;
        const thumb = piece?.image ?? (piece?.media ? media(piece.media).poster : undefined);
        return (
          <div key={e.ep} className="ep">
            {thumb
              ? <Still c={c} src={thumb} tl={epTag(e.ep)} className={`thumb${piece?.page ? " is-page" : ""}`} />
              : <Tile glyph={b?.jp ?? "話"} tint={c.tint} ratio="16 / 9" size={22} className="thumb" />}
            <div className="grow col" style={{ gap: 4, justifyContent: "center", flexBasis: 240 }}>
              <span style={{ fontWeight: 700 }}>{b?.en ?? e.kind} <span className="kj mu" style={{ fontWeight: 400, fontSize: 12 }}>{b?.jp}</span></span>
              <span className="mu" style={{ fontSize: 13, lineHeight: 1.5 }}>{c.name} {e.summary.replace(new RegExp(`^${c.name}\\s+`), "").replace(/\.$/, "")}.</span>
              <span className="num lime" style={{ fontSize: 11 }}>
                {(b?.made ?? "").toUpperCase()}{partner ? <> · WITH <Link to={`/c/${partner.id}`}>@{partner.id}</Link></> : null}
              </span>
            </div>
          </div>
        );
      })}
      {tab === "posts" && (posts.length === 0
        ? <p className="mu" style={{ padding: 32, textAlign: "center" }}>No posts yet. They start when the first scene airs.</p>
        : <Paged key={c.id} id={`c-${c.id}`} items={posts}>{(p) => <Fragment key={p.id}><PostCard p={p} />{c.mint && p === posts[2] && <VoteCard id={c.id} />}</Fragment>}</Paged>)}
    </Shell>
  );
}
