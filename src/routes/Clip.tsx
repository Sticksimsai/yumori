import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar, Head, Icon, Shell } from "../components/ui";
import { api } from "../lib/data";
import { ApiError } from "../lib/remote";
import { clipsApi, returningFromX, RulesError, signedIn, signInWithX, type Clip as TClip, type Me, type Program, type Source } from "../lib/clips";
import { earlyClips, signIn as signInWallet, useFans, type EarlyClips } from "../lib/fans";
import { fileName, saveAs } from "../lib/download";
import { short, useWallet } from "../lib/wallet";
import Editor, { titleOf } from "./ClipEditor";
import { ClipWall, LoopVideo, type Moment } from "./ClipWall";
import "../clip.css";

export const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const count = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(1)}K` : n.toLocaleString("en-US"));
export const day = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const said = (e: unknown) => (e instanceof ApiError ? e.detail ?? e.message : e instanceof Error ? e.message : "Something went wrong. Try again.");

export const STATES: Record<TClip["state"], string> = { watching: "Counting views", review: "Being reviewed", approved: "Approved", rejected: "Rejected", void: "Rules broken" };

export function Spark({ v }: { v: number[] }) {
  if (v.length < 2) return <span className="clip-spark" />;
  const top = Math.max(...v, 1), pts = v.map((y, i) => `${(i / (v.length - 1)) * 78 + 1},${27 - (y / top) * 24}`).join(" ");
  return <svg className="clip-spark" viewBox="0 0 80 30" role="img" aria-label={`Views went from ${count(v[0])} to ${count(v[v.length - 1])}`}><polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

type Tab = "home" | "footage" | "make" | "earn" | "rules";
const TABS: [Tab, string][] = [["home", "Home"], ["footage", "Footage"], ["make", "Editor"], ["earn", "My clips"], ["rules", "Rules"]];
let landing = returningFromX(); // the page remounts when live data arrives; the return from X is handled once
export default function Clip() {
  const [p, setP] = useState<Program | null>(null), [offline, setOffline] = useState(false);
  const [me, setMe] = useState<Me | null>(null), [busy, setBusy] = useState(landing), [err, setErr] = useState("");
  const [tab, setTab] = useState<Tab>("home"), [only, setOnly] = useState(""), [open, setOpen] = useState<{ id?: string; moment?: Moment; n: number }>({ n: 0 });
  const loadMe = useCallback(async () => { if (!signedIn()) { setMe(null); return; } try { setMe(await clipsApi.me()); } catch (e) { if (!signedIn()) setMe(null); else setErr(said(e)); } }, []);
  const login = useCallback(async (appId: string, begin: boolean) => {
    setBusy(true); setErr("");
    try { await signInWithX(appId, begin); await loadMe(); setTab("earn"); } catch (e) { setErr(said(e)); }
    finally { setBusy(false); if (returningFromX()) window.history.replaceState(null, "", "/clip"); }
  }, [loadMe]);
  useEffect(() => {
    let on = true;
    clipsApi.program().then((x) => { if (!on) return; setP(x); if (landing) { landing = false; if (x.privyAppId) login(x.privyAppId, false); else setBusy(false); } }, () => { if (on) { setOffline(true); setBusy(false); } });
    loadMe();
    const t = setInterval(loadMe, 60_000);
    return () => { on = false; clearInterval(t); };
  }, [loadMe, login]);

  const canSignIn = Boolean(p?.privyAppId), go = (t: Tab, who = "") => { setTab(t); setOnly(who); window.scrollTo({ top: 0 }); };
  const edit = (id?: string, moment?: Moment) => { setOpen((o) => ({ id, moment, n: o.n + 1 })); go("make"); };
  return (
    <Shell wide>
      <Head title="Clip" jp="切り抜き">
        <span className="clip-acct">
          {me?.admin && <Link className="btn ghost pill" to="/clip/team">Team</Link>}
          {me ? <>{me.x.avatar && <img src={me.x.avatar} alt="" width={30} height={30} />}<b>@{me.x.username}</b><button className="tl" onClick={async () => { await clipsApi.signOut(); setMe(null); }}>Sign out</button></>
            : canSignIn && <button className="btn pill" disabled={busy} onClick={() => login(p!.privyAppId!, true)}>{busy ? "Opening X…" : "Sign in with X"}</button>}
        </span>
      </Head>
      <div className="clip">
        <div className="clip-nav" role="tablist" aria-label="Clip">{TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => go(k)}>{l}</button>)}</div>
        {err && <p className="clip-err" role="alert">{err}</p>}
        {!p && <p className="clip-empty">{offline ? "We can't load clipping right now. Try again in a minute." : "Loading…"}</p>}
        {p && tab === "home" && <Home p={p} me={me} go={go} edit={edit} />}
        {p && tab === "footage" && <Footage key={only} p={p} edit={edit} first={only} />}
        {p && tab === "make" && <Editor key={open.n} p={p} first={open.id} moment={open.moment} onRules={() => go("rules")} onSubmit={() => go("earn")} />}
        {p && tab === "earn" && p.early && <Early p={p} onRules={() => go("rules")} edit={() => edit()} />}
        {p && tab === "earn" && !p.early && (me ? <Earn p={p} me={me} reload={loadMe} onRules={() => go("rules")} /> : <p className="clip-empty">{canSignIn ? "Sign in with X to submit clips and see what you've earned." : "Submitting opens soon. You can make clips now."}</p>)}
        {p && tab === "rules" && <Rules p={p} />}
      </div>
    </Shell>
  );
}

function Home({ p, me, go, edit }: { p: Program; me: Me | null; go: (t: Tab, who?: string) => void; edit: (id?: string, moment?: Moment) => void }) {
  const pics = p.sources.filter((s) => s.poster).slice(0, 3);
  return (
    <>
      <ClipWall has={(id) => p.sources.some((s) => s.id === id)} onPick={(m) => edit(m.id, m)}>
        <h2>Cut the best moments. Get paid for real views.</h2>
        <p>{money(p.rate)} for every 1,000 real views on X, up to {money(p.cap)} a clip.</p>
        {p.early ? <p className="lime">Open now. Post your clips and save the links here. View counting and payouts start later.</p> : !p.open && <p className="lime">Opening soon. Everything except submitting works now.</p>}
        <div className="row wrap"><button className="btn" onClick={() => edit()}><Icon name="cut" size={16} />Open the editor</button><button className="btn ghost" onClick={() => go("footage")}>Get footage</button></div>
      </ClipWall>
      <div className="clip-tools">
        <button onClick={() => edit()}>
          <span className="tool-pic t-edit" aria-hidden="true"><i>{pics.map((s) => <img key={s.id} src={s.poster} alt="" />)}</i><b /><em /><u><LoopVideo id="shelter" /></u></span>
          <b>Clip editor</b><span>Trim an episode, frame it for phones and pick a subtitle style.</span>
        </button>
        <button onClick={() => go("footage")}>
          <span className="tool-pic t-foot" aria-hidden="true">{pics.map((s) => <img key={s.id} src={s.poster} alt="" />)}</span>
          <b>Clean footage</b><span>Download full episodes without subtitles and cut them in your own app.</span>
        </button>
        <button onClick={() => go("earn")}>
          <span className="tool-pic t-track" aria-hidden="true"><svg viewBox="0 0 200 90" preserveAspectRatio="none"><path d="M0 84 C40 80 50 62 80 58 S130 40 150 26 S185 10 200 6 V90 H0Z" fill="rgba(194,244,51,.14)" /><path d="M0 84 C40 80 50 62 80 58 S130 40 150 26 S185 10 200 6" fill="none" stroke="var(--p)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" /></svg></span>
          <b>My clips</b><span>{p.early ? "Save the links to clips you've posted, so they can be counted." : me ? `${me.clips.length} ${me.clips.length === 1 ? "clip" : "clips"} submitted. See views and earnings.` : "Submit your post, then follow its views and what it earns."}</span>
        </button>
      </div>
      <section>
        <div className="clip-h"><h3>Latest footage</h3>{p.sources.length > 1 && <button className="more" onClick={() => go("footage")}>See all {p.sources.length}<Icon name="next" size={15} /></button>}</div>
        {p.sources.length
          ? <div className={`lf n${Math.min(5, p.sources.length)}`}>{p.sources.slice(0, 5).map((x, k) => <LatestCard key={x.id} s={x} p={p} edit={edit} big={k === 0} />)}</div>
          : <p className="clip-empty">No full episodes yet. They'll show up here as they air.</p>}
      </section>
      <Pot p={p} onPick={(id) => go("footage", id)} />
    </>
  );
}

function Footage({ p, edit, first = "" }: { p: Program; edit: (id?: string) => void; first?: string }) {
  const chars = [...new Set(p.sources.map((s) => s.charId))], [who, setWho] = useState(chars.includes(first) ? first : ""), list = p.sources.filter((s) => !who || s.charId === who);
  return (
    <>
      <div className="clip-h">
        <p className="clip-note">Clean files have no intro and no subtitles, so you can crop them any way you like. Cut your own clip: a full episode posted as it is pays nothing.</p>
        {chars.length > 1 && <div className="cx-seg clip-who" role="radiogroup" aria-label="Character">{["", ...chars].map((c) => <button key={c} role="radio" aria-checked={who === c} className={who === c ? "on" : ""} onClick={() => setWho(c)}>{c ? p.series.find((q) => q.id === c)?.name ?? c : "All"}</button>)}</div>}
      </div>
      <div className="clip-foot">{list.map((s) => <FootCard key={s.id} s={s} p={p} edit={edit} />)}</div>
      {!list.length && <p className="clip-empty">No full episodes yet. They'll show up here as they air.</p>}
    </>
  );
}

function FootCard({ s, p, edit }: { s: Source; p: Program; edit: (id: string) => void }) {
  const full = s.full ?? s.video, twoFiles = s.clean && full !== s.video;
  const [over, setOver] = useState(false), video = useRef<HTMLVideoElement>(null);
  useEffect(() => { const v = video.current; if (over && v) { v.muted = true; v.play().catch(() => {}); } }, [over]);
  return (
    <article className="foot">
      <button className="foot-pic" onPointerEnter={(e) => { if (e.pointerType === "mouse" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) setOver(true); }} onPointerLeave={() => setOver(false)} onClick={() => edit(s.id)} aria-label={`Clip ${titleOf(s)}`}>{s.poster && <img src={s.poster} alt="" loading="lazy" />}{over && <video ref={video} src={`${s.video}#t=${(s.start ?? 0) + 2}`} muted loop playsInline preload="auto" onPlaying={(e) => { e.currentTarget.style.opacity = "1"; }} />}<span className="num">{s.length}</span><em><Icon name="cut" size={16} />Clip this</em></button>
      <b>{titleOf(s)}</b><small>{p.series.find((q) => q.id === s.charId)?.name ?? s.charId}, {s.kind.toLowerCase()}</small>
      <div>
        {s.clean && <a {...saveAs(s.id, s.video, fileName(s.charId, titleOf(s), twoFiles ? "clean" : undefined), twoFiles)}><Icon name="download" size={15} />Clean</a>}
        {(twoFiles || !s.clean) && <a {...saveAs(s.id, full, fileName(s.charId, titleOf(s)))}><Icon name="download" size={15} />With subtitles</a>}
      </div>
    </article>
  );
}

/** One of the newest episodes on the clip home: the newest large, the rest as tiles. The whole picture opens the editor. */
function LatestCard({ s, p, edit, big }: { s: Source; p: Program; edit: (id: string) => void; big: boolean }) {
  const [over, setOver] = useState(false), video = useRef<HTMLVideoElement>(null), name = p.series.find((q) => q.id === s.charId)?.name ?? s.charId;
  useEffect(() => { const v = video.current; if (over && v) { v.muted = true; v.play().catch(() => {}); } }, [over]);
  return (
    <article className={`lf-card${big ? " big" : ""}`}>
      <button className="lf-pic" onPointerEnter={(e) => { if (e.pointerType === "mouse" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) setOver(true); }} onPointerLeave={() => setOver(false)} onClick={() => edit(s.id)} aria-label={`Clip ${titleOf(s)} by ${name}`}>
        {s.poster && <img src={s.poster} alt="" loading="lazy" />}
        {over && <video ref={video} src={`${s.video}#t=${(s.start ?? 0) + 2}`} muted loop playsInline preload="auto" onPlaying={(e) => { e.currentTarget.style.opacity = "1"; }} />}
        <span className="lf-len num">{s.length}</span>
        <span className="lf-cap"><small>{big ? `Newest · ${name}` : name}</small><b>{titleOf(s)}</b></span>
        <em><Icon name="cut" size={16} />Clip this</em>
      </button>
      {big && <a className="lf-get" {...saveAs(s.id, s.video, fileName(s.charId, titleOf(s), s.clean ? "clean" : undefined), Boolean(s.clean))}><Icon name="download" size={16} />{s.clean ? "Clean copy" : "Download"}</a>}
    </article>
  );
}

function Pot({ p, onPick }: { p: Program; onPick: (id: string) => void }) {
  const left = Math.max(0, p.week.ends - Date.now()), days = Math.floor(left / 864e5), hours = Math.floor((left % 864e5) / 36e5);
  const fee = p.feeShare == null ? null : Math.round(p.feeShare * 100);
  const tint = (id: string) => api.character(id)?.tint ?? "var(--p)";
  return (
    <section className="pot" aria-label="This week's pot">
      <div className="pot-sum">
        <h3>This week's pot</h3>
        <b className="num">{p.week.pot > 0 || fee == null ? money(p.week.pot) : `${fee}%`}</b>
        <p>{fee == null ? "Shared between this week's clips." : p.week.pot > 0 ? `${fee}% of this week's creator fees, so it grows as the coins are traded.` : "of this week's creator fees go to clippers. The total shows here as it builds."}</p>
        <span className="pot-left num">{days > 0 ? `${days}d ${hours}h` : `${hours}h`} left</span>
      </div>
      <div className="pot-split">
        <h3>How it's split</h3>
        <div className="pot-bar" role="img" aria-label={p.series.map((s) => `${s.name} ${Math.round(s.share * 100)}%`).join(", ")}>{p.series.map((s) => <i key={s.id} style={{ flexGrow: Math.max(s.share, 0.02), background: tint(s.id) }} />)}</div>
        <div className="pot-who">
          {p.series.map((s) => (
            <button key={s.id} onClick={() => onPick(s.id)} aria-label={`${s.name}: ${Math.round(s.share * 100)}% of the pot. See footage`}>
              <Avatar c={api.character(s.id) ?? { id: s.id, kanji: s.name[0], tint: "var(--p)" }} size={38} />
              <span><b>{s.name}</b><strong className="num" style={{ color: tint(s.id) }}>{Math.round(s.share * 100)}%</strong><small>{s.clips ? `${count(s.views)} views` : "No clips yet"}</small></span>
            </button>
          ))}
        </div>
        <p>Half the pot is shared evenly. The other half follows last week's real views, so the most clipped series gets a bigger share.</p>
      </div>
    </section>
  );
}

function Rules({ p }: { p: Program }) {
  return (
    <div className="clip-two">
      <section>
        <h3>Break a rule and the clip pays nothing</h3>
        <ol className="clip-rules">{p.rules.map((r) => <li key={r.title}><b>{r.title}</b><p>{r.text}</p></li>)}</ol>
      </section>
      <section>
        <h3>How you're paid</h3>
        {p.early && <p className="clip-note">View counting isn't on yet, so nothing is paid yet. When it starts, sign in with the X account you posted from and submit the links you saved.</p>}
        <ul className="clip-facts">
          <li><b>{money(p.rate)} per 1,000 real views</b>, from {count(p.minViews)} views, up to {money(p.cap)} a clip.</li>
          <li><b>Views count for {p.holdDays} days.</b> Then a person checks the clip.</li>
          <li><b>Paid in USDC on Solana</b> once the week's clips have all been counted, about two weeks after posting at most.</li>
          <li><b>The pot is shared.</b> If a week's clips earn more than the pot, everyone gets the same cut of what they earned.</li>
          <li><b>{p.perWeek} clips a week</b> per person.</li>
        </ul>
        <h3>Who can clip</h3>
        <ul className="clip-facts">
          <li>You're 18 or over.</li>
          <li>Your X account is public, at least {p.minAgeDays} days old and has {p.minFollowers} or more followers.</li>
        </ul>
        <h3>How we stop fake views</h3>
        <p className="clip-note">We track how every clip's views build up and whether real people react to them. Views that look bought aren't paid. Three rejected clips and the account is out.</p>
      </section>
    </div>
  );
}

// ── Before view counting is on: links kept with a wallet ───────────────────

function Early({ p, onRules, edit }: { p: Program; onRules: () => void; edit: () => void }) {
  const { me } = useFans(), wallet = me?.wallet;
  const [mine, setMine] = useState<EarlyClips | null>(null), [url, setUrl] = useState(""), [agree, setAgree] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => { let on = true; setMine(null); if (wallet) earlyClips().then((x) => on && setMine(x), (e) => on && setMsg({ ok: false, text: said(e) })); return () => { on = false; }; }, [wallet]);
  const run = async (f: () => Promise<void>) => { setBusy(true); setMsg(null); try { await f(); } catch (e) { setMsg({ ok: false, text: said(e) }); } finally { setBusy(false); } };
  const save = () => run(async () => { setMine(await earlyClips({ url })); setUrl(""); setAgree(false); setMsg({ ok: true, text: "Saved. Leave the post up so its views can be counted." }); });
  return (
    <div className="clip-earn">
      <div className="clip-two">
        <section className="clip-form">
          <h3>Save a clip you've posted</h3>
          {!wallet ? <>
            <p className="clip-note">Sign in with your Solana wallet to keep your links. It's a free signature, not a payment.</p>
            <button className="btn" disabled={busy} onClick={() => run(async () => { await signInWallet("save your clips"); })}>{busy ? "Check your wallet…" : "Sign in with wallet"}</button>
          </> : <>
            <div className="field"><label htmlFor="clip-early">Link to your X post</label><input id="clip-early" className="input" inputMode="url" placeholder="https://x.com/you/status/…" value={url} onChange={(e) => setUrl(e.target.value)} /></div>
            <label className="clip-check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>I made this clip myself, I'm 18 or over, and it follows <button type="button" className="tl" onClick={onRules}>the rules</button>.</span></label>
            <button className="btn" disabled={busy || !mine || !agree || !url.trim() || !mine.left} onClick={save}>{busy ? "Saving…" : "Save link"}</button>
            <p className="clip-note">{mine ? `${mine.left} of ${p.perWeek} left this week. ` : ""}Saved with {short(wallet)}.</p>
          </>}
          {msg && <div className={`clip-msg${msg.ok ? " ok" : ""}`} role="status"><p>{msg.text}</p></div>}
        </section>
        <section className="clip-form">
          <h3>What happens next</h3>
          <ul className="clip-facts">
            <li><b>Now:</b> make clips, post them on X and save each link within 48 hours.</li>
            <li><b>When view counting starts:</b> sign in here with the same X account and submit your saved links.</li>
            <li><b>Then:</b> we count views for {p.holdDays} days, a person checks the clip, and approved clips are paid from that week's pot.</li>
          </ul>
          <p className="clip-note">Saving a link doesn't guarantee a payout. We check every post against the rules when counting starts.</p>
        </section>
      </div>
      {wallet && <section>
        <h3>Your saved clips</h3>
        {!mine ? <p className="clip-empty">Loading…</p> : !mine.links.length ? <p className="clip-empty">Nothing yet. <button className="tl" onClick={edit}>Make a clip</button></p>
          : <ul className="clip-pays">{mine.links.map((x) => <li key={x.id}><a className="tl" style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }} href={x.url} target="_blank" rel="noopener noreferrer">{x.url.replace("https://", "")}</a><span className="mu">Saved {day(x.at)}</span><button className="tl" disabled={busy} onClick={() => run(async () => { setMine(await earlyClips({ remove: x.id })); })}>Remove</button></li>)}</ul>}
      </section>}
    </div>
  );
}

// ── Submit, wallet, clips and payouts ──────────────────────────────────────

function Earn({ p, me, reload, onRules }: { p: Program; me: Me; reload: () => Promise<void>; onRules: () => void }) {
  const connected = useWallet();
  const [url, setUrl] = useState(""), [wallet, setWallet] = useState(me.wallet ?? ""), [edit, setEdit] = useState(!me.wallet);
  const [agree, setAgree] = useState(false), [busy, setBusy] = useState(""), [msg, setMsg] = useState<{ ok: boolean; text: string; rules?: { id: string; ok: boolean; text: string }[] } | null>(null), [wErr, setWErr] = useState("");
  const pending = me.clips.reduce((t, c) => t + (c.paidUsd == null ? c.estimateUsd : 0), 0), paid = me.payouts.filter((x) => x.state === "paid").reduce((t, x) => t + x.usd, 0);
  const due = me.payouts.filter((x) => x.state !== "paid").reduce((t, x) => t + x.usd, 0);
  const saveWallet = async () => { setBusy("wallet"); setWErr(""); try { await clipsApi.wallet(wallet); await reload(); setEdit(false); } catch (e) { setWErr(said(e)); } finally { setBusy(""); } };
  const submit = async () => {
    setBusy("submit"); setMsg(null);
    try { await clipsApi.submit(url); setUrl(""); setAgree(false); setMsg({ ok: true, text: `It's in. We'll count its views for ${p.holdDays} days. Leave the post up.` }); await reload(); }
    catch (e) { setMsg({ ok: false, text: e instanceof RulesError ? "This post doesn't follow the rules yet. Fix these, post again, then submit the new link:" : said(e), rules: e instanceof RulesError ? e.rules.filter((r) => !r.ok) : undefined }); }
    finally { setBusy(""); }
  };
  return (
    <div className="clip-earn">
      <div className="clip-sums">
        <div><b className="num">{count(me.clips.reduce((t, c) => t + c.verified, 0))}</b><span>Counted views</span></div>
        <div><b className="num">{money(pending)}</b><span>Estimated, before the pot is shared</span></div>
        <div><b className="num">{money(due)}</b><span>Waiting to be sent</span></div>
        <div><b className="num">{money(paid)}</b><span>Paid</span></div>
      </div>
      <div className="clip-two">
        <section className="clip-form">
          <h3>Submit a post</h3>
          <div className="field"><label htmlFor="clip-url">Link to your X post</label><input id="clip-url" className="input" inputMode="url" placeholder={`https://x.com/${me.x.username}/status/…`} value={url} onChange={(e) => setUrl(e.target.value)} /></div>
          <label className="clip-check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>I made this clip myself, I'm 18 or over, and it follows <button type="button" className="tl" onClick={onRules}>the rules</button>.</span></label>
          <button className="btn" disabled={!p.open || !me.wallet || !agree || !url.trim() || busy === "submit" || me.banned} onClick={submit}>{busy === "submit" ? "Checking the post…" : "Submit clip"}</button>
          <p className="clip-note">{me.banned ? "This account can't submit clips any more." : !p.open ? "Submitting opens soon." : !me.wallet ? "Add your wallet first." : `${me.leftThisWeek} of ${p.perWeek} left this week.`}</p>
          {msg && <div className={`clip-msg${msg.ok ? " ok" : ""}`} role="status"><p>{msg.text}</p>{msg.rules && <ul>{msg.rules.map((r) => <li key={r.id}>{r.text}</li>)}</ul>}</div>}
        </section>
        <section className="clip-form">
          <h3>Where we send your money</h3>
          {edit ? <>
            <div className="field"><label htmlFor="clip-wallet">Solana wallet address</label><input id="clip-wallet" className="input num" value={wallet} onChange={(e) => setWallet(e.target.value)} spellCheck={false} autoComplete="off" /></div>
            <div className="row wrap"><button className="btn" disabled={!wallet.trim() || busy === "wallet"} onClick={saveWallet}>{busy === "wallet" ? "Saving…" : "Save wallet"}</button>{connected && connected !== wallet && <button className="btn ghost" onClick={() => setWallet(connected)}>Use connected wallet</button>}</div>
            {me.wallet && <p className="clip-note">After a change, payouts wait 24 hours to protect you if someone gets into your account.</p>}
          </> : <><p className="num clip-addr">{me.wallet}</p><button className="btn ghost" onClick={() => setEdit(true)}>Change wallet</button></>}
          {wErr && <p className="clip-err" role="alert">{wErr}</p>}
        </section>
      </div>
      <section>
        <h3>Your clips</h3>
        {!me.clips.length ? <p className="clip-empty">Nothing yet. Make a clip, post it on X, then paste the link here.</p> : (
          <div className="clip-scroll"><table className="clip-table"><thead><tr><th>Clip</th><th>Status</th><th>Views</th><th>Counted</th><th>Trend</th><th>Earns</th></tr></thead><tbody>
            {me.clips.map((c) => (
              <tr key={c.id}>
                <td><a className="tl" href={c.url} target="_blank" rel="noopener noreferrer">{p.series.find((s) => s.id === c.series)?.name ?? c.series}, {c.seconds}s</a><small>{day(c.at)}</small></td>
                <td><span className={`clip-state s-${c.state}`}>{STATES[c.state]}</span><small>{c.reason ?? (c.state === "watching" ? `Final count ${day(c.finalAt)}` : "")}</small></td>
                <td className="num">{count(c.views)}{c.gained > 0 && <small>+{count(c.gained)}</small>}</td>
                <td className="num">{count(c.verified)}</td><td><Spark v={c.trend} /></td>
                <td className="num">{money(c.paidUsd ?? c.estimateUsd)}</td>
              </tr>))}
          </tbody></table></div>)}
      </section>
      {me.payouts.length > 0 && <section><h3>Payouts</h3><ul className="clip-pays">{me.payouts.map((x) => <li key={x.id}><span>Week of {day(Date.parse(x.week))}</span><b className="num">{money(x.usd)}</b>{x.state === "paid" && x.sig ? <a className="tl" href={`https://solscan.io/tx/${x.sig}`} target="_blank" rel="noopener noreferrer">Paid, see it on Solscan</a> : <span className="mu">On its way</span>}</li>)}</ul></section>}
    </div>
  );
}

