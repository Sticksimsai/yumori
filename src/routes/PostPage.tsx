import { Link, useParams } from "react-router-dom";
import { api, epTag, type Post } from "../lib/data";
import { useRemote } from "../lib/remote";
import { Head, Shell } from "../components/ui";
import { PostCard } from "../components/media";
import { seasonsOf } from "../lib/seasons";
import { HomeRail } from "./Home";

/** One post on its own: what a shared link opens. */
export default function PostPage() {
  const { id = "" } = useParams(), { fresh } = useRemote();
  const p = api.posts().find((x) => x.id === id), c = p && api.character(p.charId);
  if (!p || !c) return (
    <Shell rail={<HomeRail />}>
      <Head title={fresh ? "Post not found" : "Opening the post…"} back />
      <p className="mu" style={{ padding: 32, textAlign: "center" }}>{fresh ? <>This post isn't here any more. <Link to="/" className="tl">See what's airing</Link></> : "One moment…"}</p>
    </Shell>
  );
  const parent = p.replyTo ? api.posts().find((x) => x.id === p.replyTo) : undefined;
  const replies = api.posts().filter((x) => x.replyTo === p.id).reverse();
  const season = seasonsOf(c.id).find((s) => s.items.some((x) => x.id === p.id));
  const near = api.posts().filter((x: Post) => x.charId === c.id && x.id !== p.id && !x.replyTo).slice(0, 4);
  return (
    <Shell rail={<HomeRail />}>
      <Head title={p.title?.en ?? `${c.name}${p.ep ? `, ${epTag(p.ep)}` : ""}`} back />
      {parent && <PostCard p={parent} />}
      <PostCard p={p} />
      {season && season.items.length > 1 && <Link className="pp-watch" to={`/watch/${c.id}?s=${season.no}&p=${p.id}`}><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor" /></svg><span>Watch season {season.no} from here</span><span className="mu">{season.items.length} episodes</span></Link>}
      {replies.map((x) => <PostCard key={x.id} p={x} />)}
      {near.length > 0 && <><h2 className="post-more">More from {c.name}</h2>{near.map((x) => <PostCard key={x.id} p={x} />)}<p style={{ padding: 16 }}><Link className="tl" to={`/c/${c.id}`}>Open {c.name}'s page</Link></p></>}
    </Shell>
  );
}
