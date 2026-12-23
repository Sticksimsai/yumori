import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as RKey, type PointerEvent as RPointer } from "react";
import { Icon } from "../components/ui";
import type { Program, Source } from "../lib/clips";
import { cueAt, draw, exportClip, loadFonts, SHEET, sheetFrame, SIZES, SUB_Y, total, type Cut, type Look, type Shape, type SubStyle } from "../lib/clip-maker";
import { fileName } from "../lib/download";

export const titleOf = (s: Source) => s.title?.en || s.title?.jp || s.kind;
const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
const lengthOf = (s: Source) => { const m = s.length?.match(/^(\d+):(\d+)$/); return m ? Number(m[1]) * 60 + Number(m[2]) : 60; };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const MIN = 0.5;
const newCut = (s: Source, from = s.start ?? 0, to = from + 8): Cut => ({ key: crypto.randomUUID(), source: s, from, to, x: 0.5, y: 0.5, zoom: 1, whole: false });
const SUBS: [SubStyle, string][] = [["yumori", "Yumori"], ["pop", "Pop"], ["box", "Box"], ["minimal", "Minimal"], ["off", "None"]];
const SHAPES: [Shape, string][] = [["9:16", "Tall"], ["1:1", "Square"], ["16:9", "Wide"]];

/** Small pictures along the episode: from its ready-made sheet when there is one, otherwise taken from the video itself. */
type Strip = { pics: string[]; sheet?: HTMLImageElement };
const strips = new Map<string, Strip>();
function useStrip(s: Source | undefined, n = 14): Strip {
  const [strip, setStrip] = useState<Strip>({ pics: [] });
  useEffect(() => {
    if (!s) return;
    if (strips.has(s.id)) { setStrip(strips.get(s.id)!); return; }
    setStrip({ pics: [] });
    let on = true, v: HTMLVideoElement | null = null;
    const c = Object.assign(document.createElement("canvas"), { width: 128, height: 72 }), g = c.getContext("2d")!, out: string[] = [];
    const fromVideo = () => {
      const el = (v = Object.assign(document.createElement("video"), { crossOrigin: "anonymous", muted: true, playsInline: true, preload: "auto", src: s.edit ?? s.video }));
      const next = () => { el.currentTime = Math.max(0.05, ((out.length + 0.5) / n) * el.duration); };
      el.onloadeddata = next;
      el.onseeked = () => {
        if (!on) return;
        try { g.drawImage(el, 0, 0, 128, 72); out.push(c.toDataURL("image/jpeg", 0.7)); } catch { return; }
        setStrip({ pics: [...out] });
        if (out.length < n) next(); else { strips.set(s.id, { pics: out }); el.removeAttribute("src"); el.load(); }
      };
    };
    if (s.strip) {
      const im = new Image(); im.crossOrigin = "anonymous";
      im.onload = () => {
        if (!on) return;
        try { for (let i = 0; i < n; i++) { const [x, y] = sheetFrame((i + 0.5) / n, 1); g.drawImage(im, x, y, SHEET.w, SHEET.h, 0, 0, 128, 72); out.push(c.toDataURL("image/jpeg", 0.75)); } } catch { out.length = 0; fromVideo(); return; }
        const r = { pics: out, sheet: im }; strips.set(s.id, r); setStrip(r);
      };
      im.onerror = () => { if (on) fromVideo(); };
      im.src = s.strip;
    } else fromVideo();
    return () => { on = false; if (v) { v.onseeked = null; v.removeAttribute("src"); v.load(); } };
  }, [s, n]);
  return strip;
}

export default function Editor({ p, first, moment, onRules, onSubmit }: { p: Program; first?: string; moment?: { at: number; x: number }; onRules: () => void; onSubmit: () => void }) {
  const start = p.sources.find((s) => s.id === first) ?? p.sources[0];
  const [cuts, setCuts] = useState<Cut[]>(() => (start ? [moment ? { ...newCut(start, moment.at), x: moment.x } : newCut(start)] : [])), [sel, setSel] = useState(0);
  const [look, setLook] = useState<Look>({ shape: "9:16", subs: "yumori", subSize: 1, subY: SUB_Y["9:16"], hook: "", hookStyle: "box", hookAll: false });
  const [durs, setDurs] = useState<Record<string, number>>({}), [at, setAt] = useState(() => cuts[0]?.from ?? 0), [playing, setPlaying] = useState(false), [panel, setPanel] = useState<"subs" | "hook" | "frame">("subs");
  const [prog, setProg] = useState<number | null>(null), [err, setErr] = useState(""), [done, setDone] = useState<{ url: string; text: string; name: string } | null>(null), [copied, setCopied] = useState(false);
  const video = useRef<HTMLVideoElement>(null), canvas = useRef<HTMLCanvasElement>(null), track = useRef<HTMLDivElement>(null), dialog = useRef<HTMLDialogElement>(null), stop = useRef(false);
  const cut = cuts[Math.min(sel, cuts.length - 1)] as Cut | undefined, src = cut?.source, dur = src ? durs[src.id] ?? lengthOf(src) : 0;
  const [W, H] = SIZES[look.shape], len = total(cuts), { pics, sheet } = useStrip(src);
  const [waiting, setWaiting] = useState(true);
  const live = useRef({ cuts, sel, look, playing, sheet, dur }); live.current = { cuts, sel, look, playing, sheet, dur };
  const spot = useRef(cuts[0]?.from ?? 0); // where the playhead was last put, for the picture shown while the video catches up

  const patch = useCallback((d: Partial<Cut>, i = live.current.sel) => setCuts((cs) => cs.map((c, k) => (k === i ? { ...c, ...d } : c))), []);
  const seek = useCallback((t: number) => { spot.current = t; const v = video.current; if (v) v.currentTime = Math.max(0, Math.min(v.duration || t, t)); setAt(t); }, []);
  const halt = useCallback(() => { video.current?.pause(); setPlaying(false); }, []);
  const choose = useCallback((i: number, play = false) => {
    const { cuts: cs, sel: now } = live.current, c = cs[i]; if (!c) return;
    const same = cs[now]?.source.id === c.source.id;
    spot.current = c.from; setSel(i); if (!play) halt();
    if (same) { seek(c.from); if (play) video.current?.play().catch(() => setPlaying(false)); } // another episode starts once it has loaded
  }, [halt, seek]);

  useEffect(() => { loadFonts(); }, []);
  // The preview is drawn with the same code as the finished file, and plays the cuts one after another.
  useEffect(() => {
    let raf = 0, last = -1, late = 0, shown = true;
    const still = Object.assign(document.createElement("canvas"), { width: SHEET.w, height: SHEET.h }), sg = still.getContext("2d")!;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const v = video.current, c = canvas.current, g = c?.getContext("2d"), L = live.current, k = L.cuts[L.sel];
      if (!v || !c || !g || !k) return;
      if (!v.paused && !v.seeking && v.currentTime >= k.to - 0.02) { if (L.cuts.length === 1) v.currentTime = k.from; else choose((L.sel + 1) % L.cuts.length, true); }
      const ready = v.readyState >= 2, known = v.readyState >= 1;
      if (known && Math.abs(v.currentTime - last) > 0.04) { last = v.currentTime; setAt(last); }
      late = ready ? 0 : late || performance.now();
      const wait = !ready && performance.now() - late > 350;
      if (wait !== shown) { shown = wait; setWaiting(wait); }
      const before = total(L.cuts.slice(0, L.sel)), t = ready ? v.currentTime : spot.current, at = Math.max(0, before + t - k.from), cue = cueAt(k.source, t);
      // Until the video has the frame, the nearest one from the sheet stands in, so dragging always shows where you are.
      if (ready) draw(g, c.width, c.height, v, v.videoWidth, v.videoHeight, k, L.look, cue, t, at);
      else if (L.sheet) { const [x, y] = sheetFrame(t, L.dur); sg.drawImage(L.sheet, x, y, SHEET.w, SHEET.h, 0, 0, SHEET.w, SHEET.h); draw(g, c.width, c.height, still, SHEET.w, SHEET.h, k, L.look, cue, t, at); }
      else if (!known) draw(g, c.width, c.height, still, 0, 0, k, L.look, undefined, t, at);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [choose]);
  useEffect(() => () => { if (done) URL.revokeObjectURL(done.url); }, [done]);
  useEffect(() => { if (done && !dialog.current?.open) dialog.current?.showModal(); }, [done]);

  const play = useCallback(() => {
    const v = video.current, L = live.current, k = L.cuts[L.sel]; if (!v || !k) return;
    if (!v.paused) return halt();
    if (v.currentTime < k.from - 0.05 || v.currentTime >= k.to - 0.05) v.currentTime = k.from;
    v.play().then(() => setPlaying(true), () => {});
  }, [halt]);
  const setFrom = useCallback((t: number) => { const c = live.current.cuts[live.current.sel]; if (!c) return; const end = video.current?.duration || c.to, f = clamp(t, 0, end - MIN); patch(f <= c.to - MIN ? { from: f } : { from: f, to: Math.min(end, f + Math.max(3, c.to - c.from)) }); }, [patch]);
  const setTo = useCallback((t: number) => { const c = live.current.cuts[live.current.sel]; if (!c) return; const e = clamp(t, MIN, video.current?.duration || c.to); patch(e >= c.from + MIN ? { to: e } : { to: e, from: Math.max(0, e - Math.max(3, c.to - c.from)) }); }, [patch]);
  const split = useCallback(() => {
    const L = live.current, c = L.cuts[L.sel], t = video.current?.currentTime ?? 0;
    if (!c || t < c.from + MIN || t > c.to - MIN) return;
    setCuts(L.cuts.flatMap((k, i) => (i === L.sel ? [{ ...k, to: t }, { ...k, key: crypto.randomUUID(), from: t }] : [k]))); setSel(L.sel + 1);
  }, []);
  const add = () => {
    if (!src || !cut) return;
    const from = cut.to + MIN < dur - 2 ? cut.to + MIN : 0;
    halt(); setCuts([...cuts.slice(0, sel + 1), { ...newCut(src, from, Math.min(dur, from + 5)), x: cut.x, y: cut.y, zoom: cut.zoom, whole: cut.whole }, ...cuts.slice(sel + 1)]); setSel(sel + 1); seek(from);
  };
  const remove = (i: number) => { if (cuts.length < 2) return; const c = cuts.filter((_, k) => k !== i), n = clamp(i <= sel ? sel - (i < sel ? 1 : 0) : sel, 0, c.length - 1); halt(); setCuts(c); setSel(n); seek(c[n].from); };
  const move = (i: number, d: number) => { const c = [...cuts], [k] = c.splice(i, 1); c.splice(i + d, 0, k); setCuts(c); setSel(i + d); };
  const swap = (s: Source) => { if (s.id === src?.id || !cut) return; halt(); setErr(""); setCuts(cuts.map((c, i) => (i === sel ? { ...newCut(s), key: c.key, zoom: c.zoom, whole: c.whole } : c))); setAt(s.start ?? 0); spot.current = s.start ?? 0; };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (dialog.current?.open || e.metaKey || e.ctrlKey || e.altKey || el.closest("input, textarea, select, [role=slider]")) return;
      const v = video.current, k = e.key.toLowerCase(); if (!v) return;
      if (k === " ") { if (el.closest("button, a")) return; play(); }
      else if (k === "i") setFrom(v.currentTime); else if (k === "o") setTo(v.currentTime); else if (k === "s") split();
      else if (k === "arrowleft") seek(v.currentTime - (e.shiftKey ? 1 : 0.1)); else if (k === "arrowright") seek(v.currentTime + (e.shiftKey ? 1 : 0.1));
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [play, seek, setFrom, setTo, split]);

  // ── dragging on the timeline and the picture ──
  const drag = (what: "from" | "to" | "move" | "seek") => (e: RPointer) => {
    if (e.button || !cut || !track.current) return;
    e.preventDefault(); e.stopPropagation(); halt();
    const box = track.current.getBoundingClientRect(), time = (x: number) => clamp(((x - box.left) / box.width) * dur, 0, dur), t0 = time(e.clientX), was = cut;
    const go = (x: number) => {
      const t = time(x);
      if (what === "from") { const f = clamp(was.from + t - t0, 0, was.to - MIN); patch({ from: f }); seek(f); }
      else if (what === "to") { const f = clamp(was.to + t - t0, was.from + MIN, dur); patch({ to: f }); seek(f - 0.03); }
      else if (what === "move") { const l = was.to - was.from, f = clamp(was.from + t - t0, 0, dur - l); patch({ from: f, to: f + l }); seek(f); }
      else seek(t);
    };
    if (what === "seek") go(e.clientX);
    let moved = false;
    const on = (m: PointerEvent) => { if (Math.abs(m.clientX - e.clientX) > 3) moved = true; if (moved || what === "seek") go(m.clientX); };
    const off = (m: PointerEvent) => { window.removeEventListener("pointermove", on); window.removeEventListener("pointerup", off); window.removeEventListener("pointercancel", off); if (!moved && what === "move") seek(time(m.clientX)); };
    window.addEventListener("pointermove", on); window.addEventListener("pointerup", off); window.addEventListener("pointercancel", off);
  };
  const nudge = (what: "from" | "to") => (e: RKey) => {
    const d = e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : 0; if (!d || !cut) return;
    e.preventDefault(); const t = cut[what] + d * (e.shiftKey ? 1 : 0.1); if (what === "from") { setFrom(t); seek(Math.max(0, t)); } else { setTo(t); seek(t); }
  };
  const pan = (e: RPointer<HTMLCanvasElement>) => {
    const c = cut, v = video.current, el = e.currentTarget; if (!c || !v || e.button) return;
    const box = el.getBoundingClientRect(), k = Math.max(box.width / v.videoWidth, box.height / v.videoHeight) * c.zoom, spareX = v.videoWidth * k - box.width, spareY = v.videoHeight * k - box.height;
    let moved = false;
    const on = (m: PointerEvent) => {
      const dx = m.clientX - e.clientX, dy = m.clientY - e.clientY; if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
      if (moved && !c.whole) patch({ x: spareX > 1 ? clamp(c.x - dx / spareX, 0, 1) : c.x, y: spareY > 1 ? clamp(c.y - dy / spareY, 0, 1) : c.y });
    };
    const off = (m: PointerEvent) => { window.removeEventListener("pointermove", on); window.removeEventListener("pointerup", off); window.removeEventListener("pointercancel", off); if (!moved && m.type === "pointerup") play(); };
    window.addEventListener("pointermove", on); window.addEventListener("pointerup", off); window.addEventListener("pointercancel", off);
  };

  const lead = useMemo(() => { const n: Record<string, number> = {}; for (const c of cuts) n[c.source.charId] = (n[c.source.charId] ?? 0) + c.to - c.from; return Object.entries(n).sort((q, r) => r[1] - q[1])[0]?.[0]; }, [cuts]);
  const nearlyAll = cuts.length === 1 && len > 0.8 * dur;
  const why = len < p.minSeconds ? `Add ${(p.minSeconds - len).toFixed(1)} more seconds` : len > p.maxSeconds ? `Trim ${(len - p.maxSeconds).toFixed(1)} seconds` : nearlyAll ? "Nearly the whole episode. Pick the best part" : "";
  const make = async () => {
    halt(); setErr(""); setProg(0); stop.current = false; setCopied(false);
    try {
      const blob = await exportClip(cuts, look, setProg, () => stop.current), s = p.series.find((q) => q.id === lead), main = cuts.find((c) => c.source.charId === lead)!.source;
      setDone({ url: URL.createObjectURL(blob), text: `\n\n@${p.handle} ${s?.tag ?? ""} #ad`, name: fileName(main.charId, titleOf(main), "clip") });
    } catch (e) { if (!stop.current) setErr(e instanceof Error && /browser|Chrome/.test(e.message) ? e.message : "The clip couldn't be made. Try shorter cuts, or reload the page."); }
    finally { setProg(null); }
  };
  const loaded = (v: HTMLVideoElement) => {
    if (!src || !cut) return;
    setDurs((d) => ({ ...d, [src.id]: v.duration }));
    setCuts((cs) => cs.map((c) => (c.source.id === src.id && c.to > v.duration ? { ...c, to: v.duration, from: Math.min(c.from, Math.max(0, v.duration - MIN)) } : c)));
    v.currentTime = Math.max(cut.from, Math.min(cut.to - 0.05, spot.current)) + 0.01;
    if (live.current.playing) v.play().catch(() => setPlaying(false));
  };
  const shape = (s: Shape) => setLook({ ...look, shape: s, subY: SUB_Y[s] });
  const pct = (t: number) => `${dur ? (t / dur) * 100 : 0}%`;
  const marks = useMemo(() => { const step = dur > 40 ? 10 : 5; return Array.from({ length: Math.floor(dur / step) + 1 }, (_, i) => i * step).filter((t) => t < dur - 1.5); }, [dur]);

  if (!cut || !src) return <p className="clip-empty">No full episodes yet. They'll show up here as they air.</p>;
  return (
    <div className="cx" onClick={(e) => { const b = (e.target as HTMLElement).closest("button"); if (b && e.detail > 0) b.blur(); }}>
      <aside className="cx-lib" aria-label="Footage">
        <h3>Footage</h3>
        <div>{p.sources.map((s) => <button key={s.id} className={s.id === src.id ? "on" : ""} aria-pressed={s.id === src.id} onClick={() => swap(s)}>{s.poster ? <img src={s.poster} alt="" loading="lazy" /> : <i />}<span><b>{titleOf(s)}</b><small>{p.series.find((q) => q.id === s.charId)?.name ?? s.charId} <span className="num">{s.length}</span></small></span></button>)}</div>
      </aside>

      <section className="cx-stage" aria-label="Preview">
        <div className="cx-seg" role="radiogroup" aria-label="Shape">{SHAPES.map(([s, l]) => <button key={s} role="radio" aria-checked={look.shape === s} className={look.shape === s ? "on" : ""} onClick={() => shape(s)}><i style={{ aspectRatio: s.replace(":", "/") }} />{l}</button>)}</div>
        <div className="cx-screen" data-shape={look.shape}><canvas ref={canvas} width={W / 2} height={H / 2} style={{ aspectRatio: `${W}/${H}` }} onPointerDown={pan} data-pan={!cut.whole} aria-label="Preview. Click to play, drag to move the picture." />{waiting && <span className="cx-wait" role="status"><i />{sheet ? "Sharpening…" : "Loading the episode…"}</span>}</div>
        <video key={src.id} ref={video} src={src.edit ?? src.video} crossOrigin="anonymous" playsInline preload="auto" className="clip-hidden" onLoadedMetadata={(e) => loaded(e.currentTarget)} onError={() => { halt(); setErr("That episode couldn't be loaded. Pick another one."); }} />
      </section>

      <aside className="cx-side">
        <div className="cx-seg" role="tablist" aria-label="Edit">{([["subs", "Subtitles"], ["hook", "Hook"], ["frame", "Frame"]] as const).map(([k, l]) => <button key={k} role="tab" aria-selected={panel === k} className={panel === k ? "on" : ""} onClick={() => setPanel(k)}>{l}</button>)}</div>
        <div className="cx-panel" role="tabpanel">
          {panel === "subs" && (src.clean ? <>
            <div className="cx-styles">{SUBS.map(([k, l]) => <button key={k} aria-pressed={look.subs === k} className={look.subs === k ? "on" : ""} onClick={() => setLook({ ...look, subs: k })}><span className={`cx-eg s-${k}`}>{k === "off" ? "–" : k === "pop" ? <>COME <em>FIND</em> ME</> : k === "yumori" ? <><em>KURAYAMI</em>Come find me</> : <span>Come find me</span>}</span><small>{l}</small></button>)}</div>
            {look.subs !== "off" && <><label className="cx-range">Size<input type="range" min={0.6} max={1.5} step={0.05} value={look.subSize} onChange={(e) => setLook({ ...look, subSize: Number(e.target.value) })} /></label>
              <label className="cx-range">Height<input type="range" min={0.1} max={0.7} step={0.01} value={1 - look.subY} onChange={(e) => setLook({ ...look, subY: 1 - Number(e.target.value) })} /></label></>}
            {!src.cues?.length && <p className="clip-note">Nobody speaks in this one, so there are no subtitles.</p>}
          </> : <p className="clip-note">The clean version of this episode isn't ready yet, so its subtitles are part of the picture. Use Whole picture under Frame to keep them in.</p>)}
          {panel === "hook" && <>
            <div className="field"><label htmlFor="cx-hook">Text at the top</label><textarea id="cx-hook" className="input" rows={3} maxLength={90} placeholder="She let her own flame go out" value={look.hook} onChange={(e) => setLook({ ...look, hook: e.target.value })} /></div>
            <div className="cx-seg">{([["box", "White box"], ["plain", "Outline"]] as const).map(([k, l]) => <button key={k} aria-pressed={look.hookStyle === k} className={look.hookStyle === k ? "on" : ""} onClick={() => setLook({ ...look, hookStyle: k })}>{l}</button>)}</div>
            <div className="cx-seg">{([[false, "First 3 seconds"], [true, "Whole clip"]] as const).map(([k, l]) => <button key={l} aria-pressed={look.hookAll === k} className={look.hookAll === k ? "on" : ""} onClick={() => setLook({ ...look, hookAll: k })}>{l}</button>)}</div>
          </>}
          {panel === "frame" && <>
            <div className="cx-seg">{([[false, "Fill the frame"], [true, "Whole picture"]] as const).map(([k, l]) => <button key={l} aria-pressed={cut.whole === k} className={cut.whole === k ? "on" : ""} onClick={() => patch({ whole: k })}>{l}</button>)}</div>
            {!cut.whole && <><label className="cx-range">Left to right<input type="range" min={0} max={1} step={0.01} value={cut.x} onChange={(e) => patch({ x: Number(e.target.value) })} /></label>
              <label className="cx-range">Zoom<input type="range" min={1} max={2.5} step={0.05} value={cut.zoom} onChange={(e) => patch({ zoom: Number(e.target.value) })} /></label>
              <p className="clip-note">Or drag the picture. Each cut keeps its own framing.</p></>}
          </>}
        </div>
        <div className="cx-export">
          <p><b className="num">{len.toFixed(1)}s</b> <span className={why ? "bad" : ""}>{why || `of ${p.maxSeconds}s`}</span></p>
          {prog == null ? <button className="btn block" disabled={Boolean(why)} onClick={make}><Icon name="download" size={16} />Make clip</button>
            : <div className="clip-prog"><i><b style={{ width: `${prog * 100}%` }} /></i><span className="num">{Math.round(prog * 100)}%</span><button className="tl" onClick={() => { stop.current = true; }}>Stop</button></div>}
          {err && <p className="clip-err" role="alert">{err}</p>}
        </div>
      </aside>

      <section className="cx-time" aria-label="Timeline">
        <div className="cx-bar">
          <button className="cx-play" onClick={play} aria-label={playing ? "Pause" : "Play"}><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d={playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4v16l13-8z"} fill="currentColor" /></svg></button>
          <span className="num cx-now">{clock(at)} <span className="mu">/ {clock(dur)}</span></span>
          <span className="cx-tools">
            <button onClick={() => setFrom(at)} title="Start the cut here (I)">Start here <kbd>I</kbd></button>
            <button onClick={() => setTo(at)} title="End the cut here (O)">End here <kbd>O</kbd></button>
            <button onClick={split} title="Split the cut here (S)"><Icon name="cut" size={15} />Split <kbd>S</kbd></button>
          </span>
        </div>
        <div className="cx-tracks">
          <div className="cx-inner" ref={track}>
            <div className="cx-ruler num" onPointerDown={drag("seek")}>{marks.map((t) => <span key={t} style={{ left: pct(t) }}>{Math.floor(t / 60)}:{String(t % 60).padStart(2, "0")}</span>)}</div>
            {(src.cues?.length ?? 0) > 0 && <div className="cx-cues">{src.cues!.map((c, i) => <button key={i} style={{ left: pct(c.start), width: pct(c.end - c.start) }} title={`${c.who ? `${c.who}: ` : ""}${c.en}`} onClick={() => seek(c.start + 0.05)}>{c.en}</button>)}</div>}
            <div className="cx-film" onPointerDown={drag("seek")}>
              {Array.from({ length: 14 }, (_, i) => (pics[i] ? <img key={i} src={pics[i]} alt="" draggable={false} /> : <i key={i} className="cx-ghosted" />))}
              {cuts.map((c, i) => i !== sel && c.source.id === src.id && <button key={c.key} className="cx-ghost num" style={{ left: pct(c.from), width: pct(c.to - c.from) }} onPointerDown={(e) => e.stopPropagation()} onClick={() => choose(i)} aria-label={`Select cut ${i + 1}`}>{i + 1}</button>)}
              <div className="cx-range-box" style={{ left: pct(cut.from), width: pct(cut.to - cut.from) }} onPointerDown={drag("move")}>
                <span role="slider" tabIndex={0} aria-label="Start of the cut" aria-valuemin={0} aria-valuemax={Math.round(dur)} aria-valuenow={Number(cut.from.toFixed(1))} aria-valuetext={clock(cut.from)} onPointerDown={drag("from")} onKeyDown={nudge("from")} />
                <b className="num">{(cut.to - cut.from).toFixed(1)}s</b>
                <span role="slider" tabIndex={0} aria-label="End of the cut" aria-valuemin={0} aria-valuemax={Math.round(dur)} aria-valuenow={Number(cut.to.toFixed(1))} aria-valuetext={clock(cut.to)} onPointerDown={drag("to")} onKeyDown={nudge("to")} />
              </div>
            </div>
            <i className="cx-head" style={{ left: pct(at) }} />
          </div>
        </div>
        <div className="cx-seq" aria-label="Cuts in your clip">
          <b>Your clip</b>
          <ol>{cuts.map((c, i) => <li key={c.key} className={i === sel ? "on" : ""} style={{ "--n": c.to - c.from } as CSSProperties}>
            <button className="cx-cut" onClick={() => choose(i)} aria-pressed={i === sel}>{c.source.poster && <img src={c.source.poster} alt="" />}<span><b>{i + 1}. {titleOf(c.source)}</b><small className="num">{clock(c.from)} to {clock(c.to)}</small></span></button>
            {i === sel && cuts.length > 1 && <span className="cx-order"><button disabled={!i} onClick={() => move(i, -1)} aria-label="Move earlier">←</button><button disabled={i === cuts.length - 1} onClick={() => move(i, 1)} aria-label="Move later">→</button><button onClick={() => remove(i)} aria-label="Remove cut">×</button></span>}
          </li>)}</ol>
          <button className="btn ghost cx-add" onClick={add}><Icon name="plus" size={15} />Add cut</button>
        </div>
      </section>

      <dialog ref={dialog} className="cx-done" aria-labelledby="cx-done-t" onClose={() => setDone(null)}>
        {done && <><div className="cx-done-v"><video src={done.url} controls playsInline autoPlay loop /></div>
          <div className="cx-done-t">
            <h3 id="cx-done-t">Your clip is ready</h3>
            <a className="btn block" href={done.url} download={done.name}><Icon name="download" size={16} />Download</a>
            <p className="clip-note num">{done.name}</p>
            <p>Upload it to X from {p.early ? "your own account" : "the account you signed in with"}, and keep these words in the post:</p>
            <pre>{done.text.trim()}</pre>
            <div className="row wrap"><button className="btn ghost" onClick={() => navigator.clipboard.writeText(done.text.trim()).then(() => setCopied(true), () => {})}>{copied ? "Copied" : "Copy words"}</button><a className="btn ghost" href={`https://x.com/intent/post?text=${encodeURIComponent(done.text)}`} target="_blank" rel="noopener noreferrer">Open X</a></div>
            <div className="cx-done-end"><button className="tl" onClick={() => { dialog.current?.close(); onSubmit(); }}>{p.early ? "Save the link" : "Submit the link"}</button><button className="tl" onClick={() => { dialog.current?.close(); onRules(); }}>Read the rules</button><button className="tl" onClick={() => dialog.current?.close()}>Keep editing</button></div>
          </div></>}
      </dialog>
    </div>
  );
}
