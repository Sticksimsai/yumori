// The owner's control room: switch the studio, clipping and posting on or off, and see what needs doing.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../clip.css";
import "../control.css";
import { Head, Shell } from "../components/ui";
import { API, ApiError, post } from "../lib/remote";
import { connectWallet, short, signMessage, useWallet } from "../lib/wallet";
import { day, money } from "./Clip";

type Box = { shots: number; done: number; failed: number; takenUsd: number; costUsd: number; depositsUsd: number };
type Room = {
  parts: { id: "studio" | "clips" | "posting"; on: boolean; early?: boolean; checks: { label: string; ok: boolean; fix: string; must: boolean }[] }[];
  studio: { day: Box; total: Box; people: number; owedUsd: number; making: number; waiting: number; paused: boolean; failures: { at: string; wallet: string; title: string; error: string }[] };
  clips: { early: number; earlyLinks: { id: string; url: string; at: number; wallet: string }[]; toReview: number; counting: number; toPayUsd: number };
};
const TEXT = {
  studio: { name: "Studio", on: "Open. People can order shots.", off: "Closed. Nobody can order shots.", ask: "Close the studio to new orders? Shots already ordered will finish, and people keep their credit." },
  clips: { name: "Clipping", on: "Open. People can submit clips.", off: "Closed and out of the menu.", ask: "Stop taking new clips? Clips already in will still be counted." },
  posting: { name: "Posting", on: "On. New story posts go out on schedule.", off: "Paused. Nothing new is made or posted.", ask: "Pause all new story posts?" },
} as const;
const KEY = "yumori.owner";
const saved = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };
const said = (e: unknown) => (e instanceof ApiError ? e.detail ?? e.message : e instanceof Error ? e.message : "Something went wrong.");

async function call(path: string, token: string, body?: unknown): Promise<Room> {
  const res = await fetch(`${API}/v1/owner${path}`, { method: body ? "POST" : "GET", headers: { authorization: `Bearer ${token}`, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(json.error ?? `http_${res.status}`, json.detail);
  return json as Room;
}

export default function Control() {
  const wallet = useWallet();
  const [token, setToken] = useState(saved), [r, setR] = useState<Room | null>(null), [err, setErr] = useState(""), [busy, setBusy] = useState("");
  const [to, setTo] = useState(""), [usd, setUsd] = useState("5"), [note, setNote] = useState("");
  const out = () => { setToken(null); setR(null); try { sessionStorage.removeItem(KEY); } catch { /* storage can be off */ } };
  useEffect(() => {
    if (!token) return;
    let on = true;
    const load = () => call("", token).then((x) => on && setR(x), (e) => { if (!on) return; if (e.code === "sign_in") out(); else setErr(said(e)); });
    load(); const i = window.setInterval(load, 20_000);
    return () => { on = false; window.clearInterval(i); };
  }, [token]);
  const signIn = async () => {
    setBusy("in"); setErr("");
    try {
      const w = await connectWallet("Connect the owner wallet.");
      const { message } = await post<{ message: string | null }>("/v1/owner/message", { wallet: w });
      if (!message) throw new Error(`${short(w)} isn't an owner wallet.`);
      const { token: t } = await post<{ token: string }>("/v1/owner/session", { wallet: w, message, signature: await signMessage(message) });
      try { sessionStorage.setItem(KEY, t); } catch { /* storage can be off */ }
      setToken(t);
    } catch (e) { setErr(said(e)); } finally { setBusy(""); }
  };
  const act = async (id: string, path: string, body: unknown, done = "") => { setBusy(id); setErr(""); setNote(""); try { setR(await call(path, token!, body)); setNote(done); } catch (e) { setErr(said(e)); } finally { setBusy(""); } };

  return (
    <Shell wide>
      <Head title="Control room" jp="管制" back>{token && <button className="tl" style={{ marginLeft: "auto" }} onClick={out}>Sign out</button>}</Head>
      <div className="clip">
        {err && <p className="clip-err" role="alert">{err}</p>}
        {!token || !r ? (
          <div className="ctl-in"><p>{token ? "Loading…" : "Switch the studio, clipping and posting on or off from here. Only the owner's wallet can open it."}</p>{!token && <button className="btn" disabled={busy === "in"} onClick={signIn}>{busy === "in" ? "Check your wallet…" : wallet ? `Sign in with ${short(wallet)}` : "Connect owner wallet"}</button>}</div>
        ) : (<>
          <div className="ctl-parts">
            {r.parts.map((p) => {
              const t = TEXT[p.id], missing = p.checks.filter((c) => !c.ok), stop = missing.some((c) => c.must);
              return (
                <section key={p.id} className={`ctl-part${p.on ? " on" : ""}`}>
                  <header><h3>{t.name}</h3><button role="switch" aria-checked={p.on} aria-label={t.name} disabled={busy === p.id || (!p.on && stop)} onClick={() => { if (!p.on || window.confirm(t.ask)) act(p.id, "/switch", { name: p.id, on: !p.on }); }}><i /></button></header>
                  <p>{p.early ? "Open early. People can clip, post and save their links. Views aren't counted yet." : p.on ? t.on : t.off}</p>
                  {missing.length ? <ul>{missing.map((c) => <li key={c.label}><b>{c.label}</b> {c.fix}.</li>)}</ul> : !p.on && <p className="lime">Everything is set. You can turn it on.</p>}
                </section>
              );
            })}
          </div>
          <section>
            <h3>Studio, last 24 hours</h3>
            <div className="clip-sums">
              <div><b className="num">{money(r.studio.day.depositsUsd)}</b><span>Added by users</span></div>
              <div><b className="num">{money(r.studio.day.takenUsd - r.studio.day.costUsd)}</b><span>Made after render costs of {money(r.studio.day.costUsd)}</span></div>
              <div><b className="num">{r.studio.day.done}</b><span>Shots finished, {r.studio.day.failed} failed</span></div>
              <div><b className="num">{r.studio.making}</b><span>Being made now, {r.studio.waiting} waiting</span></div>
            </div>
            <p className="clip-note" style={{ marginTop: 12 }}>All time: {money(r.studio.total.depositsUsd)} added by {r.studio.people} {r.studio.people === 1 ? "person" : "people"}, {r.studio.total.done} shots finished. Users still hold {money(r.studio.owedUsd)} of credit.</p>
          </section>
          <div className="clip-two">
            <section>
              <h3>Shots that failed</h3>
              {!r.studio.failures.length ? <p className="clip-note">None. Failed shots are refunded by themselves and show up here.</p> : <ul className="clip-pays">{r.studio.failures.map((f, i) => <li key={i}><span className="num">{short(f.wallet)}</span><span style={{ flex: 1 }}>{f.title}<small>{f.error}</small></span><span className="mu">{day(Date.parse(f.at))}</span></li>)}</ul>}
            </section>
            <section className="clip-form">
              <h3>Give someone studio credit</h3>
              <div className="field"><label htmlFor="ctl-to">Their wallet</label><input id="ctl-to" className="input" value={to} onChange={(e) => setTo(e.target.value.trim())} /></div>
              <div className="field"><label htmlFor="ctl-usd">Amount in USD</label><input id="ctl-usd" className="input" inputMode="decimal" value={usd} onChange={(e) => setUsd(e.target.value)} /></div>
              <button className="btn" disabled={!to || !(Number(usd) > 0) || busy === "credit"} onClick={() => act("credit", "/credit", { wallet: to, usd: Number(usd) }, `${money(Number(usd))} added to ${short(to)}.`)}>Add credit</button>
              {note && <p className="lime" role="status">{note}</p>}
            </section>
          </div>
          <section><h3>Clipping</h3><p className="clip-note">{r.clips.toReview} to review, {r.clips.counting} counting views, {money(r.clips.toPayUsd)} to pay. <Link className="tl" to="/clip/team">Open the clip team page</Link></p>{r.clips.early > 0 && <><p className="clip-note" style={{ marginTop: 12 }}>{r.clips.early} {r.clips.early === 1 ? "clip" : "clips"} posted before view counting. Newest first.</p><ul className="clip-pays">{r.clips.earlyLinks.map((x) => <li key={x.id}><a className="tl" style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }} href={x.url} target="_blank" rel="noopener noreferrer">{x.url.replace("https://", "")}</a><span className="num mu">{short(x.wallet)}</span><span className="mu">{day(x.at)}</span></li>)}</ul></>}</section>
        </>)}
      </div>
    </Shell>
  );
}
