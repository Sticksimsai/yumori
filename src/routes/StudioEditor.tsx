// Yume Studio editor: a timeline editor for anime scenes, laid out like a video editor.
// Left: an icon rail that expands and opens a drawer of presets, looks, cast, media and audio.
// Centre: the monitor and the clip inspector. Bottom: the timeline, with a track for shots, references,
// dialogue and narration. Every clip is one shot; generating a clip orders that shot, and the finished
// clips are joined with their transitions into one film.
import { Crane } from "../components/crane";
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import "../studio.css";
import "../studio-editor.css";
import { DEFAULT_SHOT, lengthFor, priceOf, SCENE_PRESETS, presetPrompt, studioApi, type Line, type Me, type Opt, type Scene, type ScenePreset, type Shot, type ShotSettings, type StudioConfig } from "../lib/studio";
import { disconnect, reconnectLast, short, useWallet } from "../lib/wallet";
import { WalletModal } from "../components/wallet-modal";
import StudioQuick from "./StudioQuick";
import { AngleIcon, Funds, MoveIcon, Seg, fmt, label, presetImg, useTick } from "./Studio";

/** data: the image itself, kept in memory this session so an upload the server lost can be sent again (never saved to storage). */
type Ref = { key: string; src: string; value?: string; pending?: string; name: string; data?: string; expired?: boolean };
type Clip = { key: string; s: ShotSettings; preset?: string; refs: Ref[]; transition: string; shotId?: string };
type Project = { title: string; aspect: string; resolution: string; clips: Clip[]; sceneId?: string };
type Panel = "mine" | "presets" | "looks" | "cast" | "media" | "audio" | "export";
type Drag = { kind: "preset"; id: string } | { kind: "ref"; src: string; value?: string; name: string } | { kind: "cast"; id: string } | { kind: "clip"; key: string };

const STORE = "yumori.studio.project.v1";
const MEDIA = "yumori.studio.media.v1";
const DURATIONS = [4, 5, 8, 10, 15, 30];
const uid = () => Math.random().toString(36).slice(2, 10);
const newClip = (over: Partial<ShotSettings> = {}): Clip => ({ key: uid(), s: { ...DEFAULT_SHOT, framing: "auto", narrator: null, refs: [], ...over }, refs: [], transition: "cut" });
const tc = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.floor(sec % 60)).padStart(2, "0")}.${String(Math.floor((sec % 1) * 10))}`;
const DRAG = "application/x-yumori";
const TOUR = "yumori.studio.tour.v1";
const setDrag = (e: DragEvent, d: Drag) => { e.dataTransfer.setData(DRAG, JSON.stringify(d)); e.dataTransfer.effectAllowed = "copyMove"; };
const getDrag = (e: DragEvent): Drag | null => { try { return JSON.parse(e.dataTransfer.getData(DRAG)); } catch { return null; } };

/** Shrink a picked or dropped image to a JPEG of at most 1024px, small enough to upload as a reference. */
async function toJpeg(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const k = Math.min(1, 1024 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    for (const q of [0.86, 0.75, 0.62]) { const d = c.toDataURL("image/jpeg", q); if (d.length < 520_000) return d; }
    return c.toDataURL("image/jpeg", 0.5);
  } finally { URL.revokeObjectURL(url); }
}

const ICONS: Record<Panel | "logo", ReactNode> = {
  logo: <span className="ed-logo-k"><Crane size={26} /></span>,
  presets: <svg viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="8" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" /></svg>,
  looks: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" className="f" /></svg>,
  cast: <svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" /><circle cx="17" cy="9" r="2.6" /><path d="M16 14.6c2.6.2 4.6 1.9 5.3 4.9" /></svg>,
  media: <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.5" /><circle cx="9" cy="10" r="2" /><path d="M3.5 18l5.5-5 4 3.5 3-2.5 4.5 4" /></svg>,
  audio: <svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></svg>,
  export: <svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 20h16" /></svg>,
  mine: <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M10 9.5v5l4.5-2.5z" className="f" /><path d="M7 5V3.5M17 5V3.5" /></svg>,
};
const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
};
const LEDGER: Record<string, string> = { welcome: "Free test credit", holder: "Holder credit", deposit: "USDC deposit", shot: "Shot", refund: "Refund", export: "Film render", grant: "Credit added", admin: "Adjustment" };
/** Rough progress for a shot still rendering, from how long each stage usually takes (the art service gives no percentage). */
function progressOf(x: Shot, nowMs: number) {
  if (x.state === "done" || x.state === "failed") return 100;
  if (x.queued) return 0;
  const since = (iso?: string) => Math.max(0, (nowMs - Date.parse(iso ?? x.createdAt)) / 1000);
  const ease = (sec: number, expected: number) => 1 - Math.exp(-sec / expected * 1.6);
  if (x.state === "frame") return Math.min(34, Math.round(34 * ease(since(x.startedAt), 110)));
  const expected = x.settings.resolution === "1080p" ? 480 + x.settings.duration * 10 : 120 + x.settings.duration * 15;
  return Math.min(97, Math.round(35 + 62 * ease(since(x.stageAt), expected)));
}
/** The rail, grouped: what you make with, and what you've made. */
const RAIL_GROUPS: { label: string; jp: string; ids: Panel[] }[] = [
  { label: "Create", jp: "制作", ids: ["presets", "looks", "cast", "media", "audio"] },
  { label: "Library", jp: "保管", ids: ["mine", "export"] },
];
const PANELS: { id: Panel; name: string; jp: string }[] = [
  { id: "mine", name: "My generations", jp: "作品" },
  { id: "presets", name: "Scene presets", jp: "場面" },
  { id: "looks", name: "Looks", jp: "質感" },
  { id: "cast", name: "Cast", jp: "出演" },
  { id: "media", name: "Media", jp: "素材" },
  { id: "audio", name: "Voice & narration", jp: "声" },
  { id: "export", name: "Export", jp: "書出" },
];

/** Narrow screens get the one-shot version; the timeline needs room. */
function usePhone() {
  const q = "(max-width: 1099px)", [on, setOn] = useState(() => window.matchMedia(q).matches);
  useEffect(() => { const m = window.matchMedia(q), f = () => setOn(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return on;
}

export default function StudioEditor() {
  const wallet = useWallet();
  const [cfg, setCfg] = useState<StudioConfig | null>(null);
  const [cfgErr, setCfgErr] = useState("");
  const [me, setMe] = useState<Me | null>(null);
  const [shots, setShots] = useState<Record<string, Shot>>({});
  const [project, setProject] = useState<Project>(() => {
    try { const p = JSON.parse(localStorage.getItem(STORE) ?? ""); if (p?.clips?.length) return p; } catch { /* first visit */ }
    return { title: "Untitled scene", aspect: "16:9", resolution: "720p", clips: [newClip()] };
  });
  const [media, setMedia] = useState<Ref[]>(() => { try { return JSON.parse(localStorage.getItem(MEDIA) ?? "[]"); } catch { return []; } });
  const [selKey, setSelKey] = useState<string>(project.clips[0]?.key ?? "");
  const [panel, setPanel] = useState<Panel | null>("presets");
  const [railOpen, setRailOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [tour, setTour] = useState<number | null>(() => { try { return localStorage.getItem(TOUR) ? null : -1; } catch { return null; } });
  const [lookTab, setLookTab] = useState("weather");
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [zoom, setZoom] = useState(28); // pixels per second
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [funds, setFunds] = useState(false);
  const [trMenu, setTrMenu] = useState<{ key: string; x: number; y: number } | null>(null);
  const [dropAt, setDropAt] = useState<string | null>(null);
  const t = useTick(!usePhone());
  const fileIn = useRef<HTMLInputElement>(null);
  const phone = usePhone();

  useEffect(() => { document.title = "Yume Studio"; studioApi.config().then(setCfg).catch((e) => setCfgErr(e.message)); }, []);
  // Pictures already on the server are kept by their address; ones not uploaded yet are dropped only if the browser has no room.
  useEffect(() => {
    const slim = (all: boolean) => JSON.stringify({ ...project, clips: project.clips.map((c) => ({ ...c, refs: c.refs.filter((r) => all || !r.pending).map(({ data: _d, ...r }) => r) })) });
    try { localStorage.setItem(STORE, slim(true)); } catch { try { localStorage.setItem(STORE, slim(false)); } catch { /* full */ } }
  }, [project]);
  useEffect(() => { try { localStorage.setItem(MEDIA, JSON.stringify(media.slice(0, 40).map(({ data: _d, ...r }) => r))); } catch { try { localStorage.setItem(MEDIA, JSON.stringify(media.filter((r) => !r.pending).slice(0, 40).map(({ data: _d, ...r }) => r))); } catch { /* full */ } } }, [media]);
  useEffect(() => { reconnectLast().catch(() => {}); }, []);
  // The server dropped this session: show signed-out instead of a stale account; the next action signs in again.
  useEffect(() => { const h = () => setMe(null); window.addEventListener("yumori:signed-out", h); return () => window.removeEventListener("yumori:signed-out", h); }, []);
  const load = useCallback((m: Me) => { setMe(m); setShots(Object.fromEntries(m.shots.map((x) => [x.id, x]))); }, []);
  // A different wallet (or none) means a different account: clear what's shown, then load that wallet's balance and generations.
  useEffect(() => { setMe((m) => (m && m.wallet !== wallet ? null : m)); if (!wallet) setShots({}); }, [wallet]);
  useEffect(() => { if (wallet && (!me || me.wallet !== wallet)) studioApi.quietMe().then((m) => m && load(m)).catch(() => {}); }, [wallet, me, load]);

  useEffect(() => { if (me) studioApi.finishDeposit().then((r) => { if (r?.credited) { setMe((m) => m && { ...m, usd: r.usd }); setErr(""); } }).catch(() => {}); }, [me?.wallet]);

  // Poll shots still being made. A shot that fails gives its money back, so the balance is read again.
  const active = Object.values(shots).filter((x) => x.state === "frame" || x.state === "video");
  useEffect(() => { if (!active.length) return; const i = window.setInterval(() => setNowMs(Date.now()), 1000); return () => window.clearInterval(i); }, [active.length]);
  useEffect(() => {
    if (!active.length) return;
    let on = true, timer = 0;
    const round = async () => {
      if (!document.hidden) {
        const got = await Promise.all(active.map((a) => studioApi.shot(a.id).catch(() => null)));
        if (!on) return;
        const fresh = got.filter((x): x is Shot => !!x);
        if (fresh.length) setShots((c) => ({ ...c, ...Object.fromEntries(fresh.map((n) => [n.id, n])) }));
        if (fresh.some((x) => x.state === "failed")) studioApi.quietMe().then((m) => m && on && setMe(m)).catch(() => {});
      }
      if (on) timer = window.setTimeout(round, 4000);
    };
    timer = window.setTimeout(round, 4000);
    return () => { on = false; window.clearTimeout(timer); };
  }, [active.map((a) => a.id + a.state + (a.queued ? "q" : "")).join()]);

  const clips = project.clips;
  const sel = clips.find((c) => c.key === selKey) ?? clips[0];
  const starts = useMemo(() => { let n = 0; return clips.map((c) => { const s = n; n += c.s.duration; return s; }); }, [clips]);
  const total = clips.reduce((n, c) => n + c.s.duration, 0);
  const at = Math.max(0, starts.reduce((b, s, i) => (s <= time + 1e-6 ? i : b), 0));
  const shotOf = (c?: Clip) => (c?.shotId ? shots[c.shotId] : undefined);

  // Playback: walk the timeline; generated clips play their video, the rest hold their storyboard.
  useEffect(() => {
    if (!playing) return;
    let raf = 0, last = performance.now();
    const loop = (now: number) => {
      setTime((x) => { const n = x + (now - last) / 1000; if (n >= total) { setPlaying(false); return 0; } return n; });
      last = now; raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, total]);
  const playClip = clips[at];
  useEffect(() => { if (playing && playClip && playClip.key !== selKey) setSelKey(playClip.key); }, [playing, playClip?.key]);

  const patch = (key: string, f: (c: Clip) => Clip) => setProject((p) => ({ ...p, clips: p.clips.map((c) => (c.key === key ? f(c) : c)) }));
  const setS = <K extends keyof ShotSettings>(k: K, v: ShotSettings[K]) => sel && patch(sel.key, (c) => ({ ...c, s: { ...c.s, [k]: v }, shotId: undefined }));
  // A line written in the box on the homepage fills the first shot, if the project is still empty.
  const say = useLocation().state?.say as string | undefined;
  useEffect(() => { if (say && project.clips.length === 1 && !project.clips[0].s.prompt.trim()) setS("prompt", say); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const castName = (id: string) => cfg?.cast.find((c) => c.id === id)?.name ?? id;
  const applyPreset = (key: string, p: ScenePreset) => patch(key, (c) => ({
    ...c, preset: p.id, shotId: undefined,
    s: { ...c.s, fog: "none", haze: "neutral", volumetrics: "off", lighting: "natural", particles: "none", weather: "clear", texture: "clean", ...p.set, duration: DURATIONS.includes(Number(p.set.duration)) ? Number(p.set.duration) : c.s.duration, prompt: presetPrompt(p, c.s.cast.map(castName)) },
  }));
  const addClip = (after?: string, c: Clip = newClip({ aspect: project.aspect, resolution: project.resolution })) => {
    setProject((p) => { const i = after ? p.clips.findIndex((x) => x.key === after) + 1 : p.clips.length; const a = [...p.clips]; a.splice(i, 0, c); return { ...p, clips: a }; });
    setSelKey(c.key);
    return c;
  };
  const removeClip = (key: string) => setProject((p) => {
    if (p.clips.length === 1) return p;
    const i = p.clips.findIndex((x) => x.key === key); const a = p.clips.filter((x) => x.key !== key);
    setSelKey(a[Math.max(0, i - 1)].key); return { ...p, clips: a };
  });
  const duplicate = (key: string) => { const c = clips.find((x) => x.key === key); if (c) addClip(key, { ...c, key: uid(), shotId: undefined, refs: [...c.refs] }); };
  const move = (key: string, to: number) => setProject((p) => { const a = [...p.clips]; const i = a.findIndex((x) => x.key === key); const [c] = a.splice(i, 1); a.splice(Math.max(0, Math.min(a.length, to > i ? to - 1 : to)), 0, c); return { ...p, clips: a }; });
  const addRef = (key: string, r: Omit<Ref, "key">) => patch(key, (c) => (c.refs.length >= 4 || c.refs.some((x) => x.src === r.src) ? c : { ...c, refs: [...c.refs, { ...r, key: uid() }], shotId: undefined }));
  const loadStarter = (st: Starter) => {
    const cs = st.shots.map((x) => {
      const p = SCENE_PRESETS.find((q) => q.id === x.preset)!;
      const c = newClip({ aspect: project.aspect, resolution: project.resolution, cast: cfg?.cast.slice(0, p.cast).map((m) => m.id) ?? [] });
      return { ...c, preset: p.id, transition: x.cut ?? "cut", s: { ...c.s, ...p.set, duration: Number(p.set.duration) || 5, prompt: presetPrompt(p, (cfg?.cast.slice(0, p.cast) ?? []).map((m) => m.name)), narrator: x.narrator ?? null } };
    });
    setProject((p) => ({ ...p, title: st.title, clips: cs }));
    setSelKey(cs[0].key); setTime(0);
  };

  // Keyboard: space plays, delete removes the clip, ⌘D duplicates.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") { e.preventDefault(); setPlaying((x) => !x); }
      else if ((e.key === "Delete" || e.key === "Backspace") && sel) removeClip(sel.key);
      else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d" && sel) { e.preventDefault(); duplicate(sel.key); }
      else if (e.key === "ArrowRight") setTime((x) => Math.min(total - 0.01, x + 1));
      else if (e.key === "ArrowLeft") setTime((x) => Math.max(0, x - 1));
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [sel?.key, total]);

  async function ensureSignedIn() {
    if (me && me.wallet === wallet) return me;
    setBusy("Signing in…");
    try { const m = await studioApi.signIn(); load(m); return m; } finally { setBusy(""); }
  }
  async function importFiles(files: FileList | File[], toClip?: string) {
    for (const f of Array.from(files).filter((x) => x.type.startsWith("image/")).slice(0, 8)) {
      try {
        const data = await toJpeg(f);
        const r: Ref = { key: uid(), src: data, pending: data, data, name: f.name.replace(/\.[^.]+$/, "").slice(0, 24) };
        setMedia((m) => [r, ...m]);
        if (toClip) addRef(toClip, r);
      } catch { setErr(`Could not read ${f.name}`); }
    }
  }
  /** The reference values a clip sends: uploads become ref:<id> once uploaded, library images go as URLs. */
  async function refValues(c: Clip) {
    const out: string[] = [];
    for (const r of c.refs) {
      if (r.value) { out.push(r.value); continue; }
      if (r.pending) {
        const up = await studioApi.uploadRef(r.pending);
        const done = { ...r, value: up.ref, src: up.url ?? r.src, pending: undefined };
        setMedia((m) => m.map((x) => (x.src === r.src ? done : x)));
        patch(c.key, (x) => ({ ...x, refs: x.refs.map((y) => (y.key === r.key ? done : y)) }));
        out.push(up.ref);
      }
    }
    return out;
  }
  const priceOfClip = (c: Clip, resolution = project.resolution) => (cfg ? priceOf({ ...c.s, resolution, aspect: project.aspect }, cfg) : 0);
  /** Quality is one setting for the whole project. Below 1080p a 30-second take becomes 15. */
  const setQuality = (resolution: string) => setProject((p) => ({ ...p, resolution, clips: p.clips.map((c) => (lengthFor(c.s.duration, resolution) === c.s.duration ? c : { ...c, shotId: undefined, s: { ...c.s, duration: lengthFor(c.s.duration, resolution) } })) }));
  // A clip whose shot isn't in this account (another wallet made it, or it is gone) has to be made again too.
  const todo = clips.filter((c) => !c.shotId || (me ? !shots[c.shotId] : false) || shots[c.shotId]?.state === "failed");
  const setAspect = (aspect: string) => setProject((p) => (p.aspect === aspect ? p : { ...p, aspect, clips: p.clips.map((c) => ({ ...c, shotId: undefined })) }));
  /** A new cast for a clip. While the words are still the preset's own, the new names go into them. */
  const withCast = (c: Clip, cast: string[]) => {
    const p = SCENE_PRESETS.find((x) => x.id === c.preset);
    const own = p && c.s.prompt === presetPrompt(p, c.s.cast.map(castName));
    return { ...c.s, cast, lines: c.s.lines.filter((l) => cast.includes(l.speaker)), prompt: own ? presetPrompt(p, cast.map(castName)) : c.s.prompt };
  };
  const setCast = (key: string, cast: string[]) => patch(key, (c) => ({ ...c, shotId: undefined, s: withCast(c, cast) }));
  const todoPrice = todo.reduce((n, c) => n + priceOfClip(c), 0);

  // Generating: check every shot, show the price and balance for a yes, then order and follow progress.
  const [viewing, setViewing] = useState<string | null>(null);
  const [profile, setProfile] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  /** Put a finished shot from My generations on the timeline, linked so it plays and exports. */
  function useShot(x: Shot) {
    const blank = clips.length === 1 && !clips[0].shotId && !clips[0].s.prompt.trim() ? clips[0] : null; // a new project: fill its empty shot
    const c = blank ?? addClip();
    patch(c.key, (k) => ({ ...k, s: { ...k.s, ...x.settings }, shotId: x.id }));
    setSelKey(c.key);
  }
  /** Copy a shot's settings into a new clip to generate again. */
  function reuseShot(x: Shot) {
    const c = addClip();
    patch(c.key, (k) => ({ ...k, s: { ...k.s, ...x.settings }, shotId: undefined }));
    setSelKey(c.key);
  }
  const [confirm, setConfirm] = useState<{ keys: string[]; balance: number } | null>(null);
  const [tray, setTray] = useState<{ ids: string[]; charged: number; balance: number } | null>(null);
  async function generate(list: Clip[]) {
    setErr("");
    const n = (c: Clip) => clips.indexOf(c) + 1;
    const noDesc = list.find((c) => c.s.prompt.trim().length < 8);
    if (noDesc) { setSelKey(noDesc.key); setErr(`Shot ${n(noDesc)} needs a description: who, what, where.`); return; }
    const noRef = list.find((c) => !c.s.cast.length && !c.refs.length);
    if (noRef) { setSelKey(noRef.key); setErr(`Shot ${n(noRef)} needs a character or reference image.`); return; }
    try {
      const m = await ensureSignedIn();
      // The cheapest quality decides whether they can go on; the quality itself is picked in the next step.
      if (m.usd < list.reduce((t, c) => t + priceOfClip(c, "480p"), 0)) { setFunds(true); return; }
      setConfirm({ keys: list.map((c) => c.key), balance: m.usd });
    } catch (e) { setErr((e as Error).message); }
  }
  async function placeOrders(list: Clip[]) {
    setConfirm(null);
    const ids: string[] = [];
    let charged = 0;
    try {
      for (const [i, c] of list.entries()) {
        setBusy(list.length > 1 ? `Ordering ${i + 1} of ${list.length}…` : "Ordering shot…");
        let refs = await refValues(c);
        let shot: Shot;
        try { shot = await studioApi.order({ ...c.s, resolution: project.resolution, aspect: project.aspect, refs }); }
        catch (e) {
          if ((e as { code?: string }).code !== "ref_expired") throw e;
          // The server lost an uploaded image (it restarted, or it was pruned). Send it again if we still have it, else ask for it.
          const lost = c.refs.filter((r) => r.value?.startsWith("ref:"));
          if (lost.some((r) => !r.data)) {
            const mark = (r: Ref) => (lost.some((l) => l.key === r.key) && !r.data ? { ...r, expired: true } : r);
            patch(c.key, (x) => ({ ...x, refs: x.refs.map(mark) }));
            throw new Error(`Shot ${clips.indexOf(c) + 1}: a reference image expired. Remove it and add it again.`);
          }
          const again = { ...c, refs: c.refs.map((r) => (r.value?.startsWith("ref:") ? { ...r, value: undefined, pending: r.data } : r)) };
          refs = await refValues(again);
          shot = await studioApi.order({ ...c.s, resolution: project.resolution, aspect: project.aspect, refs });
        }
        ids.push(shot.id); charged += shot.usd;
        setShots((cur) => ({ ...cur, [shot.id]: shot }));
        patch(c.key, (x) => ({ ...x, shotId: shot.id }));
      }
    } catch (e) {
      const ex = e as Error & { code?: string };
      if (ex.code === "insufficient_balance") setFunds(true); else setErr(ex.message);
    } finally {
      setBusy("");
      const m = await studioApi.me().catch(() => null);
      if (m) load(m);
      if (ids.length) setTray({ ids, charged, balance: m?.usd ?? 0 });
    }
  }
  const allDone = clips.every((c) => shotOf(c)?.state === "done");
  // The film on the server belongs to this project only while its shots, order, cuts and shape are the same.
  const saved = me?.scenes.find((x) => x.id === project.sceneId);
  const sameCut = saved && saved.aspect === project.aspect && JSON.stringify(saved.shots) === JSON.stringify(clips.map((c, i) => ({ id: c.shotId, transition: i ? c.transition : saved.shots[0]?.transition })));
  const sceneState: Scene["export"] = saved && sameCut ? saved.export : { state: "none" };
  const keepScene = (sc: Scene) => setMe((m) => m && { ...m, scenes: [sc, ...m.scenes.filter((x) => x.id !== sc.id)] });
  async function render() {
    setBusy("Starting film…");
    try {
      const sc = await studioApi.saveScene({ id: project.sceneId, title: project.title, aspect: project.aspect, shots: clips.map((c) => ({ id: c.shotId!, transition: c.transition })) });
      setProject((p) => ({ ...p, sceneId: sc.id }));
      keepScene(await studioApi.exportScene(sc.id));
    } catch (e) { setErr((e as Error).message); } finally { setBusy(""); }
  }
  const filming = Boolean(me?.scenes.some((x) => x.export.state === "rendering"));
  useEffect(() => {
    if (!filming) return;
    const id = window.setInterval(() => studioApi.quietMe().then((m) => m && setMe(m)).catch(() => {}), 5000);
    return () => window.clearInterval(id);
  }, [filming]);
  async function cancelShot(id: string) {
    try { const x = await studioApi.cancel(id); setShots((c) => ({ ...c, [id]: x })); const m = await studioApi.quietMe(); if (m) setMe(m); } catch (e) { setErr((e as Error).message); }
  }

  // Drop handling for the timeline and the monitor.
  function onDropClip(e: DragEvent, key: string) {
    e.preventDefault(); e.stopPropagation(); setDropAt(null);
    if (e.dataTransfer.files.length) return void importFiles(e.dataTransfer.files, key);
    const d = getDrag(e); if (!d) return;
    if (d.kind === "preset") { const p = SCENE_PRESETS.find((x) => x.id === d.id); if (p) applyPreset(key, p); }
    else if (d.kind === "ref") addRef(key, { src: d.src, value: d.value, name: d.name });
    else if (d.kind === "cast") patch(key, (c) => (c.s.cast.includes(d.id) || c.s.cast.length >= 3 ? c : { ...c, s: withCast(c, [...c.s.cast, d.id]), shotId: undefined }));
    else if (d.kind === "clip") move(d.key, clips.findIndex((c) => c.key === key));
    setSelKey(key);
  }
  function onDropTrack(e: DragEvent) {
    e.preventDefault(); setDropAt(null);
    if (e.dataTransfer.files.length) { const c = addClip(); return void importFiles(e.dataTransfer.files, c.key); }
    const d = getDrag(e); if (!d) return;
    if (d.kind === "clip") return move(d.key, clips.length);
    const c = addClip();
    if (d.kind === "preset") { const p = SCENE_PRESETS.find((x) => x.id === d.id); if (p) applyPreset(c.key, p); }
    else if (d.kind === "ref") addRef(c.key, { src: d.src, value: d.value, name: d.name });
    else if (d.kind === "cast") patch(c.key, (x) => ({ ...x, s: { ...x.s, cast: [d.id] } }));
  }
  // Resize a clip by dragging its right edge; lengths snap to the durations the model makes.
  function startResize(e: React.PointerEvent, c: Clip) {
    e.preventDefault(); e.stopPropagation();
    const x0 = e.clientX, d0 = c.s.duration;
    const onMove = (ev: PointerEvent) => {
      const want = d0 + (ev.clientX - x0) / zoom;
      const d = DURATIONS.filter((v) => v <= lengthFor(30, project.resolution)).reduce((b, v) => (Math.abs(v - want) < Math.abs(b - want) ? v : b), DURATIONS[0]);
      if (d !== c.s.duration) patch(c.key, (x) => (x.s.duration === d ? x : { ...x, s: { ...x.s, duration: d }, shotId: undefined }));
    };
    const onUp = () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); };
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp);
  }
  function scrub(e: React.PointerEvent<HTMLDivElement>) {
    const el = e.currentTarget, r = el.getBoundingClientRect();
    const go = (x: number) => setTime(Math.max(0, Math.min(total - 0.01, (x - r.left + el.scrollLeft) / zoom)));
    go(e.clientX); setPlaying(false);
    const onMove = (ev: PointerEvent) => go(ev.clientX);
    const onUp = () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); };
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp);
  }

  if (!cfg) return <div className="st-loading">{cfgErr ? <span>The studio isn't answering. <button className="tl" onClick={() => { setCfgErr(""); studioApi.config().then(setCfg).catch((e) => setCfgErr(e.message)); }}>Try again</button></span> : "Opening the studio…"}</div>;
  const O = cfg.options;
  const FRAMING: Opt[] = O.framing ?? [["auto", "Auto"], ["ws", "Wide"], ["ms", "Medium"], ["cu", "Close-up"], ["ecu", "Extreme close-up"]];
  const NARRATORS: Opt[] = O.narrators ?? [["none", "No narrator"]];
  const thumbOf = (c: Clip) => shotOf(c)?.frameUrl || c.refs[0]?.src || (c.preset ? `/studio/scenes/${c.preset}.jpg` : "");
  const view = playing ? playClip : sel;
  const vshot = shotOf(view);
  const local = playing ? time - starts[at] : 0;
  const looks: { key: string; field: keyof ShotSettings; title: string; list: Opt[]; none: string | null }[] = [
    { key: "weather", field: "weather", title: "Weather", list: O.weather, none: "clear" },
    { key: "times", field: "time", title: "Time", list: O.times, none: null },
    { key: "lighting", field: "lighting", title: "Light", list: O.lighting.filter(([id]) => id !== "natural"), none: "natural" },
    { key: "fog", field: "fog", title: "Fog", list: O.fog.filter(([id]) => id !== "none"), none: "none" },
    { key: "haze", field: "haze", title: "Haze", list: O.haze.filter(([id]) => id !== "neutral"), none: "neutral" },
    { key: "volumetrics", field: "volumetrics", title: "Rays", list: O.volumetrics.filter(([id]) => id !== "off"), none: "off" },
    { key: "particles", field: "particles", title: "Particles", list: O.particles.filter(([id]) => id !== "none"), none: "none" },
    { key: "textures", field: "texture", title: "Texture", list: O.textures.filter(([id]) => id !== "clean"), none: "clean" },
    { key: "styles", field: "style", title: "Style", list: O.styles, none: null },
  ];
  const lk = looks.find((g) => g.key === lookTab) ?? looks[0];
  const wide = railOpen || pinned;
  const confirmList = confirm ? clips.filter((c) => confirm.keys.includes(c.key)) : [], confirmCost = confirmList.reduce((t, c) => t + priceOfClip(c), 0);
  /** Everything that opens over the page: the same on a phone and on a computer. */
  const dialogs = (<>
      {profile && wallet && (
        <div className="ed-pop-bg" onClick={() => setProfile(false)}>
          <div className="ed-profile" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Account">
            <div className="ed-pf-h">
              <span className={`ed-av lg${me ? " in" : ""}`}>{wallet.slice(0, 2)}</span>
              <div className="ed-pf-w"><b className="num">{short(wallet)}</b><span className={me ? "ok" : ""}>{me ? "● Signed in" : "○ Not signed in"}</span></div>
              <button className="ed-x" onClick={() => setProfile(false)} aria-label="Close">×</button>
            </div>
            <button className="ed-pf-copy num" onClick={() => { navigator.clipboard?.writeText(wallet).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1200); }}>{copied ? "Copied ✓" : `${wallet.slice(0, 10)}…${wallet.slice(-8)} · copy`}</button>
            {me ? (<>
              <div className="ed-pf-stats">
                <div><span>Studio credit</span><b className="num">{fmt(me.usd)}</b></div>
                <div><span>Shots</span><b className="num">{me.shots.filter((x) => x.state === "done").length}</b></div>
                <div><span>Generating</span><b className="num">{active.length}</b></div>
                <div><span>Films</span><b className="num">{me.scenes.length}</b></div>
              </div>
              <div className="ed-pf-acts">
                <button className="ed-btn lime" onClick={() => { setProfile(false); setFunds(true); }}>Add funds</button>
                <button className="ed-btn" onClick={() => { setProfile(false); setPanel("mine"); }}>My generations</button>
              </div>
              {me.ledger.length > 0 && (<>
                <span className="ed-k">Recent activity</span>
                <div className="ed-pf-ledger">
                  {me.ledger.slice(0, 5).map((l, i) => (
                    <div key={i}><span>{LEDGER[l.why] ?? l.why}</span><b className={`num ${l.usd >= 0 ? "plus" : ""}`}>{l.usd >= 0 ? "+" : "−"}{fmt(Math.abs(l.usd))}</b></div>
                  ))}
                </div>
              </>)}
            </>) : (
              <div className="ed-pf-acts"><button className="ed-btn lime" onClick={() => ensureSignedIn().catch((e) => setErr(e.message))}>Sign in · one signature, no fee</button></div>
            )}
            <div className="ed-pf-foot">
              {me && <button onClick={() => { studioApi.signOut(); setMe(null); setShots({}); setProfile(false); }}>Sign out</button>}
              <button onClick={async () => { studioApi.signOut(); setMe(null); setShots({}); setProfile(false); await disconnect(); }}>Disconnect wallet</button>
            </div>
            <p className="ed-hint">Your shots and credit stay with this wallet. Connect it again on any device to pick up where you left off.</p>
          </div>
        </div>
      )}

      {viewing && shots[viewing] && (() => {
        const x = shots[viewing];
        return (
          <div className="st-modal" role="dialog" aria-modal="true" aria-label="Generation" onClick={() => setViewing(null)}>
            <div className="st-modal-in ed-view" onClick={(e) => e.stopPropagation()}>
              {x.videoUrl ? <video src={x.videoUrl} poster={x.frameUrl} controls autoPlay playsInline /> : x.frameUrl ? <img src={x.frameUrl} alt="" /> : null}
              {x.state === "failed" && <div className="ed-why"><b>{x.reason?.title ?? "This shot failed"}</b><span>{x.reason?.tip}</span><span className="num">{fmt(x.usd)} refunded to your studio credit</span></div>}
              <p className="ed-view-p">{x.settings.prompt}</p>
              <p className="mu num" style={{ fontSize: 12 }}>{x.settings.duration}s · {x.settings.resolution} · {x.settings.aspect} · {fmt(x.usd)} · {new Date(x.createdAt).toLocaleString()}{x.state === "failed" ? ` · failed, ${fmt(x.usd)} refunded` : ""}</p>
              <div className="st-modal-r">
                <button className="st-ghost" onClick={() => setViewing(null)}>Close</button>
                {x.videoUrl && <a className="st-ghost" href={studioApi.shotUrl(x.id)}>Download</a>}
                {x.state === "done" && <button className="st-gen" style={{ height: 44 }} onClick={() => { useShot(x); setViewing(null); }}>Add to timeline</button>}
                {x.state === "failed" && <button className="st-gen" style={{ height: 44 }} onClick={() => { reuseShot(x); setViewing(null); }}>Try again with these settings</button>}
              </div>
            </div>
          </div>
        );
      })()}
      {confirm && (
        <div className="st-modal" role="dialog" aria-modal="true" aria-label="Confirm generation" onClick={() => setConfirm(null)}>
          <div className="st-modal-in ed-confirm" onClick={(e) => e.stopPropagation()}>
            <div className="st-k">Confirm · 確認</div>
            <h2>Generate {confirmList.length === 1 ? (phone ? "this shot" : `shot ${clips.indexOf(confirmList[0]) + 1}`) : `${confirmList.length} shots`}?</h2>
            <div className="ed-cf-q" role="radiogroup" aria-label="Quality">
              {([["480p", "Draft", "To try an idea"], ["720p", "Standard", "For posting"], ["1080p", "Best", "Sharpest, our top engine"]] as const).filter(([q]) => O.resolutions.includes(q)).map(([q, n, why]) => (
                <button key={q} role="radio" aria-checked={project.resolution === q} className={project.resolution === q ? "on" : ""} onClick={() => setQuality(q)}><b>{n} <span className="num">{q}</span></b><small>{why}</small><em className="num">{fmt(confirmList.reduce((t, c) => t + priceOfClip(c, q), 0))}</em></button>
              ))}
            </div>
            <ul className="ed-cf-list">
              {confirmList.map((c) => (
                <li key={c.key}>
                  <b>Shot {clips.indexOf(c) + 1}</b>
                  <span>{c.s.duration}s · {project.resolution} · {c.s.cast.length ? `${c.s.cast.length} cast` : `${c.refs.length} ref`}{c.s.lines.length ? " · voice" : ""}</span>
                  <em className="num">{fmt(priceOfClip(c))}</em>
                </li>
              ))}
            </ul>
            <div className="ed-cf-sum num">
              <span>Studio credit</span><b>{fmt(confirm.balance)}</b>
              <span>This costs</span><b>−{fmt(confirmCost)}</b>
              <span>After</span><b className="lime">{fmt(confirm.balance - confirmCost)}</b>
            </div>
            <p className="mu" style={{ fontSize: 12.5 }}>Paid from your studio credit, not straight from your wallet. You top it up with USDC from Add funds{me?.ledger.some((l) => l.why === "welcome" || l.why === "holder") ? `, and it includes ${fmt(me.ledger.filter((l) => l.why === "welcome" || l.why === "holder").reduce((a, l) => a + l.usd, 0))} of free credit` : ""}. {project.resolution === "1080p" ? "1080p shots take 10 to 15 minutes." : "Each shot takes about 5 minutes."} You can close the page while they're made. If a shot fails, its cost goes straight back to your balance.</p>
            <div className="st-modal-r">
              <button className="st-ghost" onClick={() => setConfirm(null)}>Cancel</button>
              <button className="st-gen" style={{ height: 48 }} disabled={!confirmList.length} onClick={() => { if (confirm.balance < confirmCost) { setConfirm(null); setFunds(true); } else placeOrders(confirmList); }}>{confirm.balance < confirmCost ? `Add funds · ${fmt(confirmCost - confirm.balance)} short` : `Confirm & generate · ${fmt(confirmCost)}`}</button>
            </div>
          </div>
        </div>
      )}
      {tray && (
        <div className="ed-tray" role="status" aria-live="polite">
          <div className="ed-tray-h">
            <b>{tray.ids.every((id) => shots[id]?.state === "done" || shots[id]?.state === "failed") ? "Generation finished" : "Generating"}</b>
            <button aria-label="Hide" onClick={() => setTray(null)}>×</button>
          </div>
          <p className="ed-tray-paid num">✓ Payment confirmed · {fmt(tray.charged)} taken · balance {fmt(tray.balance)}</p>
          {tray.ids.map((id) => {
            const x = shots[id]; const c = clips.find((k) => k.shotId === id);
            const st = x?.state ?? "frame";
                        return (
              <button key={id} className={`ed-tray-row ${st}`} onClick={() => c && setSelKey(c.key)}>
                <span className="ed-tray-n">{c ? `Shot ${clips.indexOf(c) + 1}` : "Shot"}</span>
                <span className="ed-tray-s">{x?.queued ? "Waiting for its turn" : st === "frame" ? `Drawing storyboard… ${x ? progressOf(x, nowMs) : 0}%` : st === "video" ? `Animating… ${x ? progressOf(x, nowMs) : 0}%` : st === "done" ? "Ready ✓" : "Failed · refunded"}</span>
                <span className="ed-tray-bar"><i style={{ width: st === "failed" || st === "done" ? "100%" : `${x ? progressOf(x, nowMs) : 2}%` }} /></span>
                {st === "failed" && x?.reason && <span className="ed-tray-why"><b>{x.reason.title}.</b> {x.reason.tip}</span>}
              </button>
            );
          })}
        </div>
      )}
      {funds && me && <Funds cfg={cfg} me={me} onClose={() => setFunds(false)} onDone={(usd) => setMe({ ...me, usd })} />}
      <WalletModal />
  </>);
  if (phone) return (
    <StudioQuick cfg={cfg} me={me} wallet={wallet} s={sel.s} preset={sel.preset} refs={sel.refs} aspect={project.aspect} resolution={project.resolution} price={priceOfClip(sel)} busy={busy} err={err}
      shots={Object.values(shots).sort((a, b) => b.createdAt.localeCompare(a.createdAt))} progress={(x) => progressOf(x, nowMs)} ago={ago} dialogs={dialogs}
      on={{
        preset: (id) => { const p = SCENE_PRESETS.find((x) => x.id === id); if (p) applyPreset(sel.key, p); },
        cast: (id) => patch(sel.key, (c) => { const cast = c.s.cast.includes(id) ? c.s.cast.filter((x) => x !== id) : [...c.s.cast, id].slice(0, 3); return { ...c, shotId: undefined, s: withCast(c, cast) }; }),
        prompt: (v) => setS("prompt", v), length: (d) => setS("duration", d), aspect: setAspect, quality: setQuality, narrator: (n) => setS("narrator", n),
        files: (f) => { importFiles(f, sel.key); }, dropRef: (k) => patch(sel.key, (c) => ({ ...c, shotId: undefined, refs: c.refs.filter((x) => x.key !== k) })),
        generate: () => generate([sel]), signIn: () => { ensureSignedIn().catch((e) => setErr(e.message)); }, funds: () => setFunds(true), account: () => setProfile(true), view: setViewing,
        again: (x) => { patch(sel.key, (c) => ({ ...c, preset: undefined, refs: [], shotId: undefined, s: { ...c.s, ...x.settings, refs: [] } })); setProject((p) => ({ ...p, aspect: x.settings.aspect, resolution: x.settings.resolution })); },
        cancel: cancelShot, clearErr: () => setErr(""),
      }} />
  );

  return (
    <>
    <div className={`st ed${wide ? " rail-open" : ""}${panel ? "" : " no-drawer"}`}>
      {/* ── Rail: icons that expand into labels ── */}
      <nav className="ed-rail" onMouseEnter={() => setRailOpen(true)} onMouseLeave={() => setRailOpen(false)} aria-label="Studio">
        <div className="ed-rail-top">
          <Link to="/" className="ed-rail-logo">{ICONS.logo}<span className="ed-rail-t"><b>YUME</b> Studio</span></Link>
          <button className="ed-pin" onClick={() => setPinned(!pinned)} aria-label={pinned ? "Collapse menu" : "Keep menu open"} title={pinned ? "Collapse" : "Keep open"}>{pinned ? "«" : "»"}</button>
        </div>
        {RAIL_GROUPS.map((g) => (
          <div key={g.label} className="ed-rail-g">
            <span className="ed-rail-lab"><span>{g.label}</span><em>{g.jp}</em></span>
            {g.ids.map((id) => {
              const p = PANELS.find((x) => x.id === id)!;
              return (
                <button key={p.id} className={`ed-rail-i${panel === p.id ? " on" : ""}`} onClick={() => { setPanel(panel === p.id ? null : p.id); setRailOpen(false); }} title={wide ? undefined : p.name} aria-current={panel === p.id ? "page" : undefined}>
                  <span className="ed-rail-ic">{ICONS[p.id]}{p.id === "mine" && active.length > 0 && <i className="ed-badge">{active.length}</i>}</span>
                  <span className="ed-rail-t">{p.name}<em>{p.jp}</em></span>
                  {p.id === "mine" && active.length > 0 && <span className="ed-rail-live" title={`${active.length} generating`}><i />{active.length}</span>}
                </button>
              );
            })}
          </div>
        ))}
        <div className="ed-rail-sp" />
        {!wallet ? (
          <button className="ed-rail-cta" onClick={() => ensureSignedIn().catch((e) => setErr(e.message))} title={wide ? undefined : "Connect wallet"}>
            <span className="ed-rail-ic"><svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="3" /><path d="M16 12.5h2M3 9h15a3 3 0 0 0-3-3" /></svg></span>
            <span className="ed-rail-t">Connect wallet<em>接続</em></span>
          </button>
        ) : (
          <div className={`ed-rail-acct${profile ? " on" : ""}`}>
            <button className="ed-rail-acct-main" onClick={() => setProfile(!profile)} title={wide ? undefined : "Account"}>
              <span className="ed-rail-ic"><span className={`ed-av${me ? " in" : ""}`}>{wallet.slice(0, 2)}</span></span>
              <span className="ed-rail-t ed-acct-t">
                <b className="num">{short(wallet)}</b>
                <small>{me ? <><i className="ok" />{fmt(me.usd)} credit</> : <><i />Not signed in</>}</small>
              </span>
            </button>
            {me ? (
              <button className={`ed-rail-fund${me.holder?.on && !me.holder.claimed && me.holder.open && me.holder.inSnapshot !== false ? " claim" : ""}`} onClick={() => setFunds(true)} title="Add funds" aria-label="Add funds">
                {me.holder?.on && !me.holder.claimed && me.holder.open && me.holder.inSnapshot !== false ? `+$${me.holder.credit}` : "+"}
              </button>
            ) : (
              <button className="ed-rail-fund claim" onClick={() => ensureSignedIn().catch((e) => setErr(e.message))} title="Sign in" aria-label="Sign in">→</button>
            )}
          </div>
        )}
      </nav>

      {/* ── Drawer: the panel picked in the rail ── */}
      {panel && (
        <aside className="ed-drawer">
          <div className="ed-drawer-h"><b>{PANELS.find((p) => p.id === panel)!.name}</b><span className="kj">{PANELS.find((p) => p.id === panel)!.jp}</span><button className="ed-x" onClick={() => setPanel(null)} aria-label="Close panel">×</button></div>
          <div className="ed-drawer-b">
            {panel === "mine" && (<>
              {!me ? (
                <div className="ed-mine-empty">
                  <b>Your shots and films live here</b>
                  <p>Everything you generate is saved to your wallet, so it's still here after you disconnect, refresh or switch device.</p>
                  <button className="ed-btn lime" onClick={() => ensureSignedIn().catch((e) => setErr(e.message))}>{wallet ? "Sign in to see them" : "Connect wallet"}</button>
                </div>
              ) : (() => {
                const all = Object.values(shots).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
                const running = all.filter((x) => x.state === "frame" || x.state === "video");
                const finished = all.filter((x) => x.state === "done" || x.state === "failed");
                const films = me.scenes;
                return (<>
                  {running.length > 0 && (<>
                    <span className="ed-k">Generating now · {running.length}</span>
                    {running.map((x) => (
                      <div key={x.id} className={`ed-gen-row ${x.state}`}>
                        {x.frameUrl ? <img src={x.frameUrl} alt="" /> : <span className="ed-gen-ph"><Crane size={22} /></span>}
                        <span className="ed-gen-t"><b>{x.settings.prompt.slice(0, 48) || "Shot"}</b><span>{x.queued ? "Waiting for its turn" : `${x.state === "frame" ? "Drawing storyboard" : "Animating"} · ${progressOf(x, nowMs)}%`} · {ago(x.createdAt)}</span><span className="ed-tray-bar"><i style={{ width: `${progressOf(x, nowMs)}%` }} /></span></span>
                      </div>
                    ))}
                  </>)}
                  <span className="ed-k">Shots · {finished.length}</span>
                  {finished.length === 0 ? <p className="ed-hint">No finished shots yet. Generate one and it appears here.</p> : (
                    <div className="ed-gen-grid">
                      {finished.map((x) => (
                        <button key={x.id} className={`ed-gen ${x.state}`} onClick={() => setViewing(x.id)} draggable={!!x.frameUrl} onDragStart={(e) => x.frameUrl && setDrag(e, { kind: "ref", src: x.frameUrl, value: x.frameUrl, name: "frame" })}>
                          {x.state === "done" && x.videoUrl ? <video src={x.videoUrl} poster={x.frameUrl} muted loop playsInline preload="none" onMouseEnter={(e) => e.currentTarget.play().catch(() => {})} onMouseLeave={(e) => e.currentTarget.pause()} /> : x.frameUrl ? <img src={x.frameUrl} alt="" /> : <span className="ed-gen-ph"><Crane size={22} /></span>}
                          <span className="ed-gen-b">{x.state === "failed" ? (x.reason?.title ?? "Failed · refunded") : `${x.settings.duration}s · ${x.settings.resolution}`}</span>
                          <span className="ed-gen-d">{ago(x.createdAt)}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <span className="ed-k">Films · {films.length}</span>
                  {films.length === 0 ? <p className="ed-hint">Render a scene from Export and the film is kept here.</p> : films.map((f) => (
                    <div key={f.id} className="ed-film-row">
                      <span className="ed-gen-t"><b>{f.title}</b><span>{f.shots.length} shots · {f.aspect} · {ago(f.updatedAt)}</span></span>
                      {f.export.state === "done" ? <a className="ed-btn lime" href={studioApi.exportUrl(f.id)}>Download</a> : <span className="ed-hint" style={{ margin: 0 }}>{f.export.state === "rendering" ? "Rendering…" : f.export.state === "failed" ? "Render failed" : "Not rendered"}</span>}
                    </div>
                  ))}
                </>);
              })()}
            </>)}
            {panel === "presets" && (<>
              <p className="ed-hint">Hover to preview. Click to use it for the selected shot, or drag it onto the timeline to add a new shot.</p>
              <div className="ed-bento">
                {SCENE_PRESETS.map((p) => (
                  <button key={p.id} draggable onDragStart={(e) => setDrag(e, { kind: "preset", id: p.id })} className={`ed-pc b-${p.size}${sel?.preset === p.id ? " on" : ""}`} onClick={() => sel && applyPreset(sel.key, p)}>
                    <LoopTile id={p.id} />
                    <span className="ed-pc-jp">{p.jp}<i>{p.cat}</i></span>
                    <span className="ed-pc-t"><b>{p.name}</b><small>{p.blurb}</small></span>
                    {sel?.preset === p.id && <span className="ed-tick">✓</span>}
                  </button>
                ))}
              </div>
            </>)}
            {panel === "looks" && (<>
              <div className="st-libtabs" role="tablist">
                {looks.map((g) => <button key={g.key} role="tab" aria-selected={lookTab === g.key} className={lookTab === g.key ? "on" : ""} onClick={() => setLookTab(g.key)}>{g.title}{sel && g.none !== null && sel.s[g.field] !== g.none ? <i /> : null}</button>)}
              </div>
              <div className="ed-looks">
                {lk.list.map(([id, name]) => {
                  const on = sel?.s[lk.field] === id;
                  return (
                    <button key={id} className={`ed-lk${on ? " on" : ""}`} onClick={() => setS(lk.field, (on && lk.none !== null ? lk.none : id) as never)}>
                      <span className="ed-lk-m"><img src={presetImg(lk.key, id)} alt="" loading="lazy" />{on && <span className="ed-tick">✓</span>}</span><b>{name}</b>
                    </button>
                  );
                })}
              </div>
            </>)}
            {panel === "cast" && (<>
              <p className="ed-hint">Click to cast in the selected shot (up to three), or drag onto any shot.</p>
              <div className="ed-cast">
                {cfg.cast.map((c) => {
                  const on = sel?.s.cast.includes(c.id);
                  return (
                    <button key={c.id} draggable onDragStart={(e) => setDrag(e, { kind: "cast", id: c.id })} className={on ? "on" : ""}
                      onClick={() => sel && setCast(sel.key, on ? sel.s.cast.filter((x) => x !== c.id) : sel.s.cast.length < 3 ? [...sel.s.cast, c.id] : sel.s.cast)}>
                      <img src={c.avatar} alt="" loading="lazy" draggable={false} /><b>{c.name}</b>{c.ticker && <small className="num">${c.ticker}</small>}
                    </button>
                  );
                })}
              </div>
            </>)}
            {panel === "media" && (<>
              <div className="ed-drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); importFiles(e.dataTransfer.files); }} onClick={() => fileIn.current?.click()} role="button" tabIndex={0}>
                <b>Drop reference images</b><small>Places, props, outfits, a mood board. Drag them onto a shot. JPEG or PNG, shrunk to 1024px.</small>
                <input ref={fileIn} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files && importFiles(e.target.files)} />
              </div>
              {media.length > 0 && <div className="ed-k">Your uploads</div>}
              <div className="ed-media">
                {media.map((r) => (
                  <div key={r.key} className="ed-mi" draggable onDragStart={(e) => setDrag(e, { kind: "ref", src: r.src, value: r.value, name: r.name })} onClick={() => sel && addRef(sel.key, r)} title="Click to add to the selected shot, or drag onto a shot">
                    <img src={r.src} alt="" draggable={false} />{r.pending && <span className="ed-mi-st">Not uploaded</span>}
                    <button className="ed-mi-x" aria-label="Remove" onClick={(e) => { e.stopPropagation(); setMedia((m) => m.filter((x) => x.key !== r.key)); }}>×</button>
                  </div>
                ))}
              </div>
              {Object.values(shots).some((x) => x.frameUrl) && <div className="ed-k">Your frames</div>}
              <div className="ed-media">
                {Object.values(shots).filter((x) => x.frameUrl).slice(0, 24).map((x) => (
                  <div key={x.id} className="ed-mi" draggable onDragStart={(e) => setDrag(e, { kind: "ref", src: x.frameUrl!, value: x.frameUrl, name: "frame" })} onClick={() => sel && addRef(sel.key, { src: x.frameUrl!, value: x.frameUrl, name: "frame" })}>
                    <img src={x.frameUrl} alt="" draggable={false} />
                  </div>
                ))}
              </div>
              <div className="ed-k">Scene library</div>
              <div className="ed-media">
                {SCENE_PRESETS.map((p) => {
                  const src = `/studio/scenes/${p.id}.jpg`, value = `${location.origin}${src}`;
                  return <div key={p.id} className="ed-mi" draggable onDragStart={(e) => setDrag(e, { kind: "ref", src, value, name: p.name })} onClick={() => sel && addRef(sel.key, { src, value, name: p.name })}><img src={src} alt="" loading="lazy" draggable={false} /></div>;
                })}
              </div>
            </>)}
            {panel === "audio" && sel && (<>
              <div className="ed-k">Narrator · shot {clips.indexOf(sel) + 1}</div>
              <div className="ed-narr">
                {NARRATORS.map(([id, name]) => (
                  <button key={id} className={(sel.s.narrator?.voice ?? "none") === id ? "on" : ""} onClick={() => setS("narrator", id === "none" ? null : { voice: id, text: sel.s.narrator?.text ?? "" })}>
                    <span className="ed-wave" aria-hidden="true">{[3, 7, 5, 9, 4, 6].map((h, i) => <i key={i} style={{ height: id === "none" ? 2 : h * 2 }} />)}</span>{name}
                  </button>
                ))}
              </div>
              {sel.s.narrator && <textarea className="ed-ta" maxLength={140} placeholder="What the narrator says over this shot, e.g. 「その夜、森は灯をなくした。」" value={sel.s.narrator.text} onChange={(e) => setS("narrator", { voice: sel.s.narrator!.voice, text: e.target.value })} />}
              <div className="ed-k">Dialogue · on screen</div>
              {!sel.s.cast.length && <p className="ed-hint">Cast someone in this shot to give them lines.</p>}
              {sel.s.lines.map((l, i) => (
                <div key={i} className="st-line">
                  <div className="st-line-top">
                    <select value={l.speaker} onChange={(e) => setS("lines", sel.s.lines.map((x, j) => (j === i ? { ...x, speaker: e.target.value } : x)))}>{sel.s.cast.map((id) => <option key={id} value={id}>{castName(id)}</option>)}</select>
                    <select value={l.emotion} onChange={(e) => setS("lines", sel.s.lines.map((x, j) => (j === i ? { ...x, emotion: e.target.value } : x)))}>{O.emotions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
                    <button className="st-x" aria-label="Remove line" onClick={() => setS("lines", sel.s.lines.filter((_, j) => j !== i))}>✕</button>
                  </div>
                  <input maxLength={60} placeholder="Japanese line" value={l.jp} onChange={(e) => setS("lines", sel.s.lines.map((x, j) => (j === i ? { ...x, jp: e.target.value } : x)))} />
                  <input maxLength={100} placeholder="English subtitle" value={l.en} onChange={(e) => setS("lines", sel.s.lines.map((x, j) => (j === i ? { ...x, en: e.target.value } : x)))} />
                </div>
              ))}
              {sel.s.cast.length > 0 && sel.s.lines.length < 4 && <button className="st-add" onClick={() => setS("lines", [...sel.s.lines, { speaker: sel.s.cast[0], jp: "", en: "", emotion: "calm" } as Line])}>+ Add line</button>}
              <label className="st-toggle"><span>Lip sync</span><input type="checkbox" checked={sel.s.lipSync} onChange={(e) => setS("lipSync", e.target.checked)} /><i /></label>
            </>)}
            {panel === "export" && (<>
              <div className="ed-k">Project</div>
              <input className="ed-in" value={project.title} onChange={(e) => setProject((p) => ({ ...p, title: e.target.value }))} aria-label="Scene title" />
              <div className="ed-k">Aspect</div>
              <Seg list={O.aspects.map((a) => [a, a] as Opt)} v={project.aspect} on={setAspect} />
              <div className="ed-k">Quality</div>
              <Seg list={O.resolutions.map((r) => [r, r] as Opt)} v={project.resolution} on={setQuality} />
              <div className="ed-k">Film</div>
              <p className="ed-hint">{clips.length} shots · {total}s. {allDone ? "Every shot is ready." : `${clips.filter((c) => shotOf(c)?.state === "done").length} of ${clips.length} shots ready.`} Rendering joins them with the cuts you picked.</p>
              {sceneState.state === "done" && saved ? <a className="ed-btn lime" href={studioApi.exportUrl(saved.id)}>Download film</a>
                : <button className="ed-btn lime" disabled={!!busy || !allDone || !cfg.exports || sceneState.state === "rendering"} onClick={render}>{sceneState.state === "rendering" ? "Putting your film together…" : sceneState.state === "failed" ? "Try again" : "Render film"}</button>}
              {sceneState.state === "rendering" && <p className="ed-hint">This takes a few minutes. You can leave; it's kept in My generations.</p>}
              {sceneState.state === "failed" && <p className="ed-hint">{sceneState.error ?? "The film couldn't be put together. Try again."}</p>}
            </>)}
          </div>
        </aside>
      )}

      {/* ── Main: top bar, monitor + inspector, timeline ── */}
      <main className="ed-main">
        <header className="ed-top">
          <input className="ed-title" value={project.title} onChange={(e) => setProject((p) => ({ ...p, title: e.target.value }))} aria-label="Scene title" />
          <span className="ed-meta num">{clips.length} {clips.length === 1 ? "shot" : "shots"} · {tc(total)} · {project.aspect} · {project.resolution}</span>
          <span className="ed-sp" />
          <button className="ed-btn ghost" onClick={() => { if (!clips.some((c) => c.s.prompt.trim() || c.shotId) || window.confirm("Start a new project? Shots you've made stay in My generations.")) { const c = newClip({ aspect: project.aspect, resolution: project.resolution }); setProject((p) => ({ title: "Untitled scene", aspect: p.aspect, resolution: p.resolution, clips: [c] })); setSelKey(c.key); setTime(0); setTray(null); } }}>New</button>
          <button className="ed-btn ghost" onClick={() => setTour(-1)} title="How the studio works"><span aria-hidden="true">?</span> Guide</button>
          <button className="ed-btn" disabled={!!busy || !cfg.live || !sel} onClick={() => sel && generate([sel])}>Generate shot <small className="num">{sel ? fmt(priceOfClip(sel)) : ""}</small></button>
          <button className="ed-btn lime" disabled={!!busy || !cfg.live || !todo.length} onClick={() => generate(todo)}>{busy || (cfg.live ? `Generate all · ${todo.length}` : "Orders paused")} <small className="num">{fmt(todoPrice)}</small></button>
        </header>

        <section className="ed-mid">
          <div className="ed-viewer" onDragOver={(e) => e.preventDefault()} onDrop={(e) => sel && onDropClip(e, sel.key)}>
            {err && (
          <div className="ed-alert" role="alert">
            <span className="ed-alert-i" aria-hidden="true">!</span>
            <span className="ed-alert-t">{err.charAt(0).toUpperCase() + err.slice(1)}</span>
            <button className="ed-x" onClick={() => setErr("")} aria-label="Dismiss">×</button>
          </div>
        )}
            <div className={`ed-screen a-${project.aspect.replace(":", "x")}`}>
              {vshot?.state === "done" && vshot.videoUrl
                ? <Player key={vshot.videoUrl} src={vshot.videoUrl} poster={vshot.frameUrl} playing={playing} at={local} />
                : view && (shotOf(view)?.frameUrl
                  ? <img className="ed-sb" src={shotOf(view)!.frameUrl} alt="" style={{ transform: `scale(${1.04 + 0.04 * Math.sin(t * 0.3)})` }} />
                  : view.preset || view.s.prompt.trim().length > 7
                    ? <div className="ed-black"><span className="ed-black-k">Shot {clips.indexOf(view) + 1}{view.preset ? ` · ${SCENE_PRESETS.find((p) => p.id === view.preset)?.name}` : ""}</span><span>Not generated yet. Press Generate shot to see it here.</span></div>
                    : <div className="ed-empty"><b>Shot {clips.indexOf(view) + 1} is empty</b><span>Drag a scene preset or a reference image here, or describe the shot on the right.</span><button className="ed-btn" onClick={() => setPanel("presets")}>Browse scene presets</button></div>)}
              {vshot && (vshot.state === "frame" || vshot.state === "video") && (() => {
                const pct = progressOf(vshot, nowMs);
                return (
                  <div className={`ed-render${vshot.frameUrl ? " has-frame" : ""}`} aria-live="polite">
                    <div className="ed-render-scan" aria-hidden="true" />
                    <div className="ed-ring" style={{ ["--p" as string]: `${pct}` }}><b className="num">{pct}%</b></div>
                    <b className="ed-render-t">{vshot.queued ? "Waiting for its turn" : vshot.state === "frame" ? "Drawing the storyboard frame" : "Animating your shot"}</b>
                    <span className="ed-render-s">{vshot.queued ? "Three shots are made at a time. This one starts by itself" : vshot.state === "frame" ? "Step 1 of 2 · locking the look and the cast" : "Step 2 of 2 · camera, motion and sound"} · {ago(vshot.createdAt).replace(" ago", "")} so far</span>
                    <span className="ed-render-h">You can keep editing or leave; it's saved in My generations.</span>
                    {vshot.queued && <button className="ed-btn" onClick={() => cancelShot(vshot.id)}>Cancel and refund {fmt(vshot.usd)}</button>}
                  </div>
                );
              })()}
              {vshot?.state === "failed" && (
                <div className="ed-render failed" role="alert">
                  <span className="ed-render-x" aria-hidden="true">!</span>
                  <b className="ed-render-t">{vshot.reason?.title ?? "This shot failed"}</b>
                  <span className="ed-render-s">{vshot.reason?.tip ?? "Try again."}</span>
                  <span className="ed-render-h num">{fmt(vshot.usd)} refunded to your studio credit</span>
                  {view && <button className="ed-btn lime" onClick={() => { patch(view.key, (k) => ({ ...k, shotId: undefined })); }}>Edit and try again</button>}
                </div>
              )}
              <div className="ed-safe" aria-hidden="true" />
              {view && (
                <div className="ed-hud">
                  <span className="ed-tag">{vshot?.state === "done" ? "Shot" : vshot?.state === "failed" ? "Failed · refunded" : vshot ? (vshot.state === "frame" ? "Drawing storyboard…" : "Animating…") : "Storyboard"}</span>
                  <span className="ed-tag ghost">#{clips.indexOf(view) + 1} · {label(FRAMING, view.s.framing ?? "auto") === "Auto" ? "" : `${label(FRAMING, view.s.framing ?? "auto")} · `}{label(O.angles, view.s.angle)} · {label(O.moves, view.s.move)} · {view.s.lens}mm</span>
                </div>
              )}
              {view?.s.narrator?.text && <div className="ed-subs"><em>{label(NARRATORS, view.s.narrator.voice)}</em>{view.s.narrator.text}</div>}
              {!view?.s.narrator?.text && view?.s.lines[0]?.jp && <div className="ed-subs">{view.s.lines[0].jp}{view.s.lines[0].en && <small>{view.s.lines[0].en}</small>}</div>}
            </div>
            <div className="ed-transport">
              <button onClick={() => { setTime(starts[Math.max(0, at - 1)]); setSelKey(clips[Math.max(0, at - 1)].key); }} aria-label="Previous shot">⏮</button>
              <button className="ed-play" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause" : "Play"}>{playing ? "❚❚" : "▶"}</button>
              <button onClick={() => { const n = Math.min(clips.length - 1, at + 1); setTime(starts[n]); setSelKey(clips[n].key); }} aria-label="Next shot">⏭</button>
              <span className="num ed-tc">{tc(time)} <i>/ {tc(total)}</i></span>
            </div>
          </div>

          {sel && (
            <div className="ed-insp">
              <div className="ed-insp-h"><b>Shot {clips.indexOf(sel) + 1}</b>{sel.preset && <span className="ed-chip">{SCENE_PRESETS.find((p) => p.id === sel.preset)?.name}</span>}<span className="ed-sp" /><button className="ed-ib" onClick={() => duplicate(sel.key)} title="Duplicate (⌘D)">⧉</button><button className="ed-ib" onClick={() => removeClip(sel.key)} title="Delete">🗑</button></div>
              <label className="ed-lbl">What happens</label>
              <textarea className="ed-ta" rows={5} maxLength={600} value={sel.s.prompt} onChange={(e) => setS("prompt", e.target.value)} placeholder="What happens in this shot: who, where, the action, the feeling." />
              <div className="ed-refs" onDragOver={(e) => { e.preventDefault(); setDropAt("refs"); }} onDragLeave={() => setDropAt(null)} onDrop={(e) => onDropClip(e, sel.key)} data-over={dropAt === "refs" || undefined}>
                {sel.refs.map((r) => <span key={r.key} className={`ed-ref${r.expired ? " expired" : ""}`} title={r.expired ? "This image expired. Remove it and add it again." : r.name}><img src={r.src} alt="" onError={() => patch(sel.key, (c) => ({ ...c, refs: c.refs.map((x) => (x.key === r.key && !x.data && !x.pending ? { ...x, expired: true } : x)) }))} />{r.expired && <em>Expired</em>}<button aria-label="Remove reference" onClick={() => patch(sel.key, (c) => ({ ...c, refs: c.refs.filter((x) => x.key !== r.key), shotId: undefined }))}>×</button></span>)}
                {sel.s.cast.map((id) => <span key={id} className="ed-ref cast"><img src={cfg.cast.find((c) => c.id === id)?.avatar} alt="" /><button aria-label={`Remove ${castName(id)}`} onClick={() => setCast(sel.key, sel.s.cast.filter((x) => x !== id))}>×</button></span>)}
                {sel.refs.length < 4 && <button className="ed-ref add" onClick={() => setPanel("media")}>+ <small>Image</small></button>}
                {sel.s.cast.length < 3 && <button className="ed-ref add" onClick={() => setPanel("cast")}>+ <small>Cast</small></button>}
                {!sel.refs.length && !sel.s.cast.length && <span className="ed-refs-h">{sel && !sel.s.cast.length && !sel.refs.length ? <b style={{ color: "#fff" }}>Needed: add a character or reference image before generating.</b> : "Add characters and reference images, or drop them here."}</span>}
              </div>
              <div className="ed-len"><span>Length</span>{DURATIONS.map((d) => <button key={d} className={sel.s.duration === d ? "on" : ""} disabled={d > 15 && project.resolution !== "1080p"} title={d > 15 && project.resolution !== "1080p" ? "30-second takes need 1080p" : undefined} onClick={() => setS("duration", d)}>{d}s</button>)}</div>
              <div className="ed-card">
                <div className="ed-card-h">Camera</div>
                <SetRow id="framing" open={openRow} setOpen={setOpenRow} k="Shot type" v={label(FRAMING, sel.s.framing ?? "auto")}>
                  <Chips list={FRAMING} v={sel.s.framing ?? "auto"} on={(v) => { setS("framing", v); setOpenRow(null); }} />
                </SetRow>
                <SetRow id="angle" open={openRow} setOpen={setOpenRow} k="Angle" icon={<AngleIcon id={sel.s.angle} />} v={label(O.angles, sel.s.angle)}>
                  <div className="ed-icons">{O.angles.map(([id, name]) => <button key={id} className={sel.s.angle === id ? "on" : ""} onClick={() => { setS("angle", id); setOpenRow(null); }} title={name}><AngleIcon id={id} /><small>{name}</small></button>)}</div>
                </SetRow>
                <SetRow id="move" open={openRow} setOpen={setOpenRow} k="Camera move" icon={<MoveIcon id={sel.s.move} t={t} />} v={label(O.moves, sel.s.move)}>
                  <div className="ed-icons">{O.moves.map(([id, name]) => <button key={id} className={sel.s.move === id ? "on" : ""} onClick={() => { setS("move", id); setOpenRow(null); }} title={name}><MoveIcon id={id} t={t} /><small>{name}</small></button>)}</div>
                </SetRow>
                <SetRow id="lens" open={openRow} setOpen={setOpenRow} k="Lens" v={`${sel.s.lens}mm · ${Number(sel.s.lens) <= 24 ? "wide" : Number(sel.s.lens) >= 85 ? "tight" : "natural"}`}>
                  <Seg list={O.lenses} v={sel.s.lens} on={(v) => setS("lens", v)} />
                </SetRow>
              </div>
              <div className="ed-card">
                <div className="ed-card-h">Feel</div>
                <SetRow id="mood" open={openRow} setOpen={setOpenRow} k="Mood" v={label(O.moods, sel.s.mood)}>
                  <Chips list={O.moods} v={sel.s.mood} on={(v) => { setS("mood", v); setOpenRow(null); }} />
                </SetRow>
                <SetRow id="anim" open={openRow} setOpen={setOpenRow} k="Motion" v={`${label(O.intensity, sel.s.intensity)} · ${label(O.speeds, sel.s.speed)}`}>
                  <div className="ed-sub">Animation</div><Seg list={O.intensity} v={sel.s.intensity} on={(v) => setS("intensity", v)} />
                  <div className="ed-sub">Speed</div><Seg list={O.speeds} v={sel.s.speed} on={(v) => setS("speed", v)} />
                </SetRow>
                <SetRow id="style" open={openRow} setOpen={setOpenRow} k="Style" v={label(O.styles, sel.s.style)}>
                  <Chips list={O.styles} v={sel.s.style} on={(v) => { setS("style", v); setOpenRow(null); }} />
                </SetRow>
                {clips.indexOf(sel) > 0 && <SetRow id="cut" open={openRow} setOpen={setOpenRow} k="Cut from previous" v={label(O.transitions, sel.transition)}>
                  <Chips list={O.transitions} v={sel.transition} on={(v) => { patch(sel.key, (c) => ({ ...c, transition: v })); setOpenRow(null); }} />
                </SetRow>}
              </div>
            </div>
          )}
        </section>

        {/* ── Timeline ── */}
        <section className="ed-tl" aria-label="Timeline">
          <div className="ed-tl-bar">
            <button className="ed-ib" onClick={() => addClip(sel?.key)} title="Add a shot after the selected one">＋ Shot</button>
            <button className="ed-ib" disabled={!sel} onClick={() => sel && duplicate(sel.key)}>⧉ Duplicate</button>
            <button className="ed-ib" disabled={!sel || clips.length < 2} onClick={() => sel && removeClip(sel.key)}>🗑 Delete</button>
            <span className="ed-sp" />
            <span className="ed-hint">Drag presets, images or cast onto shots · drag the right edge to change length · space to play</span>
            <span className="ed-sp" />
            <label className="ed-zoom">− <input type="range" min={14} max={70} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="Zoom" /> ＋</label>
          </div>
          <div className="ed-tl-body">
            <div className="ed-tl-labels">
              <div className="ed-lab ruler" />
              <div className="ed-lab v"><span>▶</span>Shots</div>
              <div className="ed-lab"><span>▣</span>Refs</div>
              <div className="ed-lab"><span>✎</span>Dialogue</div>
              <div className="ed-lab"><span>🎙</span>Narrator</div>
            </div>
            <div className="ed-tl-scroll" onPointerDown={(e) => { if ((e.target as HTMLElement).closest(".ed-ruler")) scrub(e); }}>
              <div className="ed-tl-inner" style={{ width: Math.max(total * zoom + 240, 600) }}>
                <div className="ed-ruler">{Array.from({ length: Math.ceil(total) + 6 }, (_, i) => <span key={i} style={{ left: i * zoom }} className={i % 5 === 0 ? "maj" : ""}>{i % 5 === 0 ? `${i}s` : ""}</span>)}</div>
                {/* Shots */}
                <div className={`ed-track v${dropAt === "end" ? " over" : ""}`} onDragOver={(e) => { e.preventDefault(); setDropAt("end"); }} onDragLeave={() => setDropAt(null)} onDrop={onDropTrack}>
                  {clips.map((c, i) => {
                    const sh = shotOf(c);
                    return (
                      <div key={c.key} className={`ed-clip${c.key === sel?.key ? " on" : ""}${dropAt === c.key ? " over" : ""} s-${sh?.state ?? "draft"}`} style={{ left: starts[i] * zoom, width: c.s.duration * zoom - 3 }}
                        draggable onDragStart={(e) => setDrag(e, { kind: "clip", key: c.key })}
                        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setDropAt(c.key); }} onDragLeave={() => setDropAt(null)} onDrop={(e) => onDropClip(e, c.key)}
                        onClick={() => { setSelKey(c.key); setTime(starts[i]); setPlaying(false); }}>
                        <div className="ed-clip-strip" style={thumbOf(c) ? { backgroundImage: `url("${thumbOf(c)}")` } : undefined} />
                        <div className="ed-clip-l"><b>{i + 1}</b><span>{c.preset ? SCENE_PRESETS.find((p) => p.id === c.preset)?.name : c.s.prompt || "Empty shot"}</span></div>
                        <div className="ed-clip-st num">{sh ? ({ frame: "◔", video: "◑", done: "●", failed: "!" } as const)[sh.state] : "○"} {c.s.duration}s</div>
                        {i > 0 && (
                          <button className={`ed-tr t-${c.transition}`} title={`Cut in: ${label(O.transitions, c.transition)}`} onClick={(e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); setTrMenu(trMenu?.key === c.key ? null : { key: c.key, x: r.left, y: r.top }); }}>
                            <i />
                          </button>
                        )}
                        <span className="ed-grip" onPointerDown={(e) => startResize(e, c)} aria-label="Drag to change length" />
                      </div>
                    );
                  })}
                  <button className="ed-addclip" style={{ left: total * zoom + 6 }} onClick={() => addClip()}>＋</button>
                </div>
                {/* Refs */}
                <div className="ed-track">
                  {clips.map((c, i) => (
                    <div key={c.key} className={`ed-seg${c.key === sel?.key ? " on" : ""}`} style={{ left: starts[i] * zoom, width: c.s.duration * zoom - 3 }}
                      onDragOver={(e) => e.preventDefault()} onDrop={(e) => onDropClip(e, c.key)} onClick={() => setSelKey(c.key)}>
                      {c.refs.map((r) => <img key={r.key} src={r.src} alt="" />)}
                      {c.s.cast.map((id) => <img key={id} className="round" src={cfg.cast.find((x) => x.id === id)?.avatar} alt="" />)}
                      {!c.refs.length && !c.s.cast.length && <small>drop</small>}
                    </div>
                  ))}
                </div>
                {/* Dialogue */}
                <div className="ed-track">
                  {clips.map((c, i) => c.s.lines.length > 0 && (
                    <div key={c.key} className="ed-seg dlg" style={{ left: starts[i] * zoom, width: c.s.duration * zoom - 3 }} onClick={() => { setSelKey(c.key); setPanel("audio"); }}>
                      <small>{c.s.lines.map((l) => l.jp).join(" / ")}</small>
                    </div>
                  ))}
                </div>
                {/* Narrator */}
                <div className="ed-track">
                  {clips.map((c, i) => c.s.narrator && (
                    <div key={c.key} className="ed-seg nar" style={{ left: starts[i] * zoom, width: c.s.duration * zoom - 3 }} onClick={() => { setSelKey(c.key); setPanel("audio"); }}>
                      <span className="ed-wave sm" aria-hidden="true">{Array.from({ length: Math.max(4, Math.floor(c.s.duration * zoom / 7)) }, (_, k) => <i key={k} style={{ height: 3 + ((k * 7) % 11) }} />)}</span>
                      <small>{label(NARRATORS, c.s.narrator.voice)}{c.s.narrator.text ? ` · ${c.s.narrator.text}` : ""}</small>
                    </div>
                  ))}
                </div>
                <div className="ed-head" style={{ left: time * zoom }}><i /></div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {trMenu && (() => {
        const c = clips.find((x) => x.key === trMenu.key);
        if (!c) return null;
        return (<>
          <div className="ed-scrim" onClick={() => setTrMenu(null)} />
          <div className="ed-trm" style={{ left: Math.max(8, trMenu.x - 70), top: trMenu.y - 8 }} role="menu" aria-label="Cut in">
            <div className="ed-k">Cut into shot {clips.indexOf(c) + 1}</div>
            {O.transitions.map(([id, name]) => <button key={id} role="menuitem" className={c.transition === id ? "on" : ""} onClick={() => { patch(c.key, (x) => ({ ...x, transition: id })); setTrMenu(null); }}><span className={`ed-trm-ic t-${id}`} />{name}</button>)}
          </div>
        </>);
      })()}
      {dialogs}
      {tour !== null && <Tour step={tour} setStep={setTour} onStarter={(st) => { loadStarter(st); }} setPanel={setPanel} />}
    </div>
    </>
  );
}

function Chips({ list, v, on }: { list: Opt[]; v: string; on: (v: string) => void }) {
  return <div className="ed-chips">{list.map(([id, name]) => <button key={id} className={v === id ? "on" : ""} onClick={() => on(id)}>{name}</button>)}</div>;
}
/** The monitor's video: follows the timeline while playing, otherwise loops the selected shot quietly. */
function Player({ src, poster, playing, at }: { src: string; poster?: string; playing: boolean; at: number }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current; if (!v) return;
    if (playing) { if (Math.abs(v.currentTime - at) > 0.4) v.currentTime = at; v.play().catch(() => {}); } else v.pause();
  }, [playing, Math.floor(at)]);
  return <video ref={ref} src={src} poster={poster} playsInline loop={!playing} muted={!playing} autoPlay={!playing} />;
}

/** A preset's looping example clip; falls back to its still with a slow push-in if the clip is missing. */
function LoopTile({ id }: { id: string }) {
  const [still, setStill] = useState(false);
  const v = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = v.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) el.play().catch(() => {}); else el.pause(); }, { threshold: 0.2 });
    io.observe(el); return () => io.disconnect();
  }, [still]);
  return (
    <span className="ed-pc-m">
      {still
        ? <img className="kb" src={`/studio/scenes/${id}.jpg`} alt="" loading="lazy" draggable={false} />
        : <video ref={v} src={`/studio/scenes/${id}.mp4`} poster={`/studio/scenes/${id}.jpg`} muted loop playsInline preload="metadata" onError={() => setStill(true)} />}
    </span>
  );
}

type Starter = { id: string; title: string; jp: string; blurb: string; shots: { preset: string; cut?: string; narrator?: { voice: string; text: string } }[] };
const STARTERS: Starter[] = [
  { id: "duel", title: "Rooftop duel", jp: "決闘", blurb: "Stand-off, clash, the finishing shockwave",
    shots: [{ preset: "standoff", narrator: { voice: "storyteller", text: "二人は、もう言葉を交わさなかった。" } }, { preset: "clash", cut: "smash" }, { preset: "showdown", cut: "flash" }] },
  { id: "awaken", title: "The awakening", jp: "覚醒", blurb: "A look, the power, the world it changes",
    shots: [{ preset: "eyes" }, { preset: "powerup", cut: "match" }, { preset: "reveal", cut: "whip" }] },
  { id: "rain", title: "After the rain", jp: "雨上がり", blurb: "A chase that ends in a confession",
    shots: [{ preset: "chase" }, { preset: "rain", cut: "dissolve", narrator: { voice: "soft", text: "その夜、やっと言えた。" } }] },
];

const STEPS: { sel: string; title: string; body: string; panel?: Panel }[] = [
  { sel: ".ed-rail", title: "1 · The menu", body: "Everything you can add lives here. Hover to see the names, or pin it open at the bottom." },
  { sel: ".ed-drawer", title: "2 · Scene presets", body: "Each tile is a directed shot with a live preview. Click one to use it for the selected shot, or drag it onto the timeline to add a shot.", panel: "presets" },
  { sel: ".ed-tl", title: "3 · The timeline", body: "One block is one shot. Drag the right edge to change its length, drag blocks to reorder, and click the diamond between shots to pick the cut." },
  { sel: ".ed-insp", title: "4 · Direct the shot", body: "Write what happens, then choose shot type, angle, camera move, lens and mood. Drop images here as references." },
  { sel: ".ed-drawer", title: "5 · Voice & narration", body: "Pick a narrator voice and write the line. It plays as a subtitle here and is voiced when you generate.", panel: "audio" },
  { sel: ".ed-top", title: "6 · Generate", body: "Generate one shot to test it, or all of them. The price is shown before you pay. Then export the film from the Export panel." },
];

/** First-visit guide: a welcome with ready-made starters, then a spotlight walk through the editor. */
function Tour({ step, setStep, onStarter, setPanel }: { step: number; setStep: (n: number | null) => void; onStarter: (s: Starter) => void; setPanel: (p: Panel) => void }) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const done = () => { try { localStorage.setItem(TOUR, "1"); } catch { /* private mode */ } setStep(null); };
  const cur = step >= 0 ? STEPS[step] : null;
  useEffect(() => {
    if (!cur) return;
    if (cur.panel) setPanel(cur.panel);
    const find = () => { const el = document.querySelector(cur.sel); setRect(el ? el.getBoundingClientRect() : null); };
    const id = window.setTimeout(find, 60);
    window.addEventListener("resize", find);
    return () => { window.clearTimeout(id); window.removeEventListener("resize", find); };
  }, [step]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") done(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);

  if (!cur) return (
    <div className="ed-tour-scrim" role="dialog" aria-modal="true" aria-label="Welcome to Yume Studio">
      <div className="ed-welcome">
        <span className="kj">YUME STUDIO</span>
        <h2>Make an anime scene in three steps</h2>
        <ol className="ed-how">
          <li><b>Pick shots</b><span>Drag scene presets onto the timeline. Each one is a directed shot.</span></li>
          <li><b>Direct them</b><span>Cast your characters, set the camera, cuts and a narrator.</span></li>
          <li><b>Generate</b><span>Every shot is drawn and animated, then cut together into one film.</span></li>
        </ol>
        <p className="ed-hint">Start from an example, or a blank timeline.</p>
        <div className="ed-starters">
          {STARTERS.map((st) => (
            <button key={st.id} className="ed-starter" onClick={() => { onStarter(st); setStep(0); }}>
              <span className="ed-starter-m">{st.shots.map((x) => <img key={x.preset} src={`/studio/scenes/${x.preset}.jpg`} alt="" />)}</span>
              <span className="kj">{st.jp}</span><b>{st.title}</b><small>{st.blurb} · {st.shots.length} shots</small>
            </button>
          ))}
        </div>
        <div className="ed-tour-f"><button className="ed-btn ghost" onClick={done}>Skip, start blank</button><button className="ed-btn lime" onClick={() => setStep(0)}>Show me around →</button></div>
      </div>
    </div>
  );

  const r = rect ?? new DOMRect(window.innerWidth / 2 - 150, window.innerHeight / 2 - 60, 300, 120);
  const pad = 6;
  const right = r.right + 340 < window.innerWidth, below = r.bottom + 190 < window.innerHeight;
  const pos = r.width > window.innerWidth * 0.6
    ? { left: Math.max(12, r.left + 24), top: below ? r.bottom + 14 : Math.max(12, r.top - 190) }
    : right ? { left: r.right + 16, top: Math.min(Math.max(12, r.top), window.innerHeight - 200) }
    : { left: Math.max(12, r.left - 336), top: Math.min(Math.max(12, r.top), window.innerHeight - 200) };
  return (
    <div className="ed-tour" role="dialog" aria-modal="true" aria-label={cur.title}>
      <div className="ed-spot" style={{ left: r.left - pad, top: r.top - pad, width: r.width + pad * 2, height: r.height + pad * 2 }} />
      <div className="ed-coach" style={pos}>
        <span className="ed-coach-n num">{step + 1} / {STEPS.length}</span>
        <b>{cur.title.replace(/^\d · /, "")}</b>
        <p>{cur.body}</p>
        <div className="ed-tour-f">
          <button className="ed-btn ghost" onClick={done}>Skip</button>
          {step > 0 && <button className="ed-btn ghost" onClick={() => setStep(step - 1)}>Back</button>}
          <button className="ed-btn lime" onClick={() => (step + 1 < STEPS.length ? setStep(step + 1) : done())}>{step + 1 < STEPS.length ? "Next" : "Start creating"}</button>
        </div>
      </div>
    </div>
  );
}

/** One inspector setting: a compact row showing the current value; click to open its picker beneath. */
function SetRow({ id, open, setOpen, k, v, icon, children }: { id: string; open: string | null; setOpen: (s: string | null) => void; k: string; v: string; icon?: ReactNode; children: ReactNode }) {
  const on = open === id;
  return (
    <div className={`ed-row${on ? " open" : ""}`}>
      <button className="ed-row-h" onClick={() => setOpen(on ? null : id)} aria-expanded={on}>
        <span className="ed-row-k">{k}</span>
        <span className="ed-row-v">{icon && <span className="ed-row-ic">{icon}</span>}{v}</span>
        <span className="ed-row-c" aria-hidden="true">›</span>
      </button>
      {on && <div className="ed-row-b">{children}</div>}
    </div>
  );
}
