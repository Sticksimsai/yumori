import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { alertsOnHere, canAlert, needsHomeScreen, setAlerts, signIn, useFans } from "../lib/fans";
import { markSeen, seenAt, useMine } from "../lib/follow";
import { newsFor } from "../lib/news";
import { api, beatOf, media } from "../lib/data";
import { clipOf } from "../lib/seasons";
import { short } from "../lib/wallet";
import { API } from "../lib/remote";
import { Avatar, Head, Icon, Shell } from "../components/ui";
import { HomeRail } from "./Home";

/** New episodes from the characters someone follows, and where to have them sent. */
export default function Alerts() {
  const follows = useMine("follows"), { me } = useFans();
  const [since] = useState(seenAt), [here, setHere] = useState(false), [busy, setBusy] = useState<string | null>(null), [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (follows.length) markSeen(); alertsOnHere().then(setHere); }, []);
  const on = here && !!me?.alerts, news = newsFor(follows).slice(0, 40), cast = follows.map((id) => api.character(id)).filter((c) => !!c);
  const act = async (k: string, f: () => Promise<unknown>) => { setErr(null); setBusy(k); try { await f(); setHere(await alertsOnHere()); } catch (e) { if (!(e instanceof Error && /cancelled/i.test(e.message))) setErr(e instanceof Error ? e.message : "That didn't work. Try again."); } finally { setBusy(null); } };
  return (
    <Shell rail={<HomeRail />}>
      <Head title="Alerts" jp="通知" />
      <section className="al-set">
        <div className="al-row">
          <span className="al-ic"><Icon name="wallet" size={18} /></span>
          <div className="grow"><b>{me ? "Follows saved to your wallet" : "Save your follows to your wallet"}</b><p>{me ? `Signed in as ${short(me.wallet)}. They're there on any device you sign in on.` : "Sign one message and the characters you follow come with you to any device. Nothing is spent."}</p></div>
          {!me && API && <button className="btn" disabled={!!busy} onClick={() => act("save", () => signIn("save who you follow"))}>{busy === "save" ? "Check your wallet…" : "Save them"}</button>}
        </div>
        <div className="al-row">
          <span className="al-ic"><Icon name="bell" size={18} /></span>
          <div className="grow"><b>{on ? "Alerts are on for this device" : "Get an alert when an episode airs"}</b><p>{needsHomeScreen() ? "On iPhone, tap Share, then Add to Home Screen, and turn alerts on from there." : !canAlert() ? "This browser can't receive alerts. Try Chrome, Edge, Firefox or Safari." : "New videos from the characters you follow, even when Yumori is closed."}</p></div>
          {API && canAlert() && !needsHomeScreen() && <button className={`btn${on ? " ghost" : ""}`} disabled={!!busy} onClick={() => act("push", () => setAlerts(!on))}>{busy === "push" ? "One moment…" : on ? "Turn off" : "Turn on"}</button>}
        </div>
        {err && <p className="vt-err" role="alert">{err}</p>}
      </section>
      {cast.length > 0 && <div className="al-cast"><span className="mu">Following</span>{cast.map((c) => <Link key={c.id} to={`/c/${c.id}`} aria-label={c.name} title={c.name}><Avatar c={c} size={34} /></Link>)}</div>}
      {news.length === 0 && <p className="mu" style={{ padding: 32, textAlign: "center" }}>{follows.length ? "Nothing new from the characters you follow yet." : "Follow a character and their new episodes show up here."} <Link to="/explore" className="tl">Browse the cast</Link></p>}
      <ul className="al-list">
        {news.map((p) => { const c = api.character(p.charId)!, m = clipOf(p), b = beatOf(p.beat), isNew = !!p.at && Date.parse(p.at) > since && since > 0; return (
          <li key={p.id}><Link to={`/p/${p.id}`} className={isNew ? "new" : ""}>
            <span className="wt-th"><img src={m?.poster || p.image || media(c.id).poster} alt="" loading="lazy" />{m && <i className="num">{p.length}</i>}</span>
            <span className="grow col" style={{ gap: 3, minWidth: 0 }}><b>{c.name}: {p.title?.en ?? (p.grand ? "Grand showdown" : p.debut ? "Debut" : b?.en)}</b><span className="mu al-text">{p.text}</span></span>
            <span className="mu num al-when">{p.when}</span>
          </Link></li>); })}
      </ul>
    </Shell>
  );
}
