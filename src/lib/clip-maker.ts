// Cuts a clip out of Yumori episodes in the browser: nothing is uploaded. Every frame goes through the same draw()
// for the preview and the finished file, so what you see is what you get. The footage carries no subtitles of its
// own: they're drawn here, wrapped to whatever shape the clip is.
import type { Cue, Source } from "./clips";

export type Shape = "9:16" | "1:1" | "16:9";
export type SubStyle = "yumori" | "pop" | "box" | "minimal" | "off";
export type Frame = { x: number; y: number; zoom: number; whole: boolean };
export type Cut = Frame & { key: string; source: Source; from: number; to: number };
export type Look = { shape: Shape; subs: SubStyle; subSize: number; subY: number; hook: string; hookStyle: "box" | "plain"; hookAll: boolean };
export const SIZES: Record<Shape, [number, number]> = { "9:16": [1080, 1920], "1:1": [1080, 1080], "16:9": [1920, 1080] };
export const SUB_Y: Record<Shape, number> = { "9:16": 0.74, "1:1": 0.84, "16:9": 0.86 };
export const HOOK_SECONDS = 3;
export const total = (cuts: { from: number; to: number }[]) => cuts.reduce((t, c) => t + c.to - c.from, 0);

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const HEAVY = '"Inter Tight", system-ui, sans-serif';
const FONT = '"Zen Maru Gothic", system-ui, sans-serif';
function wrap(g: Ctx, text: string, width: number) {
  const out: string[] = [];
  for (const line of text.split("\n")) {
    let cur = "";
    for (const w of line.split(/\s+/)) { const next = cur ? `${cur} ${w}` : w; if (g.measureText(next).width > width && cur) { out.push(cur); cur = w; } else cur = next; }
    out.push(cur);
  }
  return out;
}
/** Wrapped lines at the biggest size that fits: never wider than `width`, never more than `rows` lines. */
function fit(g: Ctx, text: string, weight: number, size: number, width: number, rows: number) {
  for (let s = size; ; s *= 0.92) {
    g.font = `${weight} ${Math.round(s)}px ${FONT}`;
    const lines = wrap(g, text, width);
    if ((lines.length <= rows && lines.every((l) => g.measureText(l).width <= width)) || s < size * 0.35) {
      // Even out the lines, so no word is left on its own.
      let best = lines;
      if (lines.length > 1) for (let w = width * 0.95; w > width * 0.4; w -= width * 0.05) { const tight = wrap(g, text, w); if (tight.length > lines.length || tight.some((l) => g.measureText(l).width > w)) break; best = tight; }
      return { lines: best, size: Math.round(s) };
    }
  }
}
function outlined(g: Ctx, t: string, x: number, y: number, size: number, fill: string, weight = 0.18) {
  g.lineJoin = "round"; g.lineWidth = size * weight; g.strokeStyle = "rgba(0,0,0,.92)"; g.strokeText(t, x, y); g.fillStyle = fill; g.fillText(t, x, y);
}
function plate(g: Ctx, lines: string[], x: number, y: number, size: number, fill: string, ink: string) {
  const lh = size * 1.32;
  g.fillStyle = fill;
  for (const [i, t] of lines.entries()) { const w = g.measureText(t).width + size * 0.8; g.beginPath(); g.roundRect(x - w / 2, y + i * lh - lh / 2 - 1, w, lh + 2, size * 0.24); g.fill(); }
  g.fillStyle = ink; lines.forEach((t, i) => g.fillText(t, x, y + i * lh + size * 0.03));
}

function subtitle(g: Ctx, W: number, H: number, cue: Cue, t: number, look: Look) {
  const u = Math.min(W, H) / 1080, width = W * 0.86, base = (look.shape === "9:16" ? 68 : 54) * u * look.subSize, y = H * look.subY;
  g.textAlign = "center"; g.textBaseline = "middle";
  if (look.subs === "pop") {
    // Three words at a time, the one being said lit up. Word times are spread over the line by length.
    const words = cue.en.toUpperCase().split(/\s+/), all = words.reduce((n, w) => n + w.length + 2, 0), at = ((t - cue.start) / (cue.end - cue.start)) * all;
    let n = 0, k = words.findIndex((w) => (n += w.length + 2) > at); if (k < 0) k = words.length - 1;
    const first = Math.floor(k / 3) * 3, group = words.slice(first, first + 3), text = group.join(" ");
    let size = base * 1.35; g.font = `800 ${size}px ${HEAVY}`;
    const w = g.measureText(text).width; if (w > width) { size *= width / w; g.font = `800 ${size}px ${HEAVY}`; }
    g.textAlign = "left";
    let x = W / 2 - g.measureText(text).width / 2; const gap = g.measureText(" ").width;
    group.forEach((word, i) => { outlined(g, word, x, y, size, first + i === k ? "#c2f433" : "#fff", 0.24); x += g.measureText(word).width + gap; });
    return;
  }
  const { lines, size } = fit(g, cue.en, look.subs === "minimal" ? 500 : 700, look.subs === "minimal" ? base * 0.8 : base, look.subs === "box" ? width * 0.94 : width, 3);
  const lh = size * (look.subs === "box" ? 1.32 : 1.22), top = y - ((lines.length - 1) * lh) / 2;
  if (look.subs === "box") return plate(g, lines, W / 2, top, size, "rgba(9,10,12,.86)", "#fff");
  if (look.subs === "minimal") { g.shadowColor = "rgba(0,0,0,.95)"; g.shadowBlur = size * 0.3; g.fillStyle = "#fff"; for (let k = 0; k < 2; k++) lines.forEach((l, i) => g.fillText(l, W / 2, top + i * lh)); g.shadowBlur = 0; g.shadowColor = "transparent"; return; }
  lines.forEach((l, i) => outlined(g, l, W / 2, top + i * lh, size, "#fff"));
  if (cue.who) { const s = Math.round(size * 0.5); g.font = `700 ${s}px ${FONT}`; outlined(g, cue.who.toUpperCase(), W / 2, top - size * 0.95, s, "#c2f433", 0.24); }
}

let tiny: HTMLCanvasElement | null = null;
/** One frame: the picture framed for the shape, the line being spoken, the hook, and a small Yumori mark. `t` is the time in the episode, `at` in the clip. */
export function draw(g: Ctx, W: number, H: number, img: CanvasImageSource, w: number, h: number, cut: Frame, look: Look, cue: Cue | undefined, t: number, at: number) {
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = "high";
  if (w && h && cut.whole) {
    // The whole picture over a soft copy of itself (a tiny copy stretched up works as a blur everywhere).
    tiny ??= Object.assign(document.createElement("canvas"), { width: 36, height: 36 });
    const s = Math.min(w, h), b = tiny.getContext("2d")!;
    b.drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 36, 36);
    const k0 = Math.max(W, H); g.drawImage(tiny, (W - k0) / 2, (H - k0) / 2, k0, k0);
    g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(0, 0, W, H);
    const k = Math.min(W / w, H / h); g.drawImage(img, (W - w * k) / 2, (H - h * k) / 2, w * k, h * k);
  } else if (w && h) {
    const k = Math.max(W / w, H / h) * cut.zoom, dw = w * k, dh = h * k;
    g.drawImage(img, (W - dw) * cut.x, (H - dh) * cut.y, dw, dh);
  }
  if (cue && look.subs !== "off") subtitle(g, W, H, cue, t, look);
  const u = Math.min(W, H) / 1080;
  if (look.hook.trim() && (look.hookAll || at < HOOK_SECONDS)) {
    g.textAlign = "center"; g.textBaseline = "middle";
    const { lines, size } = fit(g, look.hook.trim(), 700, (look.shape === "9:16" ? 64 : 54) * u, W * 0.8, 4), y = H * (look.shape === "9:16" ? 0.15 : 0.14);
    if (look.hookStyle === "box") plate(g, lines, W / 2, y, size, "#fff", "#090a0c");
    else lines.forEach((l, i) => outlined(g, l, W / 2, y + i * size * 1.2, size, "#fff"));
  }
  g.font = `700 ${Math.round(26 * u)}px ${FONT}`; g.textAlign = "right"; g.textBaseline = "alphabetic";
  g.shadowColor = "rgba(0,0,0,.8)"; g.shadowBlur = 8 * u; g.fillStyle = "rgba(255,255,255,.82)";
  g.fillText("夢森 yumori.studio", W - 28 * u, 48 * u); g.shadowBlur = 0; g.shadowColor = "transparent";
}
/** The sheet of small frames made for each episode: 6 across, 5 down, spread evenly over its length. */
export const SHEET = { across: 6, down: 5, n: 30, w: 256, h: 144 };
export const sheetFrame = (t: number, length: number) => { const i = Math.max(0, Math.min(SHEET.n - 1, Math.floor((t / (length || 1)) * SHEET.n))); return [(i % SHEET.across) * SHEET.w, Math.floor(i / SHEET.across) * SHEET.h] as const; };
export const cueAt = (s: Source | undefined, t: number) => s?.cues?.find((c) => t >= c.start && t < c.end);

/** The canvas falls back to a system font until these are in. */
export const loadFonts = () => Promise.all(['500 40px "Zen Maru Gothic"', '700 40px "Zen Maru Gothic"', '800 40px "Inter Tight"'].map((f) => document.fonts?.load(f))).catch(() => {});

export class CantExport extends Error {}

/** Join the cuts into one MP4 (H.264 and AAC, what X takes). Made in the browser, so nothing is uploaded. */
export async function exportClip(cuts: Cut[], look: Look, onProgress: (p: number) => void, stopped: () => boolean): Promise<Blob> {
  const mb = await import("mediabunny");
  const [W, H] = SIZES[look.shape], FPS = 30, length = total(cuts);
  // Firefox and Linux browsers have no AAC encoder of their own, so one is loaded for them.
  const aac = () => mb.canEncodeAudio("aac", { numberOfChannels: 2, sampleRate: 48000, bitrate: 160e3 });
  if (!(await aac())) (await import("@mediabunny/aac-encoder")).registerAacEncoder();
  if (!(await mb.canEncodeVideo("avc", { width: W, height: H, bitrate: 8e6 })) || !(await aac())) throw new CantExport("This browser can't make MP4 files. Open this page in Chrome, Edge or Safari on a computer.");
  await loadFonts();
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
  const g = canvas.getContext("2d", { alpha: false })!;
  const target = new mb.BufferTarget(), out = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: "in-memory" }), target });
  const video = new mb.CanvasSource(canvas, { codec: "avc", bitrate: 8e6 }), audio = new mb.AudioBufferSource({ codec: "aac", bitrate: 160e3 });
  out.addVideoTrack(video, { frameRate: FPS }); out.addAudioTrack(audio);
  await out.start();
  const mix = new OfflineAudioContext(2, Math.ceil(length * 48000), 48000);
  let base = 0;
  try {
    for (const cut of cuts) {
      const input = new mb.Input({ source: new mb.UrlSource(new URL(cut.source.video, location.href).href), formats: mb.ALL_FORMATS });
      const vt = await input.getPrimaryVideoTrack(), at = await input.getPrimaryAudioTrack();
      if (!vt || !(await vt.canDecode())) throw new CantExport("This browser can't read that episode. Try Chrome or Safari.");
      if (at) for await (const { buffer, timestamp } of new mb.AudioBufferSink(at).buffers(cut.from, cut.to)) {
        const skip = Math.max(0, cut.from - timestamp), len = Math.min(buffer.duration - skip, cut.to - Math.max(cut.from, timestamp));
        if (len <= 0) continue;
        const n = mix.createBufferSource(); n.buffer = buffer; n.connect(mix.destination);
        n.start(base + Math.max(0, timestamp - cut.from), skip, len);
      }
      const sink = new mb.CanvasSink(vt, { poolSize: 2 }), first = Math.ceil(base * FPS - 1e-6), last = Math.ceil((base + cut.to - cut.from) * FPS - 1e-6);
      const times = Array.from({ length: last - first }, (_, i) => cut.from + (first + i) / FPS - base);
      let i = first, n = 0;
      for await (const f of sink.canvasesAtTimestamps(times)) {
        if (stopped()) throw new CantExport("Stopped.");
        const t = times[n++];
        if (f) draw(g, W, H, f.canvas, f.canvas.width, f.canvas.height, cut, look, cueAt(cut.source, t), t, i / FPS);
        await video.add(i / FPS, 1 / FPS); i++;
        if (i % 10 === 0) onProgress(Math.min(0.97, i / FPS / length));
      }
      base += cut.to - cut.from;
      input.dispose();
    }
    await audio.add(await mix.startRendering());
    await out.finalize();
  } catch (e) { await out.cancel().catch(() => {}); throw e; }
  onProgress(1);
  return new Blob([target.buffer!], { type: "video/mp4" });
}
