import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { api, media, type Character } from "../lib/data";
import { castVote, loadVotes, useFans, type Ballot } from "../lib/fans";
import { Avatar } from "./ui";

const fmt = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(/\.0$/, "")}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n));

/** The vote on the next grand showdown: one character's ballot, or a choice of all of them. */
export function VoteCard({ id }: { id?: string }) {
  const { me, votes } = useFans();
  const [at, setAt] = useState<string | null>(null), [busy, setBusy] = useState<string | null>(null), [err, setErr] = useState<string | null>(null), [all, setAll] = useState(false);
  useEffect(() => { loadVotes(); }, []);
  const list = (votes?.ballots ?? []).filter((b) => api.character(b.id) && (!id || b.id === id));
  const b: Ballot | undefined = list.find((x) => x.id === at) ?? list[0], c = b && api.character(b.id);
  if (!votes || !b || !c) return null;
  const mine = me?.votes[b.key], won = b.winner ? api.character(b.winner) : undefined, villain = c.id === "alonsum";
  const options = b.options.map((o) => ({ ...o, c: api.character(o.id) })).filter((o): o is typeof o & { c: Character } => !!o.c).sort((x, y) => y.votes - x.votes);
  const shown = all || b.closed ? options : options.slice(0, 6);
  const pick = async (o: string) => { setErr(null); setBusy(o); try { await castVote(b.id, o); } catch (e) { setErr(e instanceof Error && !/cancelled/i.test(e.message) ? e.message : null); } finally { setBusy(null); } };
  return (
    <section className="vt" aria-labelledby={`vt-${id ?? "all"}`} style={{ "--t": c.tint } as CSSProperties}>
      <div className="vt-top">
        <img src={c.arc?.look ?? media(c.id).poster} alt="" aria-hidden="true" loading="lazy" />
        <div className="vt-copy">
          <span className="vt-k">Holder vote <span className="kj">投票</span></span>
          <h3 id={`vt-${id ?? "all"}`}>{won ? <>{won.name} fights {villain ? "against" : "beside"} {c.name}</> : villain ? <>Who takes on {c.name}?</> : <>Who fights beside {c.name}?</>}</h3>
          <p>{won ? "The votes are in. The grand showdown is being made." : <>The winner joins the season {b.season} grand showdown. {b.left > 0 ? `${b.left} ${b.left === 1 ? "episode" : "episodes"} to go, then voting closes.` : "It's the very next episode."}</>}</p>
        </div>
      </div>
      {!id && list.length > 1 && <div className="vt-who" role="group" aria-label="Whose showdown">{list.map((x) => { const k = api.character(x.id)!; return <button key={x.id} className={`pill${x === b ? " on" : ""}`} aria-pressed={x === b} onClick={() => { setAt(x.id); setErr(null); setAll(false); }}><Avatar c={k} size={22} />{k.name}</button>; })}</div>}
      <div className="vt-list">
        {shown.map((o) => { const pct = b.total ? (o.votes / b.total) * 100 : 0, chose = mine?.pick === o.id; return (
          <button key={o.id} className={`vt-o${chose ? " on" : ""}${b.winner === o.id ? " won" : ""}`} disabled={!!b.closed || !!busy} aria-pressed={chose} onClick={() => pick(o.id)}>
            <i style={{ width: `${pct}%` }} /><Avatar c={o.c} size={36} /><span className="col" style={{ gap: 0, minWidth: 0 }}><b>{o.c.name}</b><small>{busy === o.id ? "Counting your coins…" : chose ? "Your vote" : o.id === b.usual && !b.total ? "Closest ally" : `${fmt(o.votes)} votes`}</small></span><em className="num">{Math.round(pct)}%</em>
          </button>); })}
      </div>
      {!all && options.length > 6 && !b.closed && <button className="more" onClick={() => setAll(true)}>Show all {options.length}</button>}
      {err && <p className="vt-err" role="alert">{err}</p>}
      <p className="vt-rule">{b.voters ? `${b.voters} ${b.voters === 1 ? "holder has" : "holders have"} voted. ` : "No votes yet. "}Each ${c.ticker} in your wallet is one vote: {fmt(votes.min)} to take part, {fmt(votes.cap)} at most. Coins are counted again when voting closes. {!b.closed && <>Your wallet signs a message; nothing is spent. </>}{!id && <Link className="tl" to={`/c/${c.id}`}>See {c.name}</Link>}</p>
    </section>
  );
}
