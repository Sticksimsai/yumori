// Cuts a clip out of Yumori episodes in the browser: nothing is uploaded. Every frame goes through the same draw()
// for the preview and the finished file, so what you see is what you get.
import type { Source } from "./clips";

export type Shape = "9:16" | "1:1" | "16:9";
export type Cut = { key: string; source: Source; from: number; to: number; x: number; zoom: number; whole: boolean };
export type Look = { shape: Shape; caption: string; size: number };
export const SIZES: Record<Shape, [number, number]> = { "9:16": [1080, 1920], "1:1": [1080, 1080], "16:9": [1920, 1080] };
export const total = (cuts: Cut[]) => cuts.reduce((t, c) => t + c.to - c.from, 0);

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
function wrap(g: Ctx, text: string, width: number) {
  const out: string[] = [];
  for (const line of text.split("\n")) {
    let cur = "";
    for (const w of line.split(/\s+/)) { const next = cur ? `${cur} ${w}` : w; if (g.measureText(next).width > width && cur) { out.push(cur); cur = w; } else cur = next; }
    out.push(cur);
  }
  return out.slice(0, 4);
}
let tiny: HTMLCanvasElement | null = null;
/** One frame: the picture cropped to the shape, the clipper's caption, and a small Yumori mark. */
export function draw(g: Ctx, W: number, H: number, img: CanvasImageSource, w: number, h: number, cut: { x: number; zoom: number; whole: boolean }, look: Look) {
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  if (w && h && cut.whole) {
    // The whole picture, subtitles included, over a soft copy of itself (a tiny copy stretched up works as a blur everywhere).
    tiny ??= Object.assign(document.createElement("canvas"), { width: 36, height: 36 });
    const s = Math.min(w, h), t = tiny.getContext("2d")!;
    t.drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 36, 36);
    const k0 = Math.max(W, H); g.imageSmoothingQuality = "high"; g.drawImage(tiny, (W - k0) / 2, (H - k0) / 2, k0, k0);
    g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(0, 0, W, H);
    const k = Math.min(W / w, H / h); g.drawImage(img, (W - w * k) / 2, (H - h * k) / 2, w * k, h * k);
  } else if (w && h) {
    const k = Math.max(W / w, H / h) * cut.zoom, dw = w * k, dh = h * k;
    g.drawImage(img, (W - dw) * cut.x, (H - dh) / 2, dw, dh);
  }
  const u = Math.min(W, H) / 1080;
  if (look.caption.trim()) {
    const size = Math.round(look.size * u);
    g.font = `800 ${size}px "Zen Maru Gothic", system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    const lines = wrap(g, look.caption.trim(), W * 0.86), top = H * (look.shape === "9:16" ? 0.17 : 0.13);
    lines.forEach((t, i) => { const y = top + i * size * 1.2; g.lineWidth = size * 0.2; g.strokeStyle = "rgba(0,0,0,.92)"; g.strokeText(t, W / 2, y); g.fillStyle = "#fff"; g.fillText(t, W / 2, y); });
  }
  g.font = `700 ${Math.round(26 * u)}px "Zen Maru Gothic", system-ui, sans-serif`; g.textAlign = "right"; g.textBaseline = "alphabetic";
  g.shadowColor = "rgba(0,0,0,.8)"; g.shadowBlur = 8 * u; g.fillStyle = "rgba(255,255,255,.82)";
  g.fillText("夢森 yumori.studio", W - 28 * u, 48 * u); g.shadowBlur = 0; g.shadowColor = "transparent";
}

export class CantExport extends Error {}

/** Join the cuts into one MP4 (H.264 and AAC, what X takes). Made in the browser, so nothing is uploaded. */
export async function exportClip(cuts: Cut[], look: Look, onProgress: (p: number) => void, stopped: () => boolean): Promise<Blob> {
  const mb = await import("mediabunny");
  const [W, H] = SIZES[look.shape], FPS = 30, length = total(cuts);
  // Firefox and Linux browsers have no AAC encoder of their own, so one is loaded for them.
  const aac = () => mb.canEncodeAudio("aac", { numberOfChannels: 2, sampleRate: 48000, bitrate: 160e3 });
  if (!(await aac())) (await import("@mediabunny/aac-encoder")).registerAacEncoder();
  if (!(await mb.canEncodeVideo("avc", { width: W, height: H, bitrate: 8e6 })) || !(await aac())) throw new CantExport("This browser can't make MP4 files. Open this page in Chrome, Edge or Safari on a computer.");
  await document.fonts?.load('800 40px "Zen Maru Gothic"').catch(() => {});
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
      let i = first;
      for await (const f of sink.canvasesAtTimestamps(times)) {
        if (stopped()) throw new CantExport("Stopped.");
        if (f) draw(g, W, H, f.canvas, f.canvas.width, f.canvas.height, cut, look);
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
