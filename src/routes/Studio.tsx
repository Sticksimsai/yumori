// Yumori Studio: a director's tool for anime. Hidden route (/studio), not in the nav yet.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import "../studio.css";
import { DEFAULT_SHOT, priceOf, studioApi, type Line, type Me, type Opt, type Scene, type SceneShot, type Shot, type ShotSettings, type StudioConfig } from "../lib/studio";
import { short, useWallet } from "../lib/wallet";
import { WalletModal } from "../components/wallet-modal";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Seconds since mount, ticking with animation frames (paused when the tab is hidden). */
function useTick() {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (reduced()) return;
    let raf = 0, last = 0;
    const start = performance.now();
    const loop = (now: number) => { if (now - last > 33) { last = now; setT((now - start) / 1000); } raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return t;
}
const label = (list: Opt[], id: string) => list.find((o) => o[0] === id)?.[1] ?? id;

const LOC_COL: Record<string, [string, string]> = {
  frozen_lake: ["#7aa4c7", "#e6a4b4"], festival: ["#ff8a3d", "#3a1450"], forest: ["#1f6f5a", "#0d1530"], cathedral: ["#8c1c2c", "#12060a"], neon_city: ["#5a2ea6", "#0d1a3a"],
  rooftop: ["#3a4a5a", "#121820"], shrine: ["#c2412d", "#2a1a12"], classroom: ["#c9a46a", "#3a3020"], sky_ship: ["#6fb6e6", "#2a3a6a"], custom: ["#24252b", "#0c0d10"],
};
const TIME_TINT: Record<string, string> = { dawn: "#f3a6b8", day: "#ffffff", dusk: "#ff9a4a", night: "#1a2a6a" };

// ── Little drawings ───────────────────────────────────────────────────────
function AngleIcon({ id }: { id: string }) {
  const fig = (x: number, y: number, s: number) => (<g><circle cx={x} cy={y - 26 * s} r={6 * s} fill="currentColor" /><rect x={x - 7 * s} y={y - 19 * s} width={14 * s} height={20 * s} rx={5 * s} fill="currentColor" /></g>);
  const hz = (y: number) => <line x1="0" y1={y} x2="110" y2={y} stroke="currentColor" opacity=".35" />;
  const body: Record<string, ReactNode> = {
    low: <>{hz(58)}{fig(55, 60, 1.9)}</>, eye: <>{hz(38)}{fig(55, 58, 1.3)}</>, high: <>{hz(12)}{fig(55, 56, 0.9)}</>,
    bird: <><circle cx="55" cy="34" r="16" fill="none" stroke="currentColor" opacity=".35" /><circle cx="55" cy="34" r="7" fill="currentColor" /></>,
    dutch: <g transform="rotate(-14 55 34)">{hz(40)}{fig(55, 60, 1.3)}</g>,
    ots: <><rect x="8" y="20" width="34" height="48" rx="14" fill="currentColor" opacity=".3" />{fig(74, 60, 1.1)}</>,
    closeup: <><circle cx="55" cy="40" r="24" fill="currentColor" /><rect x="20" y="62" width="70" height="10" rx="5" fill="currentColor" /></>,
    wide: <>{hz(44)}{fig(55, 52, 0.55)}<path d="M0 44 L20 30 L36 44 M70 44 L88 26 L110 44" fill="none" stroke="currentColor" opacity=".4" /></>,
  };
  return <svg viewBox="0 0 110 68" aria-hidden="true">{body[id]}</svg>;
}
function MoveIcon({ id, t }: { id: string; t: number }) {
  const p = (t * 0.7) % 1;
  const cam = (x: number, y: number) => (<g transform={`translate(${x} ${y})`}><rect x="-7" y="-5" width="14" height="10" rx="2" fill="currentColor" /><path d="M7 -3 L12 -6 L12 6 L7 3Z" fill="currentColor" /></g>);
  const fig = <g opacity=".45"><circle cx="48" cy="22" r="5" fill="currentColor" /><rect x="42" y="28" width="12" height="16" rx="5" fill="currentColor" /></g>;
  const dash = (d: string) => <path d={d} fill="none" stroke="currentColor" strokeDasharray="3 3" opacity=".55" />;
  const a = p * Math.PI * 2;
  const body: Record<string, ReactNode> = {
    static: <>{fig}{cam(14, 36)}</>,
    dolly_in: <>{fig}{dash("M8 36 L34 36")}{cam(8 + 24 * p, 36)}</>,
    dolly_out: <>{fig}{dash("M8 36 L34 36")}{cam(32 - 24 * p, 36)}</>,
    crane_up: <>{fig}{dash("M14 54 L14 8")}{cam(14, 54 - 46 * p)}</>,
    orbit: <>{fig}<ellipse cx="48" cy="36" rx="34" ry="12" fill="none" stroke="currentColor" strokeDasharray="3 3" opacity=".55" />{cam(48 + 34 * Math.cos(a), 36 + 12 * Math.sin(a))}</>,
    tracking: <>{dash("M6 52 L90 52")}<g transform={`translate(${-30 + 60 * p} 0)`}>{fig}</g>{cam(18 + 60 * p, 52)}</>,
    crash_zoom: (() => { const s = 1 - 0.7 * p; return <>{fig}<rect x={48 - 40 * s} y={33 - 26 * s} width={80 * s} height={52 * s} fill="none" stroke="currentColor" strokeWidth="2" /></>; })(),
    dolly_zoom: <>{fig}{[0, 1, 2, 3].map((i) => <line key={i} x1={48} y1={33} x2={i < 2 ? 4 : 92} y2={i % 2 ? 6 + 10 * p : 60 - 10 * p} stroke="currentColor" opacity=".5" />)}</>,
    bullet_time: <><g opacity={0.35 + 0.65 * (1 - p)}>{fig}</g>{dash("M14 36 A34 14 0 0 1 82 36")}{cam(48 + 34 * Math.cos(Math.PI + p * Math.PI), 36 + 14 * Math.sin(Math.PI + p * Math.PI))}</>,
    fpv: <>{dash("M6 10 Q40 10 48 36 T90 54")}{cam(6 + 84 * p, 10 + 44 * p * p)}</>,
    whip_pan: <>{fig}<path d={`M12 50 Q48 ${50 - 30 * Math.sin(p * Math.PI)} 84 50`} fill="none" stroke="currentColor" strokeWidth="2" opacity=".6" />{cam(48, 52)}</>,
    handheld: <>{fig}{cam(48 + 4 * Math.sin(t * 13), 54 + 3 * Math.cos(t * 17))}</>,
  };
  return <svg viewBox="0 0 96 62" aria-hidden="true">{body[id]}</svg>;
}

/** Pre-visualisation: a stage that reacts to the shot settings before anything is paid for. */
function Previz({ s, t }: { s: ShotSettings; t: number }) {
  const [c0, c1] = LOC_COL[s.location] ?? LOC_COL.custom;
  const hz = ({ low: 470, eye: 330, high: 170, bird: 120, dutch: 330, ots: 330, closeup: 300, wide: 360 } as Record<string, number>)[s.angle] ?? 330;
  const sc = ({ low: 1.5, eye: 1, high: 0.7, bird: 0.6, closeup: 2.4, wide: 0.45 } as Record<string, number>)[s.angle] ?? 1;
  const rot = s.angle === "dutch" ? -10 : 0;
  const n = Math.max(1, s.cast.length), base = hz + 230 * sc, cy0 = base - 90 * sc;
  const lp = (t * 0.6) % 1;
  const camG = (x: number, y: number) => (<g transform={`translate(${x} ${y})`}><circle r="22" fill="#c2f433" /><rect x="-12" y="-8" width="24" height="16" rx="3" fill="#1a2306" /></g>);
  const path = (d: string) => <path d={d} fill="none" stroke="#c2f433" strokeWidth="4" strokeDasharray="14 10" />;
  let move: ReactNode = null;
  switch (s.move) {
    case "dolly_in": case "dolly_out": { const q = s.move === "dolly_in" ? lp : 1 - lp; move = <>{path(`M660 720 L660 ${cy0 + 160}`)}{camG(660, 720 - (720 - cy0 - 160) * q)}</>; break; }
    case "crane_up": move = <>{path(`M200 ${base} L200 120`)}{camG(200, base - (base - 120) * lp)}</>; break;
    case "orbit": { const a = lp * Math.PI * 2; move = <><ellipse cx="660" cy={cy0} rx="360" ry="120" fill="none" stroke="#c2f433" strokeWidth="4" strokeDasharray="14 10" />{camG(660 + 360 * Math.cos(a), cy0 + 120 * Math.sin(a))}</>; break; }
    case "tracking": move = <>{path(`M120 ${base + 60} L1200 ${base + 60}`)}{camG(120 + 1080 * lp, base + 60)}</>; break;
    case "crash_zoom": { const q = 1 - 0.75 * ((t * 1.2) % 1); move = <rect x={660 - 560 * q} y={cy0 - 300 * q} width={1120 * q} height={600 * q} fill="none" stroke="#c2f433" strokeWidth="4" />; break; }
    case "dolly_zoom": move = <>{[0, 1, 2, 3].map((i) => <line key={i} x1="660" y1={cy0} x2={i < 2 ? 0 : 1320} y2={i % 2 ? 40 + 120 * lp : 700 - 120 * lp} stroke="#c2f433" strokeWidth="3" opacity=".7" />)}</>; break;
    case "bullet_time": { const a = Math.PI + lp * Math.PI; move = <>{path(`M300 ${cy0} A360 120 0 0 1 1020 ${cy0}`)}{camG(660 + 360 * Math.cos(a), cy0 + 120 * Math.sin(a))}{Array.from({ length: 16 }, (_, i) => <rect key={i} x={200 + ((i * 97) % 920)} y={120 + ((i * 53) % 300)} width="10" height="10" fill="#dff3ff" opacity=".7" transform={`rotate(${i * 25} ${200 + ((i * 97) % 920)} ${120 + ((i * 53) % 300)})`} />)}</>; break; }
    case "fpv": move = <>{path("M40 60 Q500 60 660 300 T1280 700")}{camG(40 + 1240 * lp, 60 + 640 * lp * lp)}</>; break;
    case "whip_pan": move = <>{path(`M200 ${cy0} Q660 ${cy0 - 260} 1120 ${cy0}`)}{camG(200 + 920 * lp, cy0 - 260 * Math.sin(lp * Math.PI) * 0.9)}</>; break;
    case "handheld": move = camG(660 + 14 * Math.sin(t * 9), 690 + 10 * Math.cos(t * 11)); break;
  }
  return (
    <svg className="st-previz" viewBox="0 0 1320 742" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="pz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={c0} stopOpacity=".6" /><stop offset="1" stopColor={c1} stopOpacity=".95" /></linearGradient></defs>
      <rect width="1320" height="742" fill="#0c0d10" /><rect width="1320" height="742" fill="url(#pz)" />
      <rect width="1320" height="742" fill={TIME_TINT[s.time] ?? "#fff"} opacity=".08" />
      <g transform={`rotate(${rot} 660 371)`}>
        {Array.from({ length: 21 }, (_, i) => <line key={`v${i}`} x1={660 + (i - 10) * 40} y1={hz} x2={660 + (i - 10) * 260} y2={hz + 900} stroke="#fff" strokeOpacity=".12" />)}
        {Array.from({ length: 9 }, (_, j) => { const y = hz + Math.pow(j / 8, 1.9) * 500; return <line key={`h${j}`} x1="-200" y1={y} x2="1520" y2={y} stroke="#fff" strokeOpacity=".12" />; })}
        <line x1="-200" y1={hz} x2="1520" y2={hz} stroke="#fff" strokeOpacity=".35" strokeWidth="2" />
        {Array.from({ length: n }, (_, i) => (
          <g key={i} transform={`translate(${660 + (i - (n - 1) / 2) * 160 * Math.min(sc, 1.4)} ${base}) scale(${sc})`} opacity=".9">
            <circle cx="0" cy="-150" r="28" fill="#efeeea" /><rect x="-34" y="-118" width="68" height="118" rx="26" fill="#efeeea" /><ellipse cx="0" cy="4" rx="50" ry="10" fill="#000" opacity=".35" />
          </g>
        ))}
        {s.weather === "rain" && Array.from({ length: 40 }, (_, i) => { const x = (i * 71 + t * 600) % 1400 - 40, y = (i * 137 + t * 900) % 800 - 40; return <line key={i} x1={x} y1={y} x2={x - 8} y2={y + 30} stroke="#cde" strokeOpacity=".5" />; })}
        {(s.weather === "snow" || s.weather === "sakura") && Array.from({ length: 36 }, (_, i) => <circle key={i} cx={(i * 97 + 40 * Math.sin(t + i)) % 1320} cy={(i * 59 + t * 60) % 742} r="4" fill={s.weather === "sakura" ? "#ffb7c9" : "#fff"} opacity=".7" />)}
        {move}
      </g>
    </svg>
  );
}

const fmt = (n: number) => `$${n.toFixed(2)}`;
const STAGES = ["構想", "下書き", "線画", "彩色", "仕上げ"];

// ── Page ──────────────────────────────────────────────────────────────────
export default function Studio() {
  const t = useTick();
  const wallet = useWallet();
  const [cfg, setCfg] = useState<StudioConfig | null>(null);
  const [cfgErr, setCfgErr] = useState("");
  const [me, setMe] = useState<Me | null>(null);
  const [s, setS] = useState<ShotSettings>(DEFAULT_SHOT);
  const [tab, setTab] = useState<"prompt" | "cast" | "camera" | "voice" | "output">("prompt");
  const [shots, setShots] = useState<Record<string, Shot>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [scene, setScene] = useState<{ id?: string; title: string; aspect: string; shots: SceneShot[] }>({ title: "Untitled scene", aspect: "16:9", shots: [] });
  const [sceneState, setSceneState] = useState<Scene["export"]>({ state: "none" });
  const [bottom, setBottom] = useState<"timeline" | "library">("timeline");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [funds, setFunds] = useState(false);
  const [sound, setSound] = useState(false);
  const set = <K extends keyof ShotSettings>(k: K, v: ShotSettings[K]) => setS((x) => ({ ...x, [k]: v }));

  useEffect(() => { document.title = "Yumori Studio 夢森"; studioApi.config().then(setCfg).catch((e) => setCfgErr(e.message)); }, []);
  const load = useCallback((m: Me) => {
    setMe(m);
    setShots(Object.fromEntries(m.shots.map((x) => [x.id, x])));
    const latest = m.scenes[0];
    if (latest) { setScene({ id: latest.id, title: latest.title, aspect: latest.aspect, shots: latest.shots }); setSceneState(latest.export); }
  }, []);
  // Resume a session silently when the wallet is already connected and signed in before.
  useEffect(() => { if (wallet && !me) studioApi.me().then(load).catch(() => {}); }, [wallet, me, load]);

  async function ensureSignedIn() {
    if (me && me.wallet === wallet) return me;
    setBusy("Signing in…");
    try { const m = await studioApi.signIn(); load(m); return m; } finally { setBusy(""); }
  }

  // Poll shots that are still being made.
  const active = Object.values(shots).filter((x) => x.state === "frame" || x.state === "video");
  useEffect(() => {
    if (!active.length) return;
    const id = window.setInterval(async () => {
      for (const a of active) {
        try {
          const n = await studioApi.shot(a.id);
          setShots((cur) => ({ ...cur, [n.id]: n }));
          if (n.state === "failed") studioApi.me().then((m) => setMe(m)).catch(() => {});
        } catch { /* try again next round */ }
      }
    }, 4000);
    return () => window.clearInterval(id);
  }, [active.map((a) => a.id + a.state).join()]);

  // Save the scene whenever its shots, order or transitions change.
  const sceneKey = JSON.stringify([scene.title, scene.aspect, scene.shots]);
  const saving = useRef<number>();
  useEffect(() => {
    if (!me || !scene.shots.length) return;
    window.clearTimeout(saving.current);
    saving.current = window.setTimeout(() => {
      studioApi.saveScene(scene).then((sc) => { setScene((cur) => ({ ...cur, id: sc.id })); setSceneState(sc.export); }).catch((e) => setErr(e.message));
    }, 700);
  }, [sceneKey, me?.wallet]);

  // Poll the export while it renders.
  useEffect(() => {
    if (sceneState.state !== "rendering") return;
    const id = window.setInterval(() => studioApi.me().then((m) => { setMe(m); const sc = m.scenes.find((x) => x.id === scene.id); if (sc) setSceneState(sc.export); }).catch(() => {}), 4000);
    return () => window.clearInterval(id);
  }, [sceneState.state, scene.id]);

  const price = cfg ? priceOf(s, cfg) : 0;
  async function generate() {
    setErr("");
    if (s.prompt.trim().length < 8) { setTab("prompt"); setErr("Describe the shot first: who, what, where."); return; }
    try {
      const m = await ensureSignedIn();
      if (m.usd < price) { setFunds(true); return; }
      setBusy("Ordering shot…");
      const shot = await studioApi.order(s);
      setShots((cur) => ({ ...cur, [shot.id]: shot }));
      setScene((sc) => ({ ...sc, aspect: sc.shots.length ? sc.aspect : s.aspect, shots: [...sc.shots, { id: shot.id, transition: "cut" }] }));
      setSelected(shot.id);
      setMe(await studioApi.me());
    } catch (e) {
      const ex = e as Error & { code?: string };
      if (ex.code === "insufficient_balance") setFunds(true);
      else setErr(ex.message);
    } finally { setBusy(""); }
  }

  const sel = selected ? shots[selected] : null;
  const view = sel?.settings ?? s;
  const castById = useMemo(() => Object.fromEntries((cfg?.cast ?? []).map((c) => [c.id, c])), [cfg]);
  const sceneShots = scene.shots.map((x) => ({ ...x, shot: shots[x.id] })).filter((x) => x.shot);
  const total = sceneShots.reduce((n, x) => n + x.shot.settings.duration, 0);
  const allDone = sceneShots.length > 0 && sceneShots.every((x) => x.shot.state === "done");

  if (!cfg) return <div className="st-loading">{cfgErr ? `Studio unavailable: ${cfgErr}` : <><span className="kj">夢森</span>Opening the studio…</>}</div>;
  const O = cfg.options;
  const tags = [label(O.locations, view.location) !== "Prompt only" && label(O.locations, view.location), label(O.angles, view.angle), label(O.moves, view.move), `${view.lens}mm`, label(O.styles, view.style)].filter(Boolean).join(" · ");

  return (
    <div className="st">
      <header className="st-top">
        <Link to="/" className="st-logo"><span className="kj">夢森</span><b>Yumori Studio</b></Link>
        <span className="st-beta">PREVIEW</span>
        <input className="st-title" value={scene.title} onChange={(e) => setScene((sc) => ({ ...sc, title: e.target.value }))} aria-label="Scene title" />
        <div className="st-top-r">
          {me ? (
            <button className="st-credits" onClick={() => setFunds(true)}><i>$</i><b className="num">{fmt(me.usd)}</b><span>USDC · Add funds</span></button>
          ) : (
            <button className="st-credits" onClick={() => ensureSignedIn().catch((e) => setErr(e.message))}><i>$</i><span>{wallet ? "Sign in" : "Connect wallet"}</span></button>
          )}
          {wallet && <span className="st-wallet num">{short(wallet)}</span>}
        </div>
      </header>

      <aside className="st-insp">
        <div className="st-tabs" role="tablist">
          {(["prompt", "cast", "camera", "voice", "output"] as const).map((k) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{{ prompt: "Prompt", cast: "Cast", camera: "Camera", voice: "Voice", output: "Look" }[k]}</button>
          ))}
        </div>
        <div className="st-pane">
          {tab === "prompt" && (<>
            <Lab>Prompt · 台本</Lab>
            <textarea className="st-ta" maxLength={600} value={s.prompt} onChange={(e) => set("prompt", e.target.value)} placeholder="What happens in this shot? A swordswoman leaps over a frozen lake as the ice shatters beneath her…" />
            <Lab>Location · 場所</Lab>
            <div className="st-tiles">{O.locations.map(([id, name, kj]) => (
              <button key={id} className={`st-tile${s.location === id ? " on" : ""}`} style={{ background: `linear-gradient(135deg, ${LOC_COL[id]?.[0]}, ${LOC_COL[id]?.[1]})` } as CSSProperties} onClick={() => set("location", id)}><small className="kj">{kj}</small><b>{name}</b></button>
            ))}</div>
            <Lab>Time of day</Lab><Chips list={O.times} v={s.time} on={(v) => set("time", v)} />
            <Lab>Weather</Lab><Chips list={O.weather} v={s.weather} on={(v) => set("weather", v)} />
            <Lab>Mood</Lab><Chips list={O.moods} v={s.mood} on={(v) => set("mood", v)} />
          </>)}
          {tab === "cast" && (<>
            <Lab>Cast · 出演 <em>up to 3</em></Lab>
            <div className="st-cast">{cfg.cast.map((c) => {
              const on = s.cast.includes(c.id);
              return (
                <button key={c.id} className={on ? "on" : ""} onClick={() => set("cast", on ? s.cast.filter((x) => x !== c.id) : s.cast.length < 3 ? [...s.cast, c.id] : s.cast)}>
                  <img src={c.avatar} alt="" loading="lazy" /><span>{c.name}</span>{c.ticker && <i className="num">${c.ticker}</i>}
                </button>
              );
            })}</div>
            <p className="st-note">Characters stay on model from their key art in every shot. Mention them in the prompt by name.</p>
          </>)}
          {tab === "camera" && (<>
            <Lab>Angle · 角度</Lab>
            <div className="st-angles">{O.angles.map(([id, name]) => <button key={id} className={s.angle === id ? "on" : ""} onClick={() => set("angle", id)}><AngleIcon id={id} />{name}</button>)}</div>
            <Lab>Camera move · カメラ <em>templates</em></Lab>
            <div className="st-moves">{O.moves.map(([id, name]) => <button key={id} className={s.move === id ? "on" : ""} onClick={() => set("move", id)}><MoveIcon id={id} t={t} />{name}</button>)}</div>
            <Lab>Lens <b className="num lime">{s.lens}mm</b></Lab>
            <div className="st-seg">{O.lenses.map(([id, name]) => <button key={id} className={s.lens === id ? "on" : ""} onClick={() => set("lens", id)}>{name}</button>)}</div>
            <Lab>Intensity</Lab><Chips list={O.intensity} v={s.intensity} on={(v) => set("intensity", v)} />
            <Lab>Speed</Lab><Chips list={O.speeds} v={s.speed} on={(v) => set("speed", v)} />
          </>)}
          {tab === "voice" && (<>
            <Lab>Lines · 台詞 <em>Japanese, lip-synced</em></Lab>
            {!s.cast.length && <p className="st-note">Add characters in <button className="st-link" onClick={() => setTab("cast")}>Cast</button> to give them lines.</p>}
            {s.lines.map((l, i) => (
              <div key={i} className="st-line">
                <div className="st-line-top">
                  <select value={l.speaker} onChange={(e) => set("lines", s.lines.map((x, j) => (j === i ? { ...x, speaker: e.target.value } : x)))}>
                    {s.cast.map((id) => <option key={id} value={id}>{castById[id]?.name ?? id}</option>)}
                  </select>
                  <select value={l.emotion} onChange={(e) => set("lines", s.lines.map((x, j) => (j === i ? { ...x, emotion: e.target.value } : x)))}>
                    {O.emotions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                  </select>
                  <button className="st-x" aria-label="Remove line" onClick={() => set("lines", s.lines.filter((_, j) => j !== i))}>✕</button>
                </div>
                <input className="kj" maxLength={60} placeholder="「……消えないで。」" value={l.jp} onChange={(e) => set("lines", s.lines.map((x, j) => (j === i ? { ...x, jp: e.target.value } : x)))} />
                <input maxLength={100} placeholder="English subtitle (for you)" value={l.en} onChange={(e) => set("lines", s.lines.map((x, j) => (j === i ? { ...x, en: e.target.value } : x)))} />
              </div>
            ))}
            {s.cast.length > 0 && s.lines.length < 4 && <button className="st-add" onClick={() => set("lines", [...s.lines, { speaker: s.cast[0], jp: "", en: "", emotion: "calm" } as Line])}>+ Add line</button>}
            <div className="st-wave" aria-hidden="true">{Array.from({ length: 48 }, (_, i) => <i key={i} style={{ height: s.lines.some((l) => l.jp) ? 8 + 40 * Math.abs(Math.sin(i * 0.7 + t * 6) * Math.sin(i * 0.23 + t * 2)) : 4 }} />)}</div>
            <label className="st-toggle"><span>Lip sync</span><input type="checkbox" checked={s.lipSync} onChange={(e) => set("lipSync", e.target.checked)} /><i /></label>
          </>)}
          {tab === "output" && (<>
            <Lab>Style · 画風</Lab>
            <div className="st-styles">{O.styles.map(([id, name]) => <button key={id} className={`sty-${id}${s.style === id ? " on" : ""}`} onClick={() => set("style", id)}>{name}</button>)}</div>
            <Lab>Length</Lab><div className="st-seg">{O.durations.map((d) => <button key={d} className={s.duration === d ? "on" : ""} onClick={() => set("duration", d)}>{d}s</button>)}</div>
            <Lab>Resolution</Lab><div className="st-seg">{O.resolutions.map((r) => <button key={r} className={s.resolution === r ? "on" : ""} onClick={() => set("resolution", r)}>{r}</button>)}</div>
            <Lab>Aspect</Lab><div className="st-seg">{O.aspects.map((r) => <button key={r} className={s.aspect === r ? "on" : ""} onClick={() => set("aspect", r)}>{r}</button>)}</div>
            <Lab>Pricing</Lab>
            <p className="st-note">${cfg.pricing.perSecond.toFixed(2)} a second at 720p ({cfg.pricing.resolution["480p"]}× at 480p, {cfg.pricing.resolution["1080p"]}× at 1080p), plus {fmt(cfg.pricing.frame)} for the storyboard frame{cfg.pricing.voice ? ` and ${fmt(cfg.pricing.voice)} when there are lines` : ""}. You only pay for shots you make. A failed shot is refunded automatically.</p>
          </>)}
        </div>
        <div className="st-gen-wrap">
          {err && <p className="st-err" role="alert">{err}</p>}
          <button className="st-gen" disabled={!!busy || !cfg.live} onClick={generate}>
            <span>{busy || (cfg.live ? "✦ Generate shot" : "Studio offline")}</span><small className="num">{fmt(price)}</small>
          </button>
        </div>
      </aside>

      <section className="st-pv" aria-label="Preview">
        {sel?.state === "done" && sel.videoUrl ? (
          <video key={sel.videoUrl} src={sel.videoUrl} poster={sel.frameUrl} autoPlay loop playsInline muted={!sound} controls={false} />
        ) : sel?.frameUrl ? (
          <img src={sel.frameUrl} alt="Storyboard frame" />
        ) : (
          <Previz s={view} t={t} />
        )}
        <span className={`st-tag l`} style={{ left: 16, top: 16 }}>{sel ? (sel.state === "done" ? "SHOT" : sel.state === "failed" ? "FAILED" : "RENDERING") : "PREVIZ"}</span>
        <span className="st-tag" style={{ right: 16, top: 16 }}>{tags}</span>
        {sel && (sel.state === "frame" || sel.state === "video") && (
          <div className="st-genov">
            <div className="num st-genov-k">{sel.state === "frame" ? "DRAWING THE STORYBOARD FRAME" : "ANIMATING THE SHOT"}</div>
            <div className="st-stages kj">{STAGES.map((x, i) => <span key={x} className={(sel.state === "frame" ? i < 2 : i < 4) ? "on" : ""}>{x}</span>)}</div>
            <p className="mu">Takes a few minutes. You can keep directing the next shot.</p>
          </div>
        )}
        {sel?.state === "failed" && <div className="st-genov"><div className="num st-genov-k">THIS SHOT FAILED</div><p className="mu">{sel.error}</p><p className="lime">{fmt(sel.usd)} refunded</p></div>}
        {sel?.state === "done" && view.lines.length > 0 && <div className="st-subs"><div className="kj">{view.lines[0].jp}</div>{view.lines[0].en && <div>{view.lines[0].en}</div>}</div>}
        <div className="st-pv-bar">
          {sel && <button onClick={() => setSelected(null)}>← New shot</button>}
          {sel && <button onClick={() => { setS(sel.settings); setSelected(null); }}>Remix settings</button>}
          {sel?.state === "done" && <button onClick={() => setSound(!sound)}>{sound ? "Sound on" : "Sound off"}</button>}
          {sel?.videoUrl && <a href={sel.videoUrl} target="_blank" rel="noreferrer">Download shot</a>}
        </div>
      </section>

      <section className="st-tl" aria-label="Multishot timeline">
        <div className="st-tl-h">
          <div className="st-tl-tabs">
            <button className={bottom === "timeline" ? "on" : ""} onClick={() => setBottom("timeline")}>Timeline · 絵コンテ</button>
            <button className={bottom === "library" ? "on" : ""} onClick={() => setBottom("library")}>Library ({Object.keys(shots).length})</button>
          </div>
          <div className="st-tl-r">
            <span className="num mu">{sceneShots.length} SHOTS · {total}s</span>
            {sceneState.state === "done" && scene.id ? (
              <a className="st-rend" href={studioApi.exportUrl(scene.id)}>↓ Download scene</a>
            ) : (
              <button className="st-rend" disabled={!allDone || !cfg.exports || sceneState.state === "rendering" || !scene.id}
                onClick={() => scene.id && studioApi.exportScene(scene.id).then((sc) => setSceneState(sc.export)).catch((e) => setErr(e.message))}>
                {sceneState.state === "rendering" ? "Rendering scene…" : sceneState.state === "failed" ? "Retry render" : "▶ Render scene"}
              </button>
            )}
          </div>
        </div>
        {bottom === "timeline" ? (
          <div className="st-lane">
            {sceneShots.length === 0 && <p className="st-empty">Your shots land here in order. Generate a shot, then build the scene shot by shot.</p>}
            {sceneShots.map((x, i) => (
              <div key={x.id} className="st-slot-wrap">
                {i > 0 && (
                  <button className="st-tr num" title="Transition" onClick={() => setScene((sc) => ({ ...sc, shots: sc.shots.map((y) => (y.id === x.id ? { ...y, transition: O.transitions[(O.transitions.findIndex((o) => o[0] === y.transition) + 1) % O.transitions.length][0] } : y)) }))}>
                    {label(O.transitions, x.transition).toUpperCase()}
                  </button>
                )}
                <ShotCard shot={x.shot} n={i + 1} on={selected === x.id} moves={O.moves} onClick={() => setSelected(x.id)}>
                  <button aria-label="Move earlier" disabled={i === 0} onClick={(e) => { e.stopPropagation(); setScene((sc) => { const a = [...sc.shots]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; return { ...sc, shots: a }; }); }}>◀</button>
                  <button aria-label="Move later" disabled={i === sceneShots.length - 1} onClick={(e) => { e.stopPropagation(); setScene((sc) => { const a = [...sc.shots]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; return { ...sc, shots: a }; }); }}>▶</button>
                  <button aria-label="Remove from scene" onClick={(e) => { e.stopPropagation(); setScene((sc) => ({ ...sc, shots: sc.shots.filter((y) => y.id !== x.id) })); }}>✕</button>
                </ShotCard>
              </div>
            ))}
          </div>
        ) : (
          <div className="st-lane">
            {Object.values(shots).length === 0 && <p className="st-empty">Every shot you make is kept here.</p>}
            {Object.values(shots).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((x) => (
              <ShotCard key={x.id} shot={x} on={selected === x.id} moves={O.moves} onClick={() => setSelected(x.id)}>
                {!scene.shots.some((y) => y.id === x.id) && x.state !== "failed" && <button onClick={(e) => { e.stopPropagation(); setScene((sc) => ({ ...sc, shots: [...sc.shots, { id: x.id, transition: "cut" }] })); }}>+ Scene</button>}
              </ShotCard>
            ))}
          </div>
        )}
      </section>

      {funds && me && <Funds cfg={cfg} me={me} onClose={() => setFunds(false)} onDone={(usd) => setMe({ ...me, usd })} />}
      <WalletModal />
    </div>
  );
}

function Lab({ children }: { children: ReactNode }) { return <div className="st-lab">{children}</div>; }
function Chips({ list, v, on }: { list: Opt[]; v: string; on: (v: string) => void }) {
  return <div className="st-chips">{list.map(([id, name]) => <button key={id} className={v === id ? "on" : ""} onClick={() => on(id)}>{name}</button>)}</div>;
}
function ShotCard({ shot, n, on, moves, onClick, children }: { shot: Shot; n?: number; on: boolean; moves: Opt[]; onClick: () => void; children?: ReactNode }) {
  const st = { frame: "FRAME", video: "ANIMATING", done: `${shot.settings.duration}s`, failed: "REFUNDED" }[shot.state];
  return (
    <div className={`st-slot${on ? " on" : ""} s-${shot.state}`} onClick={onClick} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onClick()}>
      <div className="st-th" style={shot.frameUrl ? { backgroundImage: `url(${shot.frameUrl})` } : undefined} />
      <b className="num">{n ? `SHOT ${String(n).padStart(2, "0")}` : new Date(shot.createdAt).toLocaleDateString()}</b>
      <span className="num st-mv">{label(moves, shot.settings.move).toUpperCase()}</span>
      <span className="num st-state">{st}</span>
      <div className="st-slot-ctl">{children}</div>
    </div>
  );
}

function Funds({ cfg, me, onClose, onDone }: { cfg: StudioConfig; me: Me; onClose: () => void; onDone: (usd: number) => void }) {
  const [amt, setAmt] = useState(25);
  const [state, setState] = useState<"idle" | "signing" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  const p = cfg.pricing;
  const shotsFor = Math.floor(amt / (p.perSecond * 5 + p.frame));
  async function go() {
    setState("signing"); setMsg("");
    try { const r = await studioApi.deposit(amt); onDone(r.usd); setState("done"); setMsg(`${fmt(r.credited)} added.`); }
    catch (e) { setState("error"); setMsg((e as Error).message); }
  }
  return (
    <div className="st-modal" role="dialog" aria-modal="true" aria-label="Add funds" onClick={onClose}>
      <div className="st-modal-in" onClick={(e) => e.stopPropagation()}>
        <div className="st-lab">Add funds · USDC on Solana</div>
        <h2>Pay per shot. No subscription.</h2>
        <p className="mu">Balance <b className="num" style={{ color: "var(--fg)" }}>{fmt(me.usd)}</b>. Send USDC from your wallet to the Yumori treasury and it is added to your balance as soon as the transfer confirms.</p>
        <div className="st-seg st-amt">{[10, 25, 50, 100].map((a) => <button key={a} className={amt === a ? "on" : ""} onClick={() => setAmt(a)}>${a}</button>)}</div>
        <label className="st-amt-in">Custom <input type="number" min={p.minDeposit} max={p.maxDeposit} value={amt} onChange={(e) => setAmt(Math.max(0, Number(e.target.value)))} /> USDC</label>
        <p className="mu num" style={{ fontSize: 12 }}>≈ {shotsFor} five-second 720p shots · treasury {cfg.treasury.slice(0, 4)}…{cfg.treasury.slice(-4)}</p>
        {msg && <p className={state === "error" ? "st-err" : "lime"}>{msg}</p>}
        <div className="st-modal-r">
          <button className="st-ghost" onClick={onClose}>{state === "done" ? "Close" : "Cancel"}</button>
          <button className="st-gen" style={{ height: 48 }} disabled={!cfg.deposits || state === "signing" || amt < p.minDeposit || amt > p.maxDeposit} onClick={go}>
            {state === "signing" ? "Confirm in your wallet…" : cfg.deposits ? `Deposit ${fmt(amt)}` : "Deposits offline"}
          </button>
        </div>
      </div>
    </div>
  );
}
