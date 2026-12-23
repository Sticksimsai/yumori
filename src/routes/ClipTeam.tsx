import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Head, Shell } from "../components/ui";
import { api } from "../lib/data";
import { ApiError } from "../lib/remote";
import { clipsApi, signedIn, type Team, type TeamClip } from "../lib/clips";
import { connectWallet, short, signAndSend } from "../lib/wallet";
import { count, day, money, Spark, STATES } from "./Clip";
import "../clip.css";

const said = (e: unknown) => (e instanceof ApiError ? e.detail ?? e.message : e instanceof Error ? e.message : "Something went wrong.");
const VERDICT = { clean: "Looks real", check: "Check this", likely_bots: "Likely bots" } as const;

export default function ClipTeam() {
  const [t, setT] = useState<Team | null>(null), [err, setErr] = useState(""), [busy, setBusy] = useState(""), [show, setShow] = useState<"review" | "watching" | "all">("review"), [again, setAgain] = useState("");
  useEffect(() => { let on = true; const load = () => clipsApi.team().then((x) => on && setT(x), (e) => on && setErr(said(e))); if (signedIn()) load(); const i = setInterval(load, 60_000); return () => { on = false; clearInterval(i); }; }, []);
  const act = async (id: string, f: () => Promise<Team>) => { setBusy(id); setErr(""); try { setT(await f()); } catch (e) { setErr(said(e)); } finally { setBusy(""); } };
  const pay = (id: string, retry = false) => act(id, async () => {
    const payer = await connectWallet("Connect the wallet that pays clippers. You'll see the transfer before you sign.");
    let r;
    try { r = await clipsApi.pay(id, payer, retry); } catch (e) { if (e instanceof ApiError && e.code === "maybe_sent") setAgain(id); throw e; }
    const [sig] = await signAndSend([r.transaction]);
    setAgain("");
    return clipsApi.paid(id, sig);
  });
  if (!t) return <Shell wide><Head title="Clip team" back /><div className="clip"><p className="clip-empty">{err || (signedIn() ? "Loading…" : "")} {!signedIn() && <>Sign in with the studio's X account on the <Link className="lime" to="/clip">Clip page</Link> first.</>}</p></div></Shell>;
  const list = t.clips.filter((c) => show === "all" || c.state === show).sort((a, b) => b.score - a.score);
  const names = (id: string) => api.character(id)?.name ?? id;
  const setup = [["X sign-in", t.ready.signIn], ["Reading X posts", t.ready.x], ["Saved to the database", t.ready.saved], ["Payouts", t.ready.payouts], ["Open to clippers", t.open]] as const;
  return (
    <Shell wide>
      <Head title="Clip team" jp="運営"><Link className="btn ghost pill" to="/clip">Clipper view</Link></Head>
      <div className="clip">
        <ul className="clip-setup">{setup.map(([l, ok]) => <li key={l} className={ok ? "ok" : ""}>{ok ? "✓" : "–"} {l}</li>)}<li>X reads today {money(t.xSpend.today)} of {money(t.xSpend.cap)}</li><li>{t.clippers} {t.clippers === 1 ? "clipper" : "clippers"}</li></ul>
        {err && <p className="clip-err" role="alert">{err}</p>}
        <div className="clip-sums">
          <div><b className="num">{t.clips.filter((c) => c.state === "review").length}</b><span>To review</span></div>
          <div><b className="num">{t.clips.filter((c) => c.state === "watching").length}</b><span>Counting views</span></div>
          <div><b className="num">{count(t.clips.reduce((n, c) => n + c.verified, 0))}</b><span>Counted views</span></div>
          <div><b className="num">{money(t.payouts.filter((x) => x.state !== "paid").reduce((n, x) => n + x.usd, 0))}</b><span>To pay out</span></div>
        </div>
        <section>
          <h3>Clips</h3>
          <div className="cx-seg clip-filter">{(["review", "watching", "all"] as const).map((k) => <button key={k} className={show === k ? "on" : ""} aria-pressed={show === k} onClick={() => setShow(k)}>{k === "review" ? "To review" : k === "watching" ? "Counting" : "All"} {k === "all" ? t.clips.length : t.clips.filter((c) => c.state === k).length}</button>)}</div>
          {!list.length && <p className="clip-empty">{show === "review" ? "Nothing to review. Clips land here after their 7-day count." : "No clips here yet."}</p>}
          <div className="clip-cards">{list.map((c) => <Card key={c.id} c={c} name={names(c.series)} busy={busy === c.id} onReview={(d, n) => act(c.id, () => clipsApi.review(c.id, d, n))} onBan={(v) => act(c.id, () => clipsApi.ban(c.clipper.id, v))} />)}</div>
        </section>
        <section>
          <h3>Weeks</h3>
          <div className="clip-scroll"><table className="clip-table"><thead><tr><th>Week of</th><th>Pot</th><th>Split</th><th>Clips</th><th>Left to do</th><th /></tr></thead><tbody>
            {t.weeks.map((w) => <tr key={w.week}><td>{day(Date.parse(w.week))}</td><td className="num">{money(w.pot)}</td><td>{Object.entries(w.shares).map(([k, v]) => `${names(k)} ${Math.round(v * 100)}%`).join(", ")}</td><td className="num">{w.clips}</td>
              <td>{w.closed ? `Closed, ${money(w.closed.paidUsd)} to pay` : w.watching + w.toReview ? `${w.watching} counting, ${w.toReview} to review` : w.approved ? "Ready" : "None"}</td>
              <td>{w.canClose && <button className="btn pill" disabled={busy === w.week} onClick={() => act(w.week, () => clipsApi.close(w.week))}>Close week and work out payouts</button>}</td></tr>)}
          </tbody></table></div>
        </section>
        <section>
          <h3>Payouts</h3>
          {!t.payouts.length ? <p className="clip-empty">Payouts appear here when you close a week.</p> : <div className="clip-scroll"><table className="clip-table"><thead><tr><th>Clipper</th><th>Wallet</th><th>Amount</th><th>Status</th><th /></tr></thead><tbody>
            {t.payouts.map((p) => <tr key={p.id}><td>@{p.clipper?.username}<small>{p.clips.length} {p.clips.length === 1 ? "clip" : "clips"}, week of {day(Date.parse(p.week))}</small></td><td className="num">{p.wallet ? short(p.wallet) : "None yet"}</td><td className="num">{money(p.usd)}</td>
              <td>{p.state === "paid" ? <a className="tl" href={`https://solscan.io/tx/${p.sig}`} target="_blank" rel="noopener noreferrer">Paid</a> : p.state === "sending" ? "Opened, not confirmed" : "To pay"}</td>
              <td>{p.state !== "paid" && (p.sig ? <button className="btn pill" disabled={busy === p.id} onClick={() => act(p.id, () => clipsApi.paid(p.id))}>Check again</button>
                : again === p.id ? <button className="btn pill" disabled={busy === p.id} onClick={() => pay(p.id, true)}>I checked, it wasn't sent. Pay again</button>
                : <button className="btn pill" disabled={busy === p.id || !p.wallet} onClick={() => pay(p.id)}>{busy === p.id ? "Check your wallet…" : `Pay ${money(p.usd)} USDC`}</button>)}</td></tr>)}
          </tbody></table></div>}
        </section>
        <section><h3>Traction in the last 7 days</h3><ul className="clip-pays">{Object.entries(t.traction).map(([k, v]) => <li key={k}><span>{names(k)}</span><b className="num">{count(v)}</b><span className="mu">{t.pace[k] < 0.99 ? `New pieces ${Math.round((1 / t.pace[k] - 1) * 100)}% more often` : t.pace[k] > 1.01 ? `New pieces ${Math.round((1 - 1 / t.pace[k]) * 100)}% less often` : "Normal pace"}</span></li>)}</ul></section>
      </div>
    </Shell>
  );
}

function Card({ c, name, busy, onReview, onBan }: { c: TeamClip; name: string; busy: boolean; onReview: (d: "approve" | "reject", note?: string) => void; onBan: (v: boolean) => void }) {
  const [note, setNote] = useState("");
  const open = ["watching", "review", "approved"].includes(c.state);
  return (
    <article className={`clip-card v-${c.verdict}`}>
      <header><a className="tl" href={c.url} target="_blank" rel="noopener noreferrer">@{c.clipper.x?.username}, {name}, {c.seconds}s</a><span className="clip-verdict">{VERDICT[c.verdict]} <b className="num">{c.score}</b></span></header>
      <p className="clip-text">{c.text}</p>
      <div className="clip-nums"><span><b className="num">{count(c.views)}</b> views</span><span><b className="num">{count(c.verified)}</b> counted</span><span><b className="num">{count(c.likes)}</b> likes</span><span><b className="num">{count(c.reposts)}</b> reposts</span><span><b className="num">{count(c.replies)}</b> replies</span><Spark v={c.trend} /></div>
      {c.flags.length > 0 && <ul className="clip-flags">{c.flags.map((f) => <li key={f.id}>{f.text}{f.id === "same_file" && c.twin && <> (<a className="tl" href={c.twin} target="_blank" rel="noopener noreferrer">the first one</a>)</>}</li>)}</ul>}
      <p className="clip-note">{STATES[c.state]}{c.reason ? `: ${c.reason}` : ""}. Worth {money(c.estimateUsd)} before the pot is shared.{c.user ? ` ${count(c.user.followers)} followers.` : ""}{c.clipper.strikes ? ` ${c.clipper.strikes} rejected before.` : ""}</p>
      {open && <div className="clip-act">
        <input className="input" placeholder="Reason, shown to the clipper" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} aria-label="Reason for rejecting" />
        <button className="btn ghost" disabled={busy || !note.trim()} onClick={() => onReview("reject", note)}>Reject</button>
        {c.state === "review" && <button className="btn" disabled={busy} onClick={() => onReview("approve")}>Approve</button>}
      </div>}
      <button className="tl" disabled={busy} onClick={() => onBan(!c.clipper.banned)}>{c.clipper.banned ? "Unban this clipper" : "Ban this clipper"}</button>
    </article>
  );
}
