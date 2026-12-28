// YUME 1.0 on a phone: one shot at a time, top to bottom. Same account, shots, prices and dialogs as the full editor.
import { Crane } from "../components/crane";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../components/ui";
import { SCENE_PRESETS, studioApi, type Me, type Opt, type Shot, type ShotSettings, type StudioConfig } from "../lib/studio";
import { fmt } from "./Studio";

type Q = {
  cfg: StudioConfig; me: Me | null; wallet: string | null; s: ShotSettings; preset?: string; refs: { key: string; src: string }[];
  aspect: string; resolution: string; price: number; busy: string; err: string; shots: Shot[]; progress: (x: Shot) => number; ago: (iso: string) => string;
  on: {
    preset: (id: string) => void; cast: (id: string) => void; prompt: (v: string) => void; length: (d: number) => void; aspect: (a: string) => void; quality: (r: string) => void;
    narrator: (n: ShotSettings["narrator"]) => void; files: (f: FileList) => void; dropRef: (key: string) => void; generate: () => void; signIn: () => void; funds: () => void; account: () => void;
    view: (id: string) => void; again: (x: Shot) => void; cancel: (id: string) => void; clearErr: () => void;
  };
  dialogs: ReactNode;
};
const LENGTHS = [4, 5, 8, 10, 15, 30];
const QUALITY: Record<string, string> = { "480p": "Draft", "720p": "Standard", "1080p": "Best" };

export default function StudioQuick({ cfg, me, wallet, s, preset, refs, aspect, resolution, price, busy, err, shots, progress, ago, on, dialogs }: Q) {
  const [tab, setTab] = useState<"make" | "mine">("make"), file = useRef<HTMLInputElement>(null), [voice, setVoice] = useState(Boolean(s.narrator));
  const live = shots.filter((x) => x.state === "frame" || x.state === "video").length;
  // A new order: show it being made.
  const before = useRef(live);
  useEffect(() => { if (live > before.current) { setTab("mine"); document.querySelector(".ed-q")?.scrollTo({ top: 0 }); } before.current = live; }, [live]);
  const voices: Opt[] = (cfg.options.narrators ?? []).filter(([id]) => id !== "none");
  return (
    <div className="st ed-q">
      <header className="q-top">
        <Link to="/" className="q-logo"><Crane size={24} /><b>YUME</b> Studio</Link>
        {me ? <button className="q-bal num" onClick={on.funds}>{fmt(me.usd)}<i>＋</i></button> : <button className="q-bal" disabled={!!busy} onClick={on.signIn}>{wallet ? "Sign in" : "Connect"}</button>}
        {me && <button className="q-me" onClick={on.account} aria-label="Account"><Icon name="wallet" size={18} /></button>}
      </header>
      <div className="q-tabs" role="tablist">
        <button role="tab" aria-selected={tab === "make"} className={tab === "make" ? "on" : ""} onClick={() => setTab("make")}>Create</button>
        <button role="tab" aria-selected={tab === "mine"} className={tab === "mine" ? "on" : ""} onClick={() => setTab("mine")}>My shots{shots.length > 0 && <span className="num"> {shots.length}</span>}{live > 0 && <i aria-label={`${live} being made`} />}</button>
      </div>

      {tab === "make" ? (<>
        <section>
          <h2>Pick a scene</h2>
          <div className="q-row">{SCENE_PRESETS.map((p) => (
            <button key={p.id} className={`q-scene${preset === p.id ? " on" : ""}`} aria-pressed={preset === p.id} onClick={() => on.preset(p.id)}><img src={`/studio/scenes/${p.id}.jpg`} alt="" loading="lazy" /><span>{p.name}</span></button>
          ))}</div>
        </section>
        <section>
          <h2>Who's in it <small>up to three, or your own picture</small></h2>
          <div className="q-row">
            <button className="q-who add" onClick={() => file.current?.click()}><span>＋</span><b>Picture</b></button>
            <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files) on.files(e.target.files); e.target.value = ""; }} />
            {refs.map((r) => <button key={r.key} className="q-who on" onClick={() => on.dropRef(r.key)} aria-label="Remove this picture"><img src={r.src} alt="" /><b>Remove</b></button>)}
            {cfg.cast.map((c) => { const has = s.cast.includes(c.id); return <button key={c.id} className={`q-who${has ? " on" : ""}`} aria-pressed={has} disabled={!has && s.cast.length >= 3} onClick={() => on.cast(c.id)}><img src={c.avatar} alt="" loading="lazy" /><b>{c.name}</b></button>; })}
          </div>
        </section>
        <section>
          <h2>What happens</h2>
          <textarea rows={6} maxLength={600} value={s.prompt} onChange={(e) => on.prompt(e.target.value)} placeholder="Who is there, where they are, what they do and how it feels." aria-label="What happens in the shot" />
        </section>
        <section className="q-opts">
          <div><h2>Length <small>30s needs Best quality</small></h2><div className="q-chips">{LENGTHS.map((d) => <button key={d} className={s.duration === d ? "on" : ""} disabled={d > 15 && resolution !== "1080p"} onClick={() => on.length(d)}>{d}s</button>)}</div></div>
          <div><h2>Shape</h2><div className="q-chips">{cfg.options.aspects.map((a) => <button key={a} className={aspect === a ? "on" : ""} onClick={() => on.aspect(a)}>{a}</button>)}</div></div>
          <div><h2>Quality</h2><div className="q-chips">{cfg.options.resolutions.map((r) => <button key={r} className={resolution === r ? "on" : ""} onClick={() => on.quality(r)}>{QUALITY[r] ?? r} <small>{r}</small></button>)}</div></div>
          <div>
            <h2>Voice-over</h2>
            {!voice ? <button className="q-chip" onClick={() => { setVoice(true); on.narrator({ voice: voices[0]?.[0] ?? "storyteller", text: "" }); }}>＋ Add a narrator</button> : (
              <div className="q-voice">
                <select value={s.narrator?.voice ?? voices[0]?.[0]} onChange={(e) => on.narrator({ voice: e.target.value, text: s.narrator?.text ?? "" })} aria-label="Narrator">{voices.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
                <input maxLength={140} value={s.narrator?.text ?? ""} onChange={(e) => on.narrator({ voice: s.narrator?.voice ?? voices[0][0], text: e.target.value })} placeholder="What the narrator says" aria-label="Narration" />
                <button onClick={() => { setVoice(false); on.narrator(null); }}>Remove</button>
              </div>
            )}
          </div>
        </section>
        <p className="q-note">Making a film from several shots? Open this page on a computer for the full timeline. Your shots will be there.</p>
        <div className="q-bar">
          {err && <p role="alert" onClick={on.clearErr}>{err.charAt(0).toUpperCase() + err.slice(1)}</p>}
          <button className="q-go" disabled={!!busy || !cfg.live} onClick={on.generate}>{busy || (cfg.live ? "Generate" : "Orders are paused")}{!busy && cfg.live && <span className="num">{fmt(price)}</span>}</button>
        </div>
      </>) : (
        <section className="q-mine">
          {!shots.length && <p className="q-note">{me ? "Your shots appear here as they're made." : "Sign in to see the shots you've made."}</p>}
          {shots.map((x) => (
            <article key={x.id} className={x.state}>
              {x.state === "done" && x.videoUrl ? <video src={x.videoUrl} poster={x.frameUrl} controls playsInline preload="none" /> : x.frameUrl && x.state !== "failed" ? <img src={x.frameUrl} alt="" /> : null}
              {(x.state === "frame" || x.state === "video") && <div className="q-prog"><span>{x.queued ? "Waiting for its turn" : x.state === "frame" ? "Drawing the first frame" : "Animating"}</span>{!x.queued && <b className="num">{progress(x)}%</b>}<i><em style={{ width: `${progress(x)}%` }} /></i>{x.queued && <button onClick={() => on.cancel(x.id)}>Cancel and refund {fmt(x.usd)}</button>}</div>}
              {x.state === "failed" && <div className="q-fail"><b>{x.reason?.title ?? "This shot failed"}</b><span>{x.reason?.tip} {fmt(x.usd)} is back in your credit.</span></div>}
              <p>{x.settings.prompt}</p>
              <footer><small className="num">{x.settings.duration}s, {x.settings.resolution}, {ago(x.createdAt)}</small>
                {x.state === "done" && <a href={studioApi.shotUrl(x.id)}><Icon name="download" size={15} />Save</a>}
                {(x.state === "done" || x.state === "failed") && <button onClick={() => { on.again(x); setTab("make"); }}>{x.state === "failed" ? "Edit and try again" : "Make another"}</button>}</footer>
            </article>
          ))}
        </section>
      )}
      {dialogs}
    </div>
  );
}
