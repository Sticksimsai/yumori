// Yume, the house: the box at the top of the feed where a series starts, the row of series, and the side column's parts.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useRemote } from "../lib/remote";
import { api, media } from "../lib/data";
import { toggle, useMine } from "../lib/follow";
import { seasonsOf } from "../lib/seasons";
import { Avatar } from "./ui";
import { Crane } from "./crane";

/** What was typed so far: the page is drawn afresh whenever new posts arrive, and a half-written line must survive that. */
let typed = "";

/** Write a line and it opens in the right place: a character on the launch page, a scene in the studio. */
export function Composer() {
  const studio = useRemote().config?.studio, go = useNavigate();
  const [kind, setKind] = useState<"character" | "scene">("character"), [text, setText] = useState(typed);
  const scene = kind === "scene" && studio;
  const send = () => { if (!text.trim()) return; typed = ""; go(scene ? "/studio" : "/launch", { state: { say: text.trim() } }); };
  return (
    <form className="cmp" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <span className="cmp-av" aria-hidden="true"><Crane size={24} /></span>
      <div className="cmp-b">
        <textarea value={text} maxLength={400} rows={text.length > 60 ? 4 : 2} onChange={(e) => setText((typed = e.target.value))} aria-label={scene ? "Describe a scene" : "Describe a character"}
          placeholder={scene ? "What happens in the scene?" : "Who's your anime about?"} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); } }} />
        <div className="cmp-f">
          {studio ? <div className="cmp-k" role="group" aria-label="What to make">
            {(["character", "scene"] as const).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{k === "character" ? "Character" : "Scene"}</button>)}
          </div> : <span className="cmp-h">Describe them and we'll draw three looks.</span>}
          <button className="btn" disabled={!text.trim()}>{scene ? "Direct it" : "Draw them"}</button>
        </div>
      </div>
    </form>
  );
}

/** One card per series: its newest picture. Opens the season to watch when there is one, otherwise the character. */
export function SeriesRow() {
  const posts = api.posts();
  const list = api.characters().map((c) => {
    const p = posts.find((x) => x.charId === c.id && x.beat !== "flashback" && (x.media || (x.image && !x.page)));
    const s = seasonsOf(c.id).pop();
    return { c, src: p?.media ? media(p.media).poster : p?.image ?? media(c.id).poster, to: s ? `/watch/${c.id}?s=${s.no}` : `/c/${c.id}`, note: s ? `Season ${s.no}${s.style ? ` · ${s.style.name}` : ""}` : c.world };
  });
  return (
    <section className="srs" aria-label="Series">
      {list.map(({ c, src, to, note }) => (
        <Link key={c.id} to={to} className="srs-c"><img src={src} alt="" loading="lazy" /><Avatar c={c} size={34} /><span><b>{c.name}</b><small>{note}</small></span></Link>
      ))}
    </section>
  );
}

/** Every season of one series, newest first: its own picture, title, look and kind of story. */
export function SeasonRow({ id }: { id: string }) {
  const list = seasonsOf(id).reverse();
  if (list.length < 2) return null;
  const pic = (s: (typeof list)[number]) => s.cover ?? s.items.map((p) => (p.media ? media(p.media).poster : p.page ? undefined : p.image)).find(Boolean) ?? media(id).poster;
  return (
    <section className="sea-row" aria-label="Seasons">
      {list.map((s) => (
        <Link key={s.no} to={`/watch/${id}?s=${s.no}`} className="sea">
          <img src={pic(s)} alt="" loading="lazy" />
          <span className="sea-t"><small>Season {s.no}</small><b>{s.title?.en ?? `Season ${s.no}`}</b>{s.style && <i>{s.style.genre} · {s.style.name}</i>}</span>
        </Link>
      ))}
    </section>
  );
}

/** Follow, on or off. */
export function Follow({ id, name, white }: { id: string; name: string; white?: boolean }) {
  const on = useMine("follows").includes(id);
  return <button className={`btn${on ? " ghost fl-on" : white ? " white" : ""}`} aria-pressed={on} aria-label={`${on ? "Following" : "Follow"} ${name}`} onClick={() => toggle("follows", id)}><span>{on ? "Following" : "Follow"}</span></button>;
}

/** Series this visitor doesn't follow yet. The list holds still while they follow from it. */
export function WhoToFollow({ not }: { not?: string }) {
  const follows = useMine("follows"), [first] = useState(follows);
  const all = api.characters(), list = [...all.filter((c) => c.ticker), ...all.filter((c) => !c.ticker)].filter((c) => c.id !== not && !first.includes(c.id)).slice(0, 5);
  if (!list.length) return null;
  return (
    <section className="rail-card">
      <h2>Who to follow</h2>
      {list.map((c) => (
          <div key={c.id} className="wtf">
            <Link to={`/c/${c.id}`}><Avatar c={c} size={40} /><span><b>{c.name}</b><small>{c.ticker ? `$${c.ticker}` : `@${c.id}`}</small></span></Link>
            <Follow id={c.id} name={c.name} />
          </div>
      ))}
      <Link to="/explore" className="rail-more">Show more</Link>
    </section>
  );
}
