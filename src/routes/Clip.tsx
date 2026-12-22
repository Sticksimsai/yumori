import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Head, Shell } from "../components/ui";
import { ApiError } from "../lib/remote";
import { clipsApi, returningFromX, RulesError, signedIn, signInWithX, type Clip as TClip, type Me, type Program, type Source } from "../lib/clips";
import { draw, exportClip, SIZES, total, type Cut, type Look, type Shape } from "../lib/clip-maker";
import { useWallet } from "../lib/wallet";
import "../clip.css";

export const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const count = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(1)}K` : n.toLocaleString("en-US"));
export const day = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const said = (e: unknown) => (e instanceof ApiError ? e.detail ?? e.message : e instanceof Error ? e.message : "Something went wrong. Try again.");
const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;

export const STATES: Record<TClip["state"], string> = { watching: "Counting views", review: "Being reviewed", approved: "Approved", rejected: "Rejected", void: "Rules broken" };

export function Spark({ v }: { v: number[] }) {
  if (v.length < 2) return <span className="clip-spark" />;
  const top = Math.max(...v, 1), pts = v.map((y, i) => `${(i / (v.length - 1)) * 78 + 1},${27 - (y / top) * 24}`).join(" ");
  return <svg className="clip-spark" viewBox="0 0 80 30" role="img" aria-label={`Views went from ${count(v[0])} to ${count(v[v.length - 1])}`}><polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

let landing = returningFromX(); // the page remounts when live data arrives; the return from X is handled once
export default function Clip() {
  const [p, setP] = useState<Program | null>(null), [offline, setOffline] = useState(false);
  const [me, setMe] = useState<Me | null>(null), [busy, setBusy] = useState(landing), [err, setErr] = useState("");
  const [tab, setTab] = useState<"make" | "earn" | "rules">("make");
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

  const canSignIn = Boolean(p?.privyAppId);
  return (
    <Shell wide>
      <Head title="Clip" jp="切り抜き">{me?.admin && <Link className="btn pill" to="/clip/team">Team dashboard</Link>}</Head>
      <div className="clip">
        <section className="clip-hero">
          <div>
            <h2>Cut the best moments. Get paid for real views.</h2>
            <p>Make your own clips from Yumori episodes, post them on X, and earn {p ? money(p.rate) : "a set rate"} for every 1,000 real views. The series people clip most gets more episodes and a bigger share of the pot.</p>
            {!me && (canSignIn
              ? <button className="btn" disabled={busy} onClick={() => login(p!.privyAppId!, true)}>{busy ? "Opening X…" : "Sign in with X"}</button>
              : <p className="clip-soon">{offline ? "We can't load clipping right now. Try again in a minute." : p ? "Opening soon. You can try the clip maker now." : "Loading…"}</p>)}
            {me && <div className="clip-who">{me.x.avatar && <img src={me.x.avatar} alt="" width={36} height={36} />}<span>Signed in as <b>@{me.x.username}</b></span><button className="clip-link" onClick={async () => { await clipsApi.signOut(); setMe(null); }}>Sign out</button></div>}
            {err && <p className="clip-err" role="alert">{err}</p>}
          </div>
          {p && <Pot p={p} />}
        </section>
        <div className="tabs clip-tabs" role="tablist">
          {([["make", "Make a clip"], ["earn", "Submit and earnings"], ["rules", "Rules"]] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={`tab${tab === k ? " on" : ""}`} onClick={() => setTab(k)}>{l}</button>)}
        </div>
        {p && tab === "make" && <Maker p={p} onRules={() => setTab("rules")} />}
        {p && tab === "earn" && (me ? <Earn p={p} me={me} reload={loadMe} onRules={() => setTab("rules")} /> : <p className="clip-empty">{canSignIn ? "Sign in with X to submit clips and see what you've earned." : "Submitting opens soon."}</p>)}
        {p && tab === "rules" && <Rules p={p} />}
      </div>
    </Shell>
  );
}

function Pot({ p }: { p: Program }) {
  return (
    <div className="clip-pot">
      <div className="clip-pot-top"><span>This week's pot</span><b className="num">{p.week.pot > 0 ? money(p.week.pot) : "Building"}</b></div>
      <p>{p.feeShare != null ? `${Math.round(p.feeShare * 100)}% of the creator fees earned this week. ` : ""}Closes {day(p.week.ends - 1)}.</p>
      {p.series.map((s) => (
        <div key={s.id} className="clip-race">
          <span>{s.name}</span><span className="num">{Math.round(s.share * 100)}% of the pot</span>
          <i><b style={{ width: `${s.share * 100}%` }} /></i>
          <small>{s.clips} {s.clips === 1 ? "clip" : "clips"}, {count(s.views)} counted views</small>
        </div>
      ))}
    </div>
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
        <div><b className="num">{money(pending)}</b><span>Estimated, before the pot is shared</span></div>
        <div><b className="num">{money(due)}</b><span>Waiting to be sent</span></div>
        <div><b className="num">{money(paid)}</b><span>Paid</span></div>
      </div>
      <div className="clip-two">
        <section className="clip-form">
          <h3>Submit a post</h3>
          <div className="field"><label htmlFor="clip-url">Link to your X post</label><input id="clip-url" className="input" inputMode="url" placeholder={`https://x.com/${me.x.username}/status/…`} value={url} onChange={(e) => setUrl(e.target.value)} /></div>
          <label className="clip-check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>I made this clip myself, I'm 18 or over, and it follows <button type="button" className="clip-link" onClick={onRules}>the rules</button>.</span></label>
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
                <td><a href={c.url} target="_blank" rel="noopener noreferrer">{p.series.find((s) => s.id === c.series)?.name ?? c.series}, {c.seconds}s</a><small>{day(c.at)}</small></td>
                <td><span className={`clip-state s-${c.state}`}>{STATES[c.state]}</span><small>{c.reason ?? (c.state === "watching" ? `Final count ${day(c.finalAt)}` : "")}</small></td>
                <td className="num">{count(c.views)}{c.gained > 0 && <small>+{count(c.gained)}</small>}</td>
                <td className="num">{count(c.verified)}</td><td><Spark v={c.trend} /></td>
                <td className="num">{money(c.paidUsd ?? c.estimateUsd)}</td>
              </tr>))}
          </tbody></table></div>)}
      </section>
      {me.payouts.length > 0 && <section><h3>Payouts</h3><ul className="clip-pays">{me.payouts.map((x) => <li key={x.id}><span>Week of {day(Date.parse(x.week))}</span><b className="num">{money(x.usd)}</b>{x.state === "paid" && x.sig ? <a href={`https://solscan.io/tx/${x.sig}`} target="_blank" rel="noopener noreferrer">Paid, see it on Solscan</a> : <span className="mu">On its way</span>}</li>)}</ul></section>}
    </div>
  );
}

// ── Clip maker ─────────────────────────────────────────────────────────────

const name = (s: Source) => s.title?.en || s.title?.jp || s.kind;
function Maker({ p, onRules }: { p: Program; onRules: () => void }) {
  const [src, setSrc] = useState<Source | null>(p.sources[0] ?? null);
  const [dur, setDur] = useState(0), [at, setAt] = useState(0), [a, setA] = useState(0), [b, setB] = useState(8), [x, setX] = useState(0.5), [zoom, setZoom] = useState(1), [whole, setWhole] = useState(false);
  const [cuts, setCuts] = useState<Cut[]>([]), [look, setLook] = useState<Look>({ shape: "9:16", caption: "", size: 72 });
  const [playing, setPlaying] = useState(false), [prog, setProg] = useState<number | null>(null), [err, setErr] = useState(""), [done, setDone] = useState<{ url: string; text: string } | null>(null), [copied, setCopied] = useState(false);
  const video = useRef<HTMLVideoElement>(null), canvas = useRef<HTMLCanvasElement>(null), stop = useRef(false);
  const live = useRef({ a, b, x, zoom, whole, look }); live.current = { a, b, x, zoom, whole, look };
  const [W, H] = SIZES[look.shape], len = total(cuts);

  // The preview is drawn with the same code as the finished file.
  useEffect(() => {
    let raf = 0, last = -1;
    const tick = () => {
      const v = video.current, c = canvas.current, g = c?.getContext("2d");
      if (v && c && g) {
        const L = live.current;
        if (!v.paused && v.currentTime >= L.b) { v.currentTime = L.a; }
        if (Math.abs(v.currentTime - last) > 0.05) { last = v.currentTime; setAt(last); }
        draw(g, c.width, c.height, v, v.readyState >= 2 ? v.videoWidth : 0, v.videoHeight, L, L.look);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => () => { if (done) URL.revokeObjectURL(done.url); }, [done]);

  const pick = (s: Source) => { setSrc(s); setDur(0); setAt(0); setPlaying(false); };
  const seek = (t: number) => { const v = video.current; if (v) { v.currentTime = Math.max(0, Math.min(dur || 0, t)); } };
  const from = (t: number) => { const n = Math.max(0, Math.min(t, dur - 0.5)); setA(n); if (b < n + 0.5) setB(Math.min(dur, n + 3)); };
  const to = (t: number) => { const n = Math.min(dur, Math.max(t, 0.5)); setB(n); if (a > n - 0.5) setA(Math.max(0, n - 3)); };
  const play = () => { const v = video.current; if (!v) return; if (v.paused) { if (v.currentTime < a || v.currentTime >= b) v.currentTime = a; v.play().then(() => setPlaying(true), () => {}); } else { v.pause(); setPlaying(false); } };
  const change = (c: Cut[]) => { setCuts(c); setDone(null); setErr(""); };
  const add = () => src && change([...cuts, { key: crypto.randomUUID(), source: src, from: a, to: b, x, zoom, whole }]);
  const move = (i: number, d: number) => { const c = [...cuts], [k] = c.splice(i, 1); c.splice(i + d, 0, k); change(c); };

  const lead = useMemo(() => { const n: Record<string, number> = {}; for (const c of cuts) n[c.source.charId] = (n[c.source.charId] ?? 0) + c.to - c.from; return Object.entries(n).sort((q, r) => r[1] - q[1])[0]?.[0]; }, [cuts]);
  const wholeEpisode = cuts.length === 1 && dur > 0 && cuts[0].to - cuts[0].from > 0.8 * dur && cuts[0].source.id === src?.id;
  const why = !cuts.length ? "Add at least one cut." : len < p.minSeconds ? `Add ${(p.minSeconds - len).toFixed(1)} more seconds. Clips must be ${p.minSeconds} to ${p.maxSeconds} seconds.` : len > p.maxSeconds ? `Trim ${(len - p.maxSeconds).toFixed(1)} seconds. The limit is ${p.maxSeconds}.` : wholeEpisode ? "That's nearly the whole episode. Pick the best moments." : "";
  const make = async () => {
    video.current?.pause(); setPlaying(false); setErr(""); setDone(null); setProg(0); stop.current = false;
    try {
      const blob = await exportClip(cuts, look, setProg, () => stop.current);
      const s = p.series.find((q) => q.id === lead);
      setDone({ url: URL.createObjectURL(blob), text: `\n\n@${p.handle} ${s?.tag ?? ""} #ad` });
    } catch (e) { if (!stop.current) setErr(e instanceof Error && e.name === "CantExport" || e instanceof Error && /browser|Chrome/.test(e.message) ? e.message : "The clip couldn't be made. Try shorter cuts, or reload the page."); }
    finally { setProg(null); }
  };

  if (!p.sources.length) return <p className="clip-empty">No full episodes yet. They'll show up here as they air.</p>;
  return (
    <div className="clip-maker">
      <section className="clip-src" aria-label="Episodes">
        <h3>1. Pick an episode</h3>
        <div>{p.sources.map((s) => <button key={s.id} className={s.id === src?.id ? "on" : ""} aria-pressed={s.id === src?.id} onClick={() => pick(s)}>{s.poster ? <img src={s.poster} alt="" loading="lazy" /> : <i />}<span><b>{name(s)}</b><small>{p.series.find((q) => q.id === s.charId)?.name ?? s.charId}, {s.kind.toLowerCase()}, {s.length}</small></span></button>)}</div>
      </section>
      <section className="clip-stage">
        <h3>2. Mark a moment</h3>
        <div className="clip-screen" style={{ aspectRatio: `${W}/${H}` }} data-shape={look.shape}><canvas ref={canvas} width={W / 2} height={H / 2} onClick={play} /></div>
        {src && <video key={src.id} ref={video} src={src.video} crossOrigin="anonymous" playsInline preload="auto" className="clip-hidden" onLoadedMetadata={(e) => { const d = e.currentTarget.duration; const s0 = Math.min(src.start ?? 0, Math.max(0, d - 8)); setDur(d); setA(s0); setB(Math.min(d, s0 + 8)); e.currentTarget.currentTime = s0 + 0.01; }} onError={() => setErr("That episode couldn't be loaded. Pick another one.")} />}
        <div className="clip-line" style={{ "--a": `${dur ? (a / dur) * 100 : 0}%`, "--b": `${dur ? (b / dur) * 100 : 0}%` } as React.CSSProperties}>
          <i />
          <input type="range" min={0} max={dur || 1} step={0.05} value={Math.min(at, dur || 0)} onChange={(e) => seek(Number(e.target.value))} aria-label="Position in the episode" aria-valuetext={clock(at)} />
        </div>
        <div className="clip-times num"><span>{clock(at)}</span><span>Marked {clock(a)} to {clock(b)}, {(b - a).toFixed(1)}s</span><span>{clock(dur)}</span></div>
        <div className="clip-btns">
          <button className="btn ghost" onClick={play}>{playing ? "Pause" : "Play marked part"}</button>
          <button className="btn ghost" onClick={() => from(at)}>Start here</button>
          <button className="btn ghost" onClick={() => to(at)}>End here</button>
          <button className="btn" disabled={!dur} onClick={add}>Add cut</button>
        </div>
        <label className="clip-check clip-whole"><input type="checkbox" checked={whole} onChange={(e) => setWhole(e.target.checked)} /><span>Show the whole frame, so subtitles aren't cut off</span></label>
        {!whole && <div className="clip-sliders">
          <label>Left to right<input type="range" min={0} max={1} step={0.01} value={x} onChange={(e) => setX(Number(e.target.value))} /></label>
          <label>Zoom<input type="range" min={1} max={2.5} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} /></label>
        </div>}
      </section>
      <section className="clip-make">
        <h3>3. Finish it</h3>
        <div className="clip-shapes" role="radiogroup" aria-label="Shape">{(["9:16", "1:1", "16:9"] as Shape[]).map((s) => <button key={s} role="radio" aria-checked={look.shape === s} className={look.shape === s ? "on" : ""} onClick={() => { setLook({ ...look, shape: s }); setDone(null); }}>{s === "9:16" ? "Tall" : s === "1:1" ? "Square" : "Wide"}</button>)}</div>
        <div className="field"><label htmlFor="clip-cap">Text on the video (optional)</label><textarea id="clip-cap" className="input" rows={2} maxLength={90} value={look.caption} onChange={(e) => { setLook({ ...look, caption: e.target.value }); setDone(null); }} /></div>
        <ol className="clip-cuts">
          {cuts.map((c, i) => <li key={c.key}><span><b>{name(c.source)}</b><small className="num">{clock(c.from)} to {clock(c.to)}, {(c.to - c.from).toFixed(1)}s</small></span>
            <button aria-label="Move up" disabled={!i} onClick={() => move(i, -1)}>↑</button><button aria-label="Move down" disabled={i === cuts.length - 1} onClick={() => move(i, 1)}>↓</button><button aria-label="Remove cut" onClick={() => change(cuts.filter((k) => k.key !== c.key))}>×</button></li>)}
        </ol>
        <p className={`clip-total${why && cuts.length ? " bad" : ""}`}>{cuts.length > 0 && <b className="num">{len.toFixed(1)}s. </b>}{why || "Ready to make."}</p>
        {prog == null ? <button className="btn block" disabled={Boolean(why)} onClick={make}>Make clip</button>
          : <div className="clip-prog"><i><b style={{ width: `${prog * 100}%` }} /></i><span className="num">{Math.round(prog * 100)}%</span><button className="clip-link" onClick={() => { stop.current = true; }}>Stop</button></div>}
        {err && <p className="clip-err" role="alert">{err}</p>}
        {done && <div className="clip-done">
          <video src={done.url} controls playsInline />
          <a className="btn block" href={done.url} download={`yumori-clip-${Date.now()}.mp4`}>Download clip</a>
          <p>Post it on X with these words left in, then submit the link.</p>
          <pre>{done.text.trim()}</pre>
          <div className="row wrap"><a className="btn ghost" href={`https://x.com/intent/post?text=${encodeURIComponent(done.text)}`} target="_blank" rel="noopener noreferrer">Open X</a><button className="btn ghost" onClick={() => navigator.clipboard.writeText(done.text.trim()).then(() => setCopied(true), () => {})}>{copied ? "Copied" : "Copy words"}</button></div>
        </div>}
        <button className="clip-link" onClick={onRules}>Read the rules before you post</button>
      </section>
    </div>
  );
}
