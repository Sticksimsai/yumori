// Yume Studio: a director's tool for anime. Hidden route (/studio), not in the nav yet.
// Layout follows the generator pattern people already know: settings on the left, results on the right.
import { Crane } from "../components/crane";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import "../studio.css";
import { DEFAULT_SHOT, priceOf, SET_ANGLES, SET_CREDITS, setImage, studioApi, type Line, type Me, type Opt, type Scene, type SceneShot, type Shot, type ShotSettings, type StudioConfig, SCENE_CATS, SCENE_PRESETS, presetPrompt, type ScenePreset } from "../lib/studio";
import { short, useWallet } from "../lib/wallet";
import { WalletModal } from "../components/wallet-modal";

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Seconds since mount, ticking with animation frames (paused when the tab is hidden). */
export function useTick(on = true) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (reduced() || !on) return;
    let raf = 0, last = 0;
    const start = performance.now();
    const loop = (now: number) => { if (now - last > 33) { last = now; setT((now - start) / 1000); } raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [on]);
  return t;
}
export const label = (list: Opt[], id: string) => list.find((o) => o[0] === id)?.[1] ?? id;
export const fmt = (n: number) => `$${n.toFixed(2)}`;

// ── Live look: the set render with the atmosphere layered on top, before anything is paid for ──
const HAZE: Record<string, string> = { neutral: "220,224,232", warm: "255,176,92", cool: "120,170,255", violet: "176,120,255", toxic: "150,230,90" };
const LIGHT: Record<string, string> = {
  natural: "",
  rim: "radial-gradient(120% 90% at 50% 40%, transparent 55%, rgba(255,255,255,.28) 78%, transparent 92%)",
  neon: "linear-gradient(100deg, rgba(255,40,160,.35), transparent 40%, transparent 60%, rgba(40,220,255,.35))",
  candle: "radial-gradient(70% 70% at 50% 70%, rgba(255,150,60,.35), rgba(20,6,0,.55) 75%)",
  moon: "linear-gradient(180deg, rgba(150,180,255,.25), rgba(10,16,40,.35))",
  golden: "linear-gradient(200deg, rgba(255,190,90,.45), rgba(255,120,40,.12) 50%, rgba(40,10,0,.3))",
  silhouette: "radial-gradient(60% 60% at 50% 35%, rgba(255,240,220,.65), rgba(0,0,0,.7) 70%)",
};
const TIME: Record<string, string> = { dawn: "linear-gradient(180deg, rgba(255,160,190,.28), rgba(255,210,150,.1))", day: "", dusk: "linear-gradient(180deg, rgba(255,140,60,.35), rgba(120,40,90,.25))", night: "" };
const GRAIN = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='160' height='160' filter='url(%23n)' opacity='.55'/></svg>")`;
const TEXTURE: Record<string, CSSProperties> = {
  clean: {},
  grain: { backgroundImage: GRAIN, mixBlendMode: "overlay", opacity: 0.55 },
  paper: { backgroundImage: GRAIN, backgroundColor: "rgba(240,225,190,.22)", mixBlendMode: "multiply", opacity: 0.9 },
  halftone: { backgroundImage: "radial-gradient(rgba(0,0,0,.55) 30%, transparent 32%)", backgroundSize: "6px 6px", mixBlendMode: "multiply", opacity: 0.45 },
  vhs: { backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,.28) 0 1px, transparent 1px 3px)", boxShadow: "inset 3px 0 0 rgba(255,0,80,.25), inset -3px 0 0 rgba(0,200,255,.25)" },
  ink: { backgroundImage: "radial-gradient(120% 80% at 50% 120%, rgba(0,0,0,.6), transparent 60%)", filter: "contrast(1.4)", mixBlendMode: "multiply" },
};

export function Look({ s, t, big = false }: { s: ShotSettings; t: number; big?: boolean }) {
  const src = setImage(s.location, s.time, s.angle);
  const fog = ({ none: 0, haze: 0.18, fog: 0.42, dense: 0.7 } as Record<string, number>)[s.fog] ?? 0;
  const hz = HAZE[s.haze] ?? HAZE.neutral;
  const rays = s.volumetrics === "rays" || s.volumetrics === "beams";
  const n = big ? 36 : 14;
  const p = (i: number, speed: number) => ((i * 0.618 + t * speed) % 1 + 1) % 1;
  const drop = s.weather === "rain" || s.weather === "storm";
  const flakes = s.weather === "snow" || s.particles === "snow";
  const petals = s.weather === "sakura" || s.particles === "petals";
  return (
    <div className={`lk ${s.angle === "dutch" && !src ? "dutch" : ""}`}>
      {src ? <img src={src} alt="" draggable={false} /> : <div className="lk-blank"><span>Prompt only</span><small>No preset set: the scene comes from your words</small></div>}
      {TIME[s.time] && <i style={{ background: TIME[s.time], mixBlendMode: "soft-light" }} />}
      {LIGHT[s.lighting] && <i style={{ background: LIGHT[s.lighting], mixBlendMode: s.lighting === "silhouette" || s.lighting === "candle" ? "multiply" : "screen" }} />}
      {fog > 0 && <i style={{ background: `linear-gradient(0deg, rgba(${hz},${fog}) 0%, rgba(${hz},${fog * 0.75}) 45%, rgba(${hz},${fog * 0.25}) 100%)` }} />}
      {s.haze !== "neutral" && <i style={{ background: `rgba(${hz},.16)`, mixBlendMode: "color" }} />}
      {rays && <i className="lk-rays" style={{ background: `repeating-conic-gradient(from ${200 + 4 * Math.sin(t * 0.4)}deg at 78% -10%, rgba(255,250,230,${s.volumetrics === "beams" ? 0.22 : 0.12}) 0 2.5deg, transparent 2.5deg 7deg)` }} />}
      {s.volumetrics === "glow" && <i style={{ backdropFilter: "blur(6px) brightness(1.15)", WebkitMaskImage: "radial-gradient(circle, #000 0, transparent 70%)", opacity: 0.8 }} />}
      {s.particles === "dust" && Array.from({ length: n }, (_, i) => <b key={i} className="lk-p" style={{ left: `${p(i, 0.01) * 100}%`, top: `${(i * 37) % 100}%`, width: 3, height: 3, background: "rgba(255,245,220,.7)" }} />)}
      {(s.particles === "embers" || s.particles === "sparks") && Array.from({ length: n }, (_, i) => <b key={i} className="lk-p" style={{ left: `${(i * 53) % 100}%`, top: `${100 - p(i, s.particles === "sparks" ? 0.25 : 0.06) * 110}%`, width: s.particles === "sparks" ? 2 : 4, height: s.particles === "sparks" ? 7 : 4, background: "#ff9a3c", boxShadow: "0 0 8px #ff6a00" }} />)}
      {(flakes || petals) && Array.from({ length: n }, (_, i) => <b key={i} className="lk-p" style={{ left: `${((i * 41) % 100) + 3 * Math.sin(t + i)}%`, top: `${p(i, 0.05) * 105 - 5}%`, width: petals ? 7 : 4, height: petals ? 5 : 4, background: petals ? "#ffb7c9" : "#fff", borderRadius: petals ? "70% 0" : 99 }} />)}
      {drop && Array.from({ length: n * 2 }, (_, i) => <b key={i} className="lk-p" style={{ left: `${(i * 29) % 100}%`, top: `${p(i, 0.9) * 110 - 10}%`, width: 1, height: 18, background: "rgba(200,220,255,.55)", transform: "rotate(12deg)" }} />)}
      {s.weather === "mist" && <i style={{ background: "linear-gradient(0deg, rgba(230,235,240,.4), transparent 60%)" }} />}
      {s.weather === "storm" && Math.sin(t * 1.7) > 0.985 && <i style={{ background: "rgba(220,230,255,.5)" }} />}
      {s.texture !== "clean" && <i style={TEXTURE[s.texture]} />}
    </div>
  );
}

const STAGES = ["Storyboard", "Linework", "Colour", "Motion", "Finish"];
type Sheet = null | "sets" | "angle" | "move" | "lib" | "cast" | "voice" | "presets";
type SettingKey = "time" | "weather" | "fog" | "haze" | "lighting" | "volumetrics" | "particles" | "texture" | "style";
/** Example of a look preset, pre-rendered on one reference frame so every card is comparable. */
export const presetImg = (group: string, id: string) => `/studio/presets/${group}-${id}.jpg`;

// ── Page ──────────────────────────────────────────────────────────────────
export default function Studio() {
  const wallet = useWallet();
  const [cfg, setCfg] = useState<StudioConfig | null>(null);
  const [cfgErr, setCfgErr] = useState("");
  const [me, setMe] = useState<Me | null>(null);
  const [s, setS] = useState<ShotSettings>(DEFAULT_SHOT);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [lib, setLib] = useState("times");
  const t = useTick();
  const [shots, setShots] = useState<Record<string, Shot>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [scene, setScene] = useState<{ id?: string; title: string; aspect: string; shots: SceneShot[] }>({ title: "Untitled scene", aspect: "16:9", shots: [] });
  const [sceneState, setSceneState] = useState<Scene["export"]>({ state: "none" });
  const [view, setView] = useState<"create" | "scene">("create");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [funds, setFunds] = useState(false);
  const [sound, setSound] = useState(false);
  const [preset, setPreset] = useState<string | null>(null);
  const [pcat, setPcat] = useState<(typeof SCENE_CATS)[number] | "All">("All");
  const [presetText, setPresetText] = useState("");
  const set = <K extends keyof ShotSettings>(k: K, v: ShotSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  /** Pick a scene preset: its prompt (with the cast's names) and the camera and atmosphere it needs. Looks it does not set go back to neutral. */
  const applyPreset = (p: ScenePreset) => {
    setSelected(null);
    setPreset(p.id);
    setS((x) => {
      const names = x.cast.map((id) => cfg?.cast.find((c) => c.id === id)?.name ?? id);
      const text = presetPrompt(p, names);
      setPresetText(text);
      return { ...x, fog: "none", haze: "neutral", volumetrics: "off", lighting: "natural", particles: "none", weather: "clear", texture: "clean", ...p.set, prompt: text };
    });
  };

  // When the cast changes and the prompt is still the preset's own text, put the new names in.
  useEffect(() => {
    const p = SCENE_PRESETS.find((x) => x.id === preset);
    if (!p || s.prompt !== presetText) return;
    const text = presetPrompt(p, s.cast.map((id) => cfg?.cast.find((c) => c.id === id)?.name ?? id));
    if (text !== s.prompt) { setPresetText(text); setS((x) => ({ ...x, prompt: text })); }
  }, [s.cast, preset, presetText, s.prompt, cfg]);
  useEffect(() => { document.title = "Yume Studio"; studioApi.config().then(setCfg).catch((e) => setCfgErr(e.message)); }, []);
  const load = useCallback((m: Me) => {
    setMe(m);
    setShots(Object.fromEntries(m.shots.map((x) => [x.id, x])));
    const latest = m.scenes[0];
    if (latest) { setScene({ id: latest.id, title: latest.title, aspect: latest.aspect, shots: latest.shots }); setSceneState(latest.export); }
  }, []);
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

  useEffect(() => {
    if (sceneState.state !== "rendering") return;
    const id = window.setInterval(() => studioApi.me().then((m) => { setMe(m); const sc = m.scenes.find((x) => x.id === scene.id); if (sc) setSceneState(sc.export); }).catch(() => {}), 4000);
    return () => window.clearInterval(id);
  }, [sceneState.state, scene.id]);

  const price = cfg ? priceOf(s, cfg) : 0;
  async function generate() {
    setErr("");
    if (s.prompt.trim().length < 8) { setErr("Describe the shot first: who, what, where."); return; }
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
  const castById = useMemo(() => Object.fromEntries((cfg?.cast ?? []).map((c) => [c.id, c])), [cfg]);
  const sceneShots = scene.shots.map((x) => ({ ...x, shot: shots[x.id] })).filter((x) => x.shot);
  const total = sceneShots.reduce((n, x) => n + x.shot.settings.duration, 0);
  const allDone = sceneShots.length > 0 && sceneShots.every((x) => x.shot.state === "done");
  const feed = Object.values(shots).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  if (!cfg) return <div className="st-loading">{cfgErr ? `Studio unavailable: ${cfgErr}` : "Opening the studio…"}</div>;
  const O = cfg.options;
  const groups: { key: string; field: SettingKey; title: string; hint: string; list: Opt[]; none: string | null; base: string }[] = [
    { key: "times", field: "time", title: "Time", hint: "Time of day sets the light and the sky.", list: O.times, none: null, base: "day" },
    { key: "weather", field: "weather", title: "Weather", hint: "Rain, snow, wind and storms, animated through the shot.", list: O.weather, none: "clear", base: "clear" },
    { key: "fog", field: "fog", title: "Fog", hint: "Atmospheric depth, from a light haze to dense fog.", list: O.fog.filter(([id]) => id !== "none"), none: "none", base: "none" },
    { key: "haze", field: "haze", title: "Haze", hint: "A colour cast in the air.", list: O.haze.filter(([id]) => id !== "neutral"), none: "neutral", base: "neutral" },
    { key: "lighting", field: "lighting", title: "Light", hint: "Lighting setups that change the mood of the frame.", list: O.lighting.filter(([id]) => id !== "natural"), none: "natural", base: "natural" },
    { key: "volumetrics", field: "volumetrics", title: "Rays", hint: "Light you can see in the air.", list: O.volumetrics.filter(([id]) => id !== "off"), none: "off", base: "off" },
    { key: "particles", field: "particles", title: "Particles", hint: "Things drifting through the air.", list: O.particles.filter(([id]) => id !== "none"), none: "none", base: "none" },
    { key: "textures", field: "texture", title: "Texture", hint: "A finish laid over the whole image.", list: O.textures.filter(([id]) => id !== "clean"), none: "clean", base: "clean" },
    { key: "styles", field: "style", title: "Style", hint: "The drawing style of the whole shot.", list: O.styles, none: null, base: "cel" },
  ];
  const phrase = (list: Opt[], id: string) => list.find((o) => o[0] === id)?.[2] ?? "";
  const inserts = groups.filter((g) => g.none === null || s[g.field] !== g.none).map((g) => ({
    group: g.key, field: g.field, id: String(s[g.field]), name: label(g.list.length ? g.list : [], String(s[g.field])), phrase: phrase(g.key === "fog" ? O.fog : g.key === "haze" ? O.haze : g.key === "lighting" ? O.lighting : g.key === "volumetrics" ? O.volumetrics : g.key === "particles" ? O.particles : g.key === "textures" ? O.textures : g.list, String(s[g.field])),
    none: g.none, clearable: g.none !== null,
  }));
  const loc = O.locations.find((o) => o[0] === s.location)?.[3];
  const compiled: { text: string; ins?: boolean }[] = [
    { text: s.prompt.trim() || "[your prompt]" },
    ...(loc ? [{ text: `Setting: ${loc}.`, ins: true }] : []),
    ...inserts.map((x) => ({ text: `${x.phrase}.`, ins: true })),
    { text: `Camera: ${phrase(O.angles, s.angle)}, ${phrase(O.lenses, s.lens)}; ${phrase(O.moves, s.move)}.`, ins: true },
    { text: `Mood: ${phrase(O.moods, s.mood)}.`, ins: true },
  ].filter((c) => c.text.replace(/[.,;: ]/g, ""));
  const pickOrder = ["weather", "lighting", "fog", "particles", "volumetrics", "haze", "textures", "styles", "times"];
  const shown = pickOrder.map((k) => inserts.find((x) => x.group === k)).find((x) => x && !(x.group === "styles" && x.id === "cel") && !(x.group === "times" && x.id === "day"));
  const exampleImg = shown ? presetImg(shown.group, shown.id) : "/studio/presets/base.jpg";
  const openLib = (key: string) => { setLib(key); setSheet("lib"); };
  const castNames = s.cast.map((id) => castById[id]?.name ?? id).join(", ");
  const cur = SCENE_PRESETS.find((x) => x.id === preset);

  return (
    <div className="st">
      <header className="st-top">
        <Link to="/" className="st-logo"><b>Yume</b><span>Studio</span></Link>
        <nav className="st-nav">
          <button className={view === "create" ? "on" : ""} onClick={() => setView("create")}>Create</button>
          <button className={view === "scene" ? "on" : ""} onClick={() => setView("scene")}>Scene <span className="num">{sceneShots.length}</span></button>
        </nav>
        <span className="st-beta">Preview</span>
        <div className="st-top-r">
          {me ? (
            <button className="st-credits" onClick={() => setFunds(true)}><span className="num">{fmt(me.usd)}</span><em>Add funds</em></button>
          ) : (
            <button className="st-credits" onClick={() => ensureSignedIn().catch((e) => setErr(e.message))}><em>{wallet ? "Sign in" : "Connect wallet"}</em></button>
          )}
          {wallet && <span className="st-wallet num">{short(wallet)}</span>}
        </div>
      </header>

      {/* ── Left: the generator panel ── */}
      <aside className="st-panel">
        <div className="st-panel-scroll">
          <button className="st-model" onClick={() => openLib("styles")}>
            <span className="st-model-ic" />
            <span><b>Yume Anime</b><small>{label(O.styles, s.style)} · {s.resolution} · {s.duration}s</small></span>
            <i className="st-chev" />
          </button>

          <button className="st-preset-pick" onClick={() => setSheet("presets")}>
            <img src={`/studio/scenes/${cur?.id ?? "showdown"}.jpg`} alt="" />
            <span><small>Scene preset</small><b>{cur ? <>{cur.name} <em>{cur.jp}</em></> : "Choose a scene"}</b></span>
            <i className="st-chev" />
          </button>

          <div className="st-prompt">
            <textarea maxLength={600} value={s.prompt} onChange={(e) => set("prompt", e.target.value)} placeholder="Describe any scene. Who is in it, where, what happens, how it feels." />
            {inserts.length > 0 && (
              <div className="st-inserts">
                {inserts.map((x) => (
                  <span key={x.group} className="st-ins" title={x.phrase}>
                    <button className="st-ins-main" onClick={() => openLib(x.group)}><img src={presetImg(x.group, x.id)} alt="" /><span>{x.name}</span></button>
                    {x.clearable && <button className="st-ins-x" aria-label={`Remove ${x.name}`} onClick={() => set(x.field, x.none as never)}>×</button>}
                  </span>
                ))}
              </div>
            )}
            <div className="st-prompt-bar">
              <button className="st-cast-btn" onClick={() => setSheet("cast")}>
                {s.cast.length ? s.cast.map((id) => <img key={id} src={castById[id]?.avatar} alt="" />) : <span className="st-plus">+</span>}
                <span>{s.cast.length ? castNames : "Cast"}</span>
              </button>
              <button className="st-cast-btn" onClick={() => setSheet("voice")}><span>{s.lines.filter((l) => l.jp).length ? `${s.lines.filter((l) => l.jp).length} line${s.lines.length > 1 ? "s" : ""}` : "Dialogue"}</span></button>
              <button className="st-cast-btn st-look-btn" onClick={() => openLib(lib)}><span className="st-plus">+</span><span>Look</span></button>
              <span className="num st-count">{s.prompt.length}/600</span>
            </div>
          </div>
          <details className="st-full">
            <summary>Full prompt</summary>
            <p>{compiled.map((c, i) => <span key={i} className={c.ins ? "ins" : ""}>{c.text} </span>)}</p>
          </details>

          {s.location === "custom" ? (
            <div className="st-anyscene">
              <div className="st-anyscene-h"><b>Any scene</b><small>Built from your prompt. Or start from a cinematic 3D set:</small></div>
              <div className="st-setpick">
                {O.locations.filter(([id]) => id !== "custom").map(([id, name]) => (
                  <button key={id} onClick={() => set("location", id)} title={name}><img src={setImage(id, s.time, "eye")} alt="" loading="lazy" /><span>{name}</span></button>
                ))}
              </div>
            </div>
          ) : (
            <div className="st-set">
              <button className="st-set-hero" onClick={() => setSheet("sets")} aria-label="Change set">
                <Look s={s} t={t} />
                <span className="st-set-name"><b>{label(O.locations, s.location)}</b><small>{SET_CREDITS[s.location] ? `by ${SET_CREDITS[s.location].author} · ` : ""}Change set</small></span>
              </button>
              <div className="st-set-angles" role="radiogroup" aria-label="Camera angle">
                {SET_ANGLES.map((a) => (
                  <button key={a} role="radio" aria-checked={s.angle === a} className={s.angle === a ? "on" : ""} onClick={() => set("angle", a)} title={label(O.angles, a)}>
                    <img src={setImage(s.location, s.time, a)} alt="" loading="lazy" /><span>{label(O.angles, a)}</span>
                  </button>
                ))}
              </div>
              <button className="st-set-remove" onClick={() => set("location", "custom")}>Remove set · any scene from prompt</button>
            </div>
          )}

          <div className="st-rows">
            <Row k="Camera move" v={label(O.moves, s.move)} onClick={() => setSheet("move")} thumb={<MoveIcon id={s.move} t={t} />} />
            <Row k="Angle" v={label(O.angles, s.angle)} onClick={() => setSheet("angle")} thumb={<AngleIcon id={s.angle} />} />
          </div>
          <Field k={<>Lens <b className="num">{s.lens}mm</b></>}><Seg list={O.lenses} v={s.lens} on={(v) => set("lens", v)} /></Field>
          <Field k="Duration"><Seg list={O.durations.map((d) => [String(d), `${d}s`] as Opt)} v={String(s.duration)} on={(v) => set("duration", Number(v))} /></Field>
          <div className="st-duo">
            <Field k="Quality"><Seg list={O.resolutions.map((r) => [r, r] as Opt)} v={s.resolution} on={(v) => set("resolution", v)} /></Field>
            <Field k="Aspect"><Seg list={O.aspects.map((r) => [r, r] as Opt)} v={s.aspect} on={(v) => set("aspect", v)} /></Field>
          </div>
        </div>

        <div className="st-gen-wrap">
          {err && <p className="st-err" role="alert">{err}</p>}
          <button className="st-gen" disabled={!!busy || !cfg.live} onClick={generate}>
            <span>{busy || (cfg.live ? "Generate" : "Studio offline")}</span>
            <small className="num">{fmt(price)}</small>
          </button>
        </div>

        {sheet && (
          <div className="st-sheet" role="dialog" aria-label="Options">
            <div className="st-sheet-h">
              <button className="st-back" onClick={() => setSheet(null)} aria-label="Back">‹</button>
              <b>{{ sets: "Cinematic sets", angle: "Camera angle", move: "Camera move", lib: "Look presets", cast: "Cast", voice: "Dialogue", presets: "Scene presets" }[sheet]}</b>
              <button className="st-done" onClick={() => setSheet(null)}>Done</button>
            </div>
            {sheet === "lib" && (
              <div className="st-libtabs" role="tablist">
                {groups.map((g) => (
                  <button key={g.key} role="tab" aria-selected={lib === g.key} className={lib === g.key ? "on" : ""} onClick={() => setLib(g.key)}>
                    {g.title}{g.none !== null && s[g.field] !== g.none ? <i /> : null}
                  </button>
                ))}
              </div>
            )}
            <div className="st-sheet-b">
              {sheet === "lib" && (() => {
                const g = groups.find((x) => x.key === lib)!;
                return (<>
                  <p className="st-note">{g.hint} Picking one adds it to your prompt.</p>
                  <div className="st-grid2">
                    {g.list.map(([id, name, phrase]) => (
                      <button key={id} className={`st-card${s[g.field] === id ? " on" : ""}`} onClick={() => set(g.field, (s[g.field] === id && g.none !== null ? g.none : id) as never)} title={phrase}>
                        <span className="st-card-m"><img src={presetImg(g.key, id)} alt="" loading="lazy" />{s[g.field] === id && <span className="st-card-tick">✓</span>}</span>
                        <b>{name}</b>
                      </button>
                    ))}
                  </div>
                </>);
              })()}
              {sheet === "sets" && (
                <div className="st-grid2">
                  {O.locations.map(([id, name]) => (
                    <button key={id} className={`st-card${s.location === id ? " on" : ""}`} onClick={() => { set("location", id); setSheet(null); }}>
                      <span className="st-card-m">{id === "custom" ? <span className="st-card-blank">Any scene</span> : <img src={setImage(id, s.time, "wide")} alt="" loading="lazy" />}</span>
                      <b>{name}</b>
                    </button>
                  ))}
                  <p className="st-note st-span">Each set is a real 3D scene, rendered from six camera positions by day and by night. The render you pick fixes the layout and perspective of your storyboard frame.</p>
                  <p className="st-note st-span st-credits-note">Sets from Sketchfab, licensed CC BY 4.0: {Object.values(SET_CREDITS).map((c, i) => <span key={c.url}>{i ? ", " : ""}<a href={c.url} target="_blank" rel="noreferrer">“{c.model}”</a> by {c.author}</span>)}.</p>
                </div>
              )}
              {sheet === "angle" && (
                <div className="st-grid2">
                  {O.angles.map(([id, name]) => (
                    <button key={id} className={`st-card${s.angle === id ? " on" : ""}`} onClick={() => { set("angle", id); setSheet(null); }}>
                      <span className="st-card-m">{s.location !== "custom" && (SET_ANGLES as readonly string[]).includes(id) ? <img src={setImage(s.location, s.time, id)} alt="" loading="lazy" /> : <span className="st-card-ic"><AngleIcon id={id} /></span>}</span>
                      <b>{name}</b>
                    </button>
                  ))}
                </div>
              )}
              {sheet === "move" && (
                <div className="st-grid2">
                  {O.moves.map(([id, name]) => (
                    <button key={id} className={`st-card${s.move === id ? " on" : ""}`} onClick={() => set("move", id)}>
                      <span className="st-card-m st-card-move">{s.location !== "custom" ? <img src={setImage(s.location, s.time, s.angle)} alt="" loading="lazy" /> : <img src={presetImg("times", s.time)} alt="" loading="lazy" />}<span className="st-card-ic"><MoveIcon id={id} t={t} /></span></span>
                      <b>{name}</b>
                    </button>
                  ))}
                  <div className="st-span">
                    <Field k="Animation"><Seg list={O.intensity} v={s.intensity} on={(v) => set("intensity", v)} /></Field>
                    <Field k="Speed"><Seg list={O.speeds} v={s.speed} on={(v) => set("speed", v)} /></Field>
                    <Field k="Mood"><Seg list={O.moods} v={s.mood} on={(v) => set("mood", v)} wrap /></Field>
                  </div>
                </div>
              )}
              {sheet === "presets" && (<>
                <CatTabs v={pcat} on={setPcat} />
                <PresetGrid cat={pcat} current={preset} compact onPick={(p) => { applyPreset(p); setSheet(null); }} />
              </>)}
              {sheet === "cast" && (<>
                <p className="st-note">Up to three. Characters stay on model from their key art. Name them in the prompt.</p>
                <div className="st-castgrid">{cfg.cast.map((c) => {
                  const on = s.cast.includes(c.id);
                  return (
                    <button key={c.id} className={on ? "on" : ""} onClick={() => set("cast", on ? s.cast.filter((x) => x !== c.id) : s.cast.length < 3 ? [...s.cast, c.id] : s.cast)}>
                      <img src={c.avatar} alt="" loading="lazy" /><b>{c.name}</b>{c.ticker && <small className="num">${c.ticker}</small>}
                    </button>
                  );
                })}</div>
              </>)}
              {sheet === "voice" && (<>
                {!s.cast.length && <p className="st-note">Add characters in <button className="tl" onClick={() => setSheet("cast")}>Cast</button> to give them lines.</p>}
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
                    <input maxLength={60} placeholder="Japanese line, e.g. 「……消えないで。」" value={l.jp} onChange={(e) => set("lines", s.lines.map((x, j) => (j === i ? { ...x, jp: e.target.value } : x)))} />
                    <input maxLength={100} placeholder="English subtitle (for you)" value={l.en} onChange={(e) => set("lines", s.lines.map((x, j) => (j === i ? { ...x, en: e.target.value } : x)))} />
                  </div>
                ))}
                {s.cast.length > 0 && s.lines.length < 4 && <button className="st-add" onClick={() => set("lines", [...s.lines, { speaker: s.cast[0], jp: "", en: "", emotion: "calm" } as Line])}>+ Add line</button>}
                <label className="st-toggle"><span>Lip sync</span><input type="checkbox" checked={s.lipSync} onChange={(e) => set("lipSync", e.target.checked)} /><i /></label>
              </>)}
            </div>
          </div>
        )}
      </aside>

      {/* ── Right: preview and generations ── */}
      <main className="st-main">
        {view === "create" ? (<>
          <section className="st-stage" aria-label="Preview">
            {sel?.state === "done" && sel.videoUrl ? (
              <video key={sel.videoUrl} src={sel.videoUrl} poster={sel.frameUrl} autoPlay loop playsInline muted={!sound} />
            ) : sel?.frameUrl ? (
              <img className="st-stage-img" src={sel.frameUrl} alt="Storyboard frame" />
            ) : !sel && s.location === "custom" ? (
              <img className="st-stage-img" src={cur && s.prompt === presetText ? `/studio/scenes/${cur.id}.jpg` : exampleImg} alt="Example of the chosen scene" />
            ) : (
              <Look s={sel?.settings ?? s} t={t} big />
            )}
            <div className="st-stage-tl">
              <span className="st-pill">{sel ? (sel.state === "done" ? "Shot" : sel.state === "failed" ? "Failed" : "Rendering") : s.location === "custom" ? (cur && s.prompt === presetText ? `Example · ${cur.name}` : "Example look") : "Set preview"}</span>
              {!sel && <span className="st-pill ghost">{label(O.locations, s.location)} · {label(O.angles, s.angle)} · {label(O.moves, s.move)} · {s.lens}mm</span>}
            </div>
            {sel && (sel.state === "frame" || sel.state === "video") && (
              <div className="st-genov">
                <div className="st-stages">{STAGES.map((x, i) => <span key={x} className={(sel.state === "frame" ? i < 1 : i < 4) ? "on" : ""}>{x}</span>)}</div>
                <p>{sel.state === "frame" ? "Drawing the storyboard frame" : "Animating the shot"}. A few minutes; keep directing.</p>
              </div>
            )}
            {sel?.state === "failed" && <div className="st-genov"><p>This shot failed: {sel.error}</p><p className="lime">{fmt(sel.usd)} refunded</p></div>}
            {sel?.state === "done" && sel.settings.lines.length > 0 && <div className="st-subs"><div>{sel.settings.lines[0].jp}</div>{sel.settings.lines[0].en && <div className="mu">{sel.settings.lines[0].en}</div>}</div>}
            <div className="st-stage-bar">
              {sel && <button onClick={() => setSelected(null)}>New shot</button>}
              {sel && <button onClick={() => { setS(sel.settings); setSelected(null); }}>Reuse settings</button>}
              {sel?.state === "done" && <button onClick={() => setSound(!sound)}>{sound ? "Mute" : "Sound"}</button>}
              {sel?.videoUrl && <a href={sel.videoUrl} target="_blank" rel="noreferrer">Download</a>}
            </div>
          </section>

          <section className="st-gallery" aria-label="Scene presets">
            <div className="st-gallery-h">
              <div><b>Scene presets</b> <span className="kj">場面</span><small>Pick a shot. The prompt, camera and atmosphere are set for you; change anything after.</small></div>
              <CatTabs v={pcat} on={setPcat} />
            </div>
            <PresetGrid cat={pcat} current={preset} onPick={applyPreset} />
          </section>

          <section className="st-feed" aria-label="Your generations">
            <div className="st-feed-h"><b>Generations</b><span className="mu num">{feed.length}</span></div>
            {feed.length === 0 ? (
              <p className="st-empty">Nothing yet. Describe any scene, add looks, then Generate. Every shot you make lands here.</p>
            ) : (
              <div className="st-feed-grid">
                {feed.map((x) => (
                  <GenCard key={x.id} shot={x} on={selected === x.id} label={`${label(O.locations, x.settings.location)} · ${label(O.moves, x.settings.move)}`} onClick={() => setSelected(x.id)}>
                    {!scene.shots.some((y) => y.id === x.id) && x.state !== "failed" && <button onClick={(e) => { e.stopPropagation(); setScene((sc) => ({ ...sc, shots: [...sc.shots, { id: x.id, transition: "cut" }] })); }}>+ Scene</button>}
                  </GenCard>
                ))}
              </div>
            )}
          </section>
        </>) : (
          <section className="st-scene" aria-label="Scene">
            <div className="st-scene-h">
              <input className="st-title" value={scene.title} onChange={(e) => setScene((sc) => ({ ...sc, title: e.target.value }))} aria-label="Scene title" />
              <span className="num mu">{sceneShots.length} shots · {total}s</span>
              {sceneState.state === "done" && scene.id ? (
                <a className="st-rend" href={studioApi.exportUrl(scene.id)}>Download scene</a>
              ) : (
                <button className="st-rend" disabled={!allDone || !cfg.exports || sceneState.state === "rendering" || !scene.id}
                  onClick={() => scene.id && studioApi.exportScene(scene.id).then((sc) => setSceneState(sc.export)).catch((e) => setErr(e.message))}>
                  {sceneState.state === "rendering" ? "Rendering…" : sceneState.state === "failed" ? "Retry render" : "Render scene"}
                </button>
              )}
            </div>
            {sceneShots.length === 0 && <p className="st-empty">Add shots from Generations with “+ Scene”, then order them and pick transitions. Render joins them into one film.</p>}
            <div className="st-scene-grid">
              {sceneShots.map((x, i) => (
                <div key={x.id} className="st-scene-item">
                  {i > 0 && (
                    <button className="st-tr" title="Transition" onClick={() => setScene((sc) => ({ ...sc, shots: sc.shots.map((y) => (y.id === x.id ? { ...y, transition: O.transitions[(O.transitions.findIndex((o) => o[0] === y.transition) + 1) % O.transitions.length][0] } : y)) }))}>
                      {label(O.transitions, x.transition)}
                    </button>
                  )}
                  <GenCard shot={x.shot} on={selected === x.id} label={`Shot ${i + 1} · ${x.shot.settings.duration}s`} onClick={() => { setSelected(x.id); setView("create"); }}>
                    <button aria-label="Move earlier" disabled={i === 0} onClick={(e) => { e.stopPropagation(); setScene((sc) => { const a = [...sc.shots]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; return { ...sc, shots: a }; }); }}>←</button>
                    <button aria-label="Move later" disabled={i === sceneShots.length - 1} onClick={(e) => { e.stopPropagation(); setScene((sc) => { const a = [...sc.shots]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; return { ...sc, shots: a }; }); }}>→</button>
                    <button aria-label="Remove from scene" onClick={(e) => { e.stopPropagation(); setScene((sc) => ({ ...sc, shots: sc.shots.filter((y) => y.id !== x.id) })); }}>✕</button>
                  </GenCard>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {funds && me && <Funds cfg={cfg} me={me} onClose={() => setFunds(false)} onDone={(usd) => setMe({ ...me, usd })} />}
      <WalletModal />
    </div>
  );
}

export function Row({ k, v, onClick, thumb }: { k: string; v: string; onClick: () => void; thumb?: ReactNode }) {
  return (
    <button className="st-row" onClick={onClick}>
      {thumb ? <span className="st-row-th">{thumb}</span> : null}
      <span className="st-row-t"><small>{k}</small><b>{v}</b></span>
      <i className="st-chev" />
    </button>
  );
}
export function Field({ k, children }: { k: ReactNode; children: ReactNode }) { return <div className="st-field"><div className="st-k">{k}</div>{children}</div>; }
export function Seg({ list, v, on, wrap = false }: { list: Opt[]; v: string; on: (v: string) => void; wrap?: boolean }) {
  return <div className={`st-seg${wrap ? " wrap" : ""}`}>{list.map(([id, name]) => <button key={id} className={v === id ? "on" : ""} onClick={() => on(id)}>{name}</button>)}</div>;
}
function GenCard({ shot, on, label: text, onClick, children }: { shot: Shot; on: boolean; label: string; onClick: () => void; children?: ReactNode }) {
  const st = { frame: "Storyboard…", video: "Animating…", done: `${shot.settings.duration}s`, failed: "Refunded" }[shot.state];
  return (
    <div className={`st-gc${on ? " on" : ""} s-${shot.state}`} onClick={onClick} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onClick()}>
      <div className="st-gc-m">
        {shot.state === "done" && shot.videoUrl ? <video src={shot.videoUrl} poster={shot.frameUrl} muted loop playsInline onMouseEnter={(e) => e.currentTarget.play().catch(() => {})} onMouseLeave={(e) => e.currentTarget.pause()} />
          : shot.frameUrl ? <img src={shot.frameUrl} alt="" /> : setImage(shot.settings.location, shot.settings.time, shot.settings.angle) ? <img src={setImage(shot.settings.location, shot.settings.time, shot.settings.angle)} alt="" className="dim" /> : <span className="st-gc-blank" />}
        <span className="st-gc-st num">{st}</span>
      </div>
      <div className="st-gc-b"><span>{text}</span><div className="st-gc-ctl">{children}</div></div>
      <p className="st-gc-p">{shot.settings.prompt}</p>
    </div>
  );
}


// ── Little drawings ───────────────────────────────────────────────────────
export function AngleIcon({ id }: { id: string }) {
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
export function MoveIcon({ id, t }: { id: string; t: number }) {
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

/** "Holders get $5 free": shown in Add funds while this wallet can still claim its holder credit. */
export function HolderClaim({ me, onDone }: { me: Me; onDone: (usd: number) => void }) {
  const h = me.holder;
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">(h?.claimed ? "done" : "idle");
  const [msg, setMsg] = useState("");
  if (!h?.on || (!h.open && !h.claimed)) return null;
  async function claim() {
    setState("busy"); setMsg("");
    try { const r = await studioApi.claimHolder(); onDone(r.usd); setState("done"); setMsg(`${fmt(r.credited)} added to your balance.`); }
    catch (e) { setState("error"); setMsg((e as Error).message); }
  }
  return (
    <div className={`st-holder${state === "done" ? " done" : ""}`}>
      <span className="st-holder-k"><Crane size={26} /></span>
      <div className="st-holder-t">
        <b>{state === "done" ? "Holder credit claimed" : `Holders get ${fmt(h.credit ?? 5)} free`}</b>
        <span>{state === "done" ? (msg || `${fmt(h.claimedUsd || h.credit || 5)} was added to this wallet.`) : msg || `For wallets that held ${(h.min ?? 0).toLocaleString("en-US")}+ $YUME at the snapshot. Once per wallet.`}</span>
      </div>
      {state !== "done" && <button className="st-gen" onClick={claim} disabled={state === "busy"}>{state === "busy" ? "Checking…" : "Claim"}</button>}
    </div>
  );
}

export function Funds({ cfg, me, onClose, onDone }: { cfg: StudioConfig; me: Me; onClose: () => void; onDone: (usd: number) => void }) {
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
        <HolderClaim me={me} onDone={onDone} />
        <div className="st-k">Add funds · USDC on Solana</div>
        <h2>Pay per shot. No subscription.</h2>
        <p className="mu">Studio credit <b className="num" style={{ color: "var(--fg)" }}>{fmt(me.usd)}</b>. Send USDC from your wallet to the Yume treasury and it is added to your studio credit as soon as the transfer confirms. Your wallet itself is only charged when you add funds.</p>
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

export function CatTabs({ v, on }: { v: string; on: (c: (typeof SCENE_CATS)[number] | "All") => void }) {
  return (
    <div className="st-cats" role="tablist">
      {(["All", ...SCENE_CATS] as const).map((c) => (
        <button key={c} role="tab" aria-selected={v === c} className={v === c ? "on" : ""} onClick={() => on(c)}>{c}</button>
      ))}
    </div>
  );
}

/** The preset gallery: example frame, name, what it does. Hover plays a slow push-in like a shot. */
export function PresetGrid({ cat, current, onPick, compact = false }: { cat: string; current: string | null; onPick: (p: ScenePreset) => void; compact?: boolean }) {
  const list = SCENE_PRESETS.filter((p) => cat === "All" || p.cat === cat);
  return (
    <div className={`st-pgrid${compact ? " compact" : ""}`}>
      {list.map((p) => (
        <button key={p.id} className={`st-pcard${current === p.id ? " on" : ""}`} onClick={() => onPick(p)} aria-pressed={current === p.id}>
          <span className="st-pcard-img"><img src={`/studio/scenes/${p.id}.jpg`} alt="" loading="lazy" /></span>
          <span className="st-pcard-jp">{p.jp}</span>
          {p.cast === 2 && <span className="st-pcard-duo">2 characters</span>}
          <span className="st-pcard-t"><b>{p.name}</b>{!compact && <small>{p.blurb}</small>}</span>
        </button>
      ))}
    </div>
  );
}
