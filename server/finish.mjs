// Finishes a showdown or long episode the way a studio would before it airs: the Yume logo, a title card
// and burned-in English subtitles. Subtitles sit on the voices actually heard: a small speech detector
// (Silero VAD, MIT) finds when someone speaks, and the script's lines are laid onto those moments in order.
//
// Built for a 512 MB host that is also serving the site: listening runs in a child process that exits before
// the encode starts, and ffmpeg works on one thread with short buffers. createFinisher() is the queue: one video at a time, restart-safe, never spends credits.
import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath, pathToFileURL } from "node:url";

const ASSETS = fileURLToPath(new URL("./assets/", import.meta.url));
const MAX_TRIES = 3;
/** A new showdown waits this long for its finished cut; after that it airs as it is and is swapped when ready. */
export const HOLD_MS = 45 * 60_000;

const run = (cmd, args, { raw = false } = {}) => new Promise((resolve, reject) => {
  const p = spawn(cmd, args, { stdio: ["ignore", raw ? "pipe" : "ignore", "pipe"] });
  const out = [];
  let err = "";
  p.stdout?.on("data", (d) => out.push(d));
  p.stderr.on("data", (d) => { err = (err + d).slice(-4000); });
  p.on("error", reject);
  p.on("close", (code, sig) => (code === 0 ? resolve({ out: raw ? Buffer.concat(out) : null, err }) : reject(Object.assign(new Error(`${cmd.split("/").pop()} ${sig ?? code}: ${err.slice(-300)}`), { stderr: err }))));
});

// ── When people speak ──────────────────────────────────────────────────────

/** [start, end] seconds of each stretch of speech in a 16 kHz mono track. */
export async function speech(samples, threshold = 0.4) {
  const ort = await import("onnxruntime-web");
  ort.env.wasm.numThreads = 1;
  ort.env.logLevel = "error";
  const session = await ort.InferenceSession.create(await readFile(join(ASSETS, "silero_vad.onnx")), { executionProviders: ["wasm"] });
  const N = 512, C = 64, frames = Math.floor(samples.length / N);
  let h = new ort.Tensor("float32", new Float32Array(128), [1, 1, 128]);
  let c = new ort.Tensor("float32", new Float32Array(128), [1, 1, 128]);
  const probs = [];
  const STEP = 256;
  for (let i = 0; i < frames; i += STEP) {
    const n = Math.min(STEP, frames - i), input = new Float32Array(n * (N + C));
    for (let k = 0; k < n; k++) {
      const at = (i + k) * N;
      if (at >= C) input.set(samples.subarray(at - C, at), k * (N + C));
      input.set(samples.subarray(at, at + N), k * (N + C) + C);
    }
    const r = await session.run({ input: new ort.Tensor("float32", input, [n, N + C]), h, c });
    probs.push(...r.speech_probs.data);
    h = r.hn; c = r.cn;
  }
  const step = N / 16_000, out = [];
  let start = -1, quiet = 0;
  for (let i = 0; i <= probs.length; i++) {
    const p = i < probs.length ? probs[i] : 0;
    if (start < 0) { if (p >= threshold) { start = i; quiet = 0; } continue; }
    if (p >= threshold - 0.15 && i < probs.length) { quiet = 0; continue; }
    quiet++;
    if (quiet * step >= 0.28 || i === probs.length) {
      const end = i - quiet + 1;
      if ((end - start) * step >= 0.22) out.push([Math.max(0, start * step - 0.05), end * step + 0.05]);
      start = -1;
    }
  }
  return out;
}

/** Roughly how long a Japanese line takes to say. */
const sayTime = (jp = "") => {
  const kanji = (jp.match(/\p{Script=Han}/gu) ?? []).length;
  const kana = (jp.match(/[\p{Script=Hiragana}\p{Script=Katakana}ー]/gu) ?? []).length;
  return 0.35 + (kana + kanji * 1.8) / 7.5;
};

/**
 * Lay the script's lines on the heard voices, in order: every line takes a run of neighbouring stretches.
 * Best fit by length, by closeness to the shot the line was written for, and by not bridging long gaps.
 * A line nobody seems to say keeps its shot's place if that is free, otherwise it is left out.
 */
export function placeLines(lines, voices, seconds, shots) {
  const n = lines.length, m = voices.length;
  if (!n) return [];
  const count = shots || Math.max(...lines.map((l) => l.shot || 0), n);
  const slot = (l, i) => { const s = l.shot || Math.round(((i + 0.5) / n) * count + 0.5); return [((s - 1) / count) * seconds, (s / count) * seconds]; };
  const cost = (i, a, b) => { // line i on voices a..b-1
    const spoken = voices.slice(a, b).reduce((t, v) => t + v[1] - v[0], 0), want = sayTime(lines[i].jp);
    const [s0, s1] = slot(lines[i], i), at = voices[a][0];
    const off = at < s0 ? s0 - at : at > s1 ? at - s1 : 0;
    let gaps = 0;
    for (let k = a + 1; k < b; k++) gaps += Math.max(0, voices[k][0] - voices[k - 1][1] - 0.4);
    return Math.abs(Math.log((spoken + 0.3) / (want + 0.3))) * 2 + off * 0.16 + gaps * 1.6;
  };
  const SKIP_LINE = 4, skipVoice = (k) => 0.35 + (voices[k][1] - voices[k][0]) * 0.9;
  const best = Array.from({ length: n + 1 }, () => Array(m + 1).fill(Infinity)), from = Array.from({ length: n + 1 }, () => Array(m + 1).fill(null));
  best[0][0] = 0;
  const relax = (i, k, v, f) => { if (v < best[i][k]) { best[i][k] = v; from[i][k] = f; } };
  for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) {
    const v = best[i][k];
    if (v === Infinity) continue;
    if (k < m) relax(i, k + 1, v + skipVoice(k), [i, k]);
    if (i < n) {
      relax(i + 1, k, v + SKIP_LINE, [i, k]);
      for (let e = k + 1; e <= Math.min(m, k + 5); e++) relax(i + 1, e, v + cost(i, k, e), [i, k, true]);
    }
  }
  const at = Array(n).fill(null);
  for (let i = n, k = m; i || k;) { const f = from[i][k]; if (f[2]) at[f[0]] = [voices[f[1]][0], voices[k - 1][1]]; [i, k] = f; }
  const cues = lines.map((l, i) => {
    if (at[i]) return { ...l, heard: true, start: at[i][0], end: at[i][1] };
    const [a, b] = slot(l, i), start = a + 0.3, end = Math.min(b, start + Math.max(1.6, sayTime(l.jp) + 0.6));
    const prev = at.slice(0, i).findLast(Boolean)?.[1] ?? 0, next = at.slice(i + 1).find(Boolean)?.[0] ?? seconds;
    return start > prev + 0.2 && end < next - 0.1 ? { ...l, start, end } : null;
  }).filter(Boolean).sort((a, b) => a.start - b.start);
  // Long enough to read, never over the next line.
  return cues.map((q, i) => {
    const read = Math.max(1.3, String(q.en).length / 16);
    const limit = Math.min(seconds - 0.1, (cues[i + 1]?.start ?? seconds) - 0.06);
    return { ...q, start: Math.max(0, q.start - 0.05), end: Math.min(limit, Math.max(q.end + 0.35, q.start + read)) };
  });
}

// ── Cards and subtitles ────────────────────────────────────────────────────

const stamp = (s) => { const cs = Math.max(0, Math.round(s * 100)); return `${Math.floor(cs / 360000)}:${String(Math.floor(cs / 6000) % 60).padStart(2, "0")}:${String(Math.floor(cs / 100) % 60).padStart(2, "0")}.${String(cs % 100).padStart(2, "0")}`; };
const safe = (s) => String(s ?? "").replace(/[{}\\]/g, "").replace(/\s+/g, " ").trim();
const HEAD = `[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Inter Display,56,&H00EEECEC,&H000000FF,&H00000000,&H64000000,-1,0,0,0,100,100,0.5,0,1,3.2,1.5,2,160,160,70,1
Style: Jp,Noto Sans CJK JP Black,112,&H00EEECEC,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,5,60,60,0,1
Style: En,Inter Display,54,&H00EEECEC,&H000000FF,&H00000000,&H00000000,-1,0,0,0,100,100,8,0,1,0,0,5,60,60,0,1
Style: Kick,Inter Display,34,&H00C8C8C8,&H000000FF,&H00000000,&H00000000,-1,0,0,0,100,100,10,0,1,0,0,5,60,60,0,1
Style: Vs,Inter Display Medium,30,&H009E9696,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,6,0,1,0,0,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

/** Who is speaking (lime) over the line, stacked so a two-line subtitle pushes the name up. */
export const subsAss = (cues) => HEAD + cues.map((q) => `Dialogue: 0,${stamp(q.start)},${stamp(q.end)},Sub,,0,0,0,,${q.who ? `{\\fs30\\fsp3\\c&HC8C8C8&}${safe(q.who).toUpperCase()}\\N{\\r}` : ""}${safe(q.en)}`).join("\n") + "\n";

export function cardAss({ kicker, title = {}, versus, ticker }, len) {
  const end = stamp(len), jp = safe(title.jp), en = safe(title.en).toUpperCase();
  const wide = [...jp].reduce((w, ch) => w + (ch.charCodeAt(0) > 0x2e80 ? 1 : 0.6), 0);
  const jpSize = Math.min(112, Math.floor(1680 / Math.max(1, wide)));
  const enSize = Math.min(54, Math.floor(1700 / Math.max(1, en.length * 0.78)));
  const at = (style, y, text, tag = "") => text ? `Dialogue: 0,0:00:00.00,${end},${style},,0,0,0,,{\\pos(960,${y})${tag}}${text}` : null;
  return HEAD + [
    at("Kick", 320, safe(kicker).toUpperCase().replace(/ · /g, "  ·  ")),
    `Dialogue: 0,0:00:00.00,${end},Kick,,0,0,0,,{\\an7\\pos(900,366)\\p1}m 0 0 l 120 0 120 4 0 4{\\p0}`,
    at("Jp", 484, jp, `\\fs${jpSize}`),
    at("En", 616, en, `\\fs${enSize}`),
    at("Vs", 738, safe(versus).toUpperCase().replace(/ VS /g, "   vs   ")),
    at("Vs", 794, `{\\fnNoto Sans CJK JP Black\\fs26\\c&H766E6E&\\fsp0}${ticker ? `$${safe(ticker)}  ·  ` : ""}YUME`),
  ].filter(Boolean).join("\n") + "\n";
}

// ── The edit ───────────────────────────────────────────────────────────────

const secondsOf = (info) => { const d = info.match(/Duration: (\d+):(\d+):([\d.]+)/); return d ? Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3]) : 0; };
async function grab(source, to) {
  if (!/^https:\/\//.test(source)) return writeFile(to, await readFile(source));
  const res = await fetch(source, { signal: AbortSignal.timeout(180_000) });
  if (!res.ok) throw new Error(`source HTTP ${res.status}`);
  await pipeline(Readable.fromWeb(res.body), createWriteStream(to));
}
async function listen(ffmpeg, src, work) {
  const pcm = join(work, "voice.f32");
  await run(ffmpeg, ["-v", "error", "-y", "-threads", "1", "-i", src, "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", pcm]);
  const { out } = await run(process.execPath, ["--max-old-space-size=128", fileURLToPath(import.meta.url), pcm], { raw: true });
  return JSON.parse(out.toString().trim().split("\n").at(-1));
}
/** Only the subtitle times, for clips that were finished before the times were kept. */
export async function timeVideo({ ffmpeg, source, work, lines = [], shots }) {
  const src = join(work, "src.mp4");
  await grab(source, src);
  const info = (await run(ffmpeg, ["-hide_banner", "-i", src]).catch((e) => ({ err: e.stderr ?? "" }))).err;
  return tidy(placeLines(lines, /Audio:/.test(info) ? await listen(ffmpeg, src, work) : [], secondsOf(info), shots));
}
const tidy = (cues) => cues.map(({ start, end, en, who }) => ({ start: Math.round(start * 100) / 100, end: Math.round(end * 100) / 100, en, who }));

/** One frame from just past the middle of a video, clear of any logo or title at the start. */
export async function stillFrame(ffmpeg, src, out) {
  const seconds = secondsOf((await run(ffmpeg, ["-hide_banner", "-i", src]).catch((e) => ({ err: e.stderr ?? "" }))).err) || 2;
  await run(ffmpeg, ["-v", "error", "-y", "-threads", "1", "-ss", (seconds * 0.55).toFixed(2), "-i", src, "-an", "-frames:v", "1", "-vf", "scale=1280:-2", "-q:v", "3", out]);
}

/**
 * What the clip editor works with. First "edit": a sheet of 30 small frames for the timeline and a light 540p copy to
 * scrub through. Then "clean": a full-size copy at a sensible bitrate for the finished clip. The originals run past 100 MB.
 */
export async function kitVideo({ ffmpeg, source, work, step }) {
  const src = join(work, "src.mp4");
  await grab(source, src);
  const seconds = secondsOf((await run(ffmpeg, ["-hide_banner", "-i", src]).catch((e) => ({ err: e.stderr ?? "" }))).err);
  if (!seconds) throw new Error("unreadable source");
  const enc = (crf, rate, gop) => ["-map", "0:a:0?", "-c:v", "libx264", "-preset", "veryfast", "-crf", crf, "-maxrate", `${rate}k`, "-bufsize", `${rate * 2}k`, "-g", gop, "-pix_fmt", "yuv420p", "-threads", "1", "-x264-params", "rc-lookahead=0:sync-lookahead=0:ref=1:bframes=0:mbtree=0", "-c:a", "aac", "-ac", "2", "-movflags", "+faststart"];
  const first = ["-v", "error", "-y", "-filter_threads", "1", "-filter_complex_threads", "1", "-threads", "1", "-i", src];
  if (step === "clean") {
    const clean = join(work, "clean.mp4");
    await run(ffmpeg, [...first, "-map", "0:v:0", "-vf", "scale=1920:1080,setsar=1", ...enc("20", 7000, "48"), "-b:a", "160k", clean]);
    return { clean };
  }
  const edit = join(work, "edit.mp4"), strip = join(work, "strip.jpg");
  await run(ffmpeg, [...first, "-filter_complex", "[0:v]scale=960:540,setsar=1[v]", "-map", "[v]", ...enc("26", 1100, "12"), "-b:a", "96k", edit]);
  await run(ffmpeg, ["-v", "error", "-y", "-threads", "1", "-i", edit, "-an", "-vf", `fps=30/${seconds.toFixed(3)},scale=256:144,tile=6x5`, "-frames:v", "1", "-q:v", "5", strip]);
  return { edit, strip };
}

/** Download → listen → logo, title, subtitled scene → one MP4. Returns { seconds, intro, cues }. */
export async function finishVideo({ ffmpeg, source, out, work, card, lines = [], shots, short = false, small = false }) {
  const src = join(work, "src.mp4");
  await grab(source, src);
  const info = await run(ffmpeg, ["-hide_banner", "-i", src]).catch((e) => ({ err: e.stderr ?? "" }));
  const seconds = secondsOf(info.err);
  if (!seconds) throw new Error("unreadable source");
  const sound = /Audio:/.test(info.err);
  const voices = sound && lines.length ? await listen(ffmpeg, src, work) : [];
  const cues = placeLines(lines, voices, seconds, shots);
  const size = small ? "1280:720" : "1920:1080";
  const logo = short ? 2.2 : 4, title = short ? 2.6 : 3.6;
  await writeFile(join(work, "subs.ass"), subsAss(cues));
  await writeFile(join(work, "card.ass"), cardAss(card, title));
  const esc = (p) => p.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
  const ass = (f) => `ass='${esc(join(work, f))}':fontsdir='${esc(join(ASSETS, "fonts"))}'`;
  // The same settings for every part, so they join without a second encode. One thread keeps memory low.
  const enc = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-maxrate", "4500k", "-bufsize", "9000k", "-pix_fmt", "yuv420p", "-r", "24", "-video_track_timescale", "12288", "-threads", "1", "-x264-params", "rc-lookahead=0:sync-lookahead=0:ref=1:bframes=0:mbtree=0", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2"];
  const hush = ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"];
  const lf = logo - 0.7, tf = title - 0.5;
  await run(ffmpeg, ["-v", "error", "-y", "-threads", "1", "-framerate", "24", "-i", join(ASSETS, "intro-logo.png"), ...hush, "-vf", `scale=${size},format=yuv420p,loop=-1:1,trim=duration=${logo},fade=in:st=${short ? 0.1 : 0.5}:d=${short ? 0.6 : 1},fade=out:st=${lf}:d=0.7`, "-t", String(logo), ...enc, join(work, "p1.mp4")]);
  await run(ffmpeg, ["-v", "error", "-y", "-filter_threads", "1", "-threads", "1", "-f", "lavfi", "-i", `color=black:s=${size.replace(":", "x")}:r=24:d=${title}`, ...hush, "-vf", `format=yuv420p,${ass("card.ass")},fade=in:st=0:d=0.45,fade=out:st=${tf}:d=0.5`, "-t", String(title), ...enc, join(work, "p2.mp4")]);
  await run(ffmpeg, ["-v", "error", "-y", "-filter_threads", "1", "-threads", "1", "-i", src, ...(sound ? [] : hush), "-map", "0:v:0", "-map", sound ? "0:a:0" : "1:a:0", "-vf", `fps=24,scale=${size},setsar=1,format=yuv420p,${ass("subs.ass")},fade=in:st=0:d=0.35,fade=out:st=${(seconds - 0.75).toFixed(2)}:d=0.7`, "-af", `afade=in:st=0:d=0.3,afade=out:st=${Math.max(0, seconds - 1.2).toFixed(2)}:d=1.1`, "-t", seconds.toFixed(2), ...enc, join(work, "p3.mp4")]);
  await writeFile(join(work, "list.txt"), "file p1.mp4\nfile p2.mp4\nfile p3.mp4\n");
  await run(ffmpeg, ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", join(work, "list.txt"), "-c", "copy", "-movflags", "+faststart", out]);
  return { seconds: logo + title + seconds, intro: logo + title, card: logo, heard: cues.filter((q) => q.heard).length, lines: lines.length, cues: tidy(cues) };
}

// ── The queue ──────────────────────────────────────────────────────────────

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;
/** Videos that deserve the full treatment: grand showdowns, season showdowns and the long weekly episodes. */
export const wantsFinish = (p) => Boolean(p?.video && /^https:\/\//.test(p.video) && (p.grand || p.beat === "showdown" || p.beat === "episode"));
/** A brand-new showdown stays backstage while its finished cut is made, but never for longer than HOLD_MS. */
export const onAir = (p, now = Date.now()) => p.finish?.state !== "pending" || now - Date.parse(p.at) > HOLD_MS;

/** The words on the title card. */
export function cardFor(post, nameOf = (id) => id, tickerOf = () => undefined) {
  const season = post.ep > 0 ? Math.floor((post.ep - 1) / 8) + 1 : null, name = nameOf(post.charId);
  const kind = post.grand ? "Grand showdown" : post.beat === "episode" ? `Episode ${post.episode ?? ""}`.trim() : "Season finale";
  const foe = post.versus ?? post.finish?.foe, side = post.feat?.length ? `${name} & ${nameOf(post.feat[0])}` : name;
  const title = post.title?.jp || post.title?.en ? post.title : post.finish?.title ?? { jp: "決戦", en: "Showdown" };
  return { kicker: [season && `Season ${season}`, kind].filter(Boolean).join(" · "), title, versus: foe ? `${side} vs ${foe}` : side, ticker: tickerOf(post.charId) };
}

export function createFinisher({ store, ffmpeg, env = process.env, nameOf, tickerOf, media, work = null, times = timeVideo, kits = kitVideo, log = console }) {
  const enabled = Boolean(ffmpeg && media) && env.FINISH_VIDEOS !== "0";
  let busy = false;
  /** Older showdowns that aired raw get their finished cut too; they stay visible meanwhile. */
  function backfill() {
    for (const p of store.posts) if (wantsFinish(p) && !p.finish) p.finish = { state: "redo", tries: 0 };
  }
  const edit = work ?? finishVideo;
  const spoken = (p) => (p.lines ?? []).map((l) => ({ ...l, who: nameOf(l.speaker) }));
  /** Finished before subtitle times were kept: work them out so clippers can restyle the subtitles. */
  async function catchUp() {
    const p = store.posts.find((x) => x.finish?.state === "done" && !x.finish.cues && (x.finish.cueTries ?? 0) < 3);
    if (!p) return makeKit();
    busy = true;
    p.finish.cueTries = (p.finish.cueTries ?? 0) + 1;
    const dir = await mkdtemp(join(tmpdir(), "yumori-cues-"));
    try { p.finish.cues = p.lines?.length ? await times({ ffmpeg, source: p.finish.raw, work: dir, lines: spoken(p), shots: p.shots }) : []; log.log(JSON.stringify({ event: "cues_timed", id: p.id, cues: p.finish.cues.length })); return p; }
    catch (e) { log.error("cues_failed", p.id, e instanceof Error ? e.message : e); return null; }
    finally { await rm(dir, { recursive: true, force: true }).catch(() => {}); await store.save(); busy = false; }
  }
  /** The clip editor's own light copies. Every showdown gets the quick ones first, then the full-size ones, newest first. */
  async function makeKit() {
    const done = store.posts.filter((x) => x.finish?.state === "done" && (x.finish.kitTries ?? 0) < 4).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    const p = done.find((x) => !x.finish.kit?.edit) ?? done.find((x) => !x.finish.kit?.clean);
    if (!p) return null;
    busy = true;
    const step = p.finish.kit?.edit ? "clean" : "edit", t0 = Date.now();
    p.finish.kitTries = (p.finish.kitTries ?? 0) + 1;
    await store.save();
    const dir = await mkdtemp(join(tmpdir(), "yumori-kit-"));
    try {
      const made = await kits({ ffmpeg, source: p.finish.raw, work: dir, step }), kit = { ...p.finish.kit };
      for (const [k, path] of Object.entries(made)) kit[k] = await media.put(`${p.id}-${k}.${k === "strip" ? "jpg" : "mp4"}`, path);
      p.finish.kit = kit; p.finish.kitTries = 0;
      log.log(JSON.stringify({ event: "clip_kit", id: p.id, step, took: Math.round((Date.now() - t0) / 1000) }));
      return p;
    } catch (e) { log.error("clip_kit_failed", p.id, step, e instanceof Error ? e.message : e); return null; }
    finally { await rm(dir, { recursive: true, force: true }).catch(() => {}); await store.save(); busy = false; }
  }
  async function tick() {
    if (!enabled || busy) return null;
    const p = store.posts.find((x) => x.finish?.state === "pending") ?? store.posts.find((x) => x.finish?.state === "redo");
    if (!p) return catchUp();
    if (Date.now() < (p.finish.next ?? 0)) return null;
    busy = true;
    // Counted before the work starts, so a crash cannot loop for ever.
    const f = p.finish;
    f.tries = (f.tries ?? 0) + 1;
    await store.save();
    const dir = await mkdtemp(join(tmpdir(), "yumori-finish-"));
    const t0 = Date.now();
    try {
      const out = join(dir, "final.mp4");
      const r = await edit({ ffmpeg, source: f.raw ?? p.video, out, work: dir, card: cardFor(p, nameOf, tickerOf), lines: spoken(p), shots: p.shots, short: !p.grand && p.beat !== "episode", small: f.tries > 1 }); // a retry works at 720p, in case the first ran out of memory
      const { size } = await stat(out);
      const url = await media.put(`${p.id}.mp4`, out);
      // The words on the card are kept, so the clip can be made again later with the same title.
      p.finish = { state: "done", ...(f.title ? { title: f.title } : {}), ...(f.foe ? { foe: f.foe } : {}), raw: f.raw ?? p.video, at: new Date().toISOString(), cues: r.cues };
      Object.assign(p, { video: url, length: clock(r.seconds), intro: r.card, subs: r.cues.length ? "en" : undefined });
      log.log(JSON.stringify({ event: "showdown_finished", id: p.id, char: p.charId, lines: r.lines, heard: r.heard, mb: Math.round(size / 1e5) / 10, took: Math.round((Date.now() - t0) / 1000) }));
      return p;
    } catch (e) {
      log.error("showdown_finish_failed", p.id, f.tries, e instanceof Error ? e.message : e);
      if (f.tries >= MAX_TRIES) f.state = "failed"; // airs as it is, with the site's own subtitle overlay
      else f.next = Date.now() + f.tries * 60_000;
      return null;
    } finally {
      await rm(dir, { recursive: true, force: true }).catch(() => {});
      await store.save();
      busy = false;
    }
  }
  function start() {
    if (!enabled) return;
    backfill();
    setInterval(() => tick().catch((e) => log.error("finisher", e)), 20_000).unref();
  }
  /** Called with fresh posts before they are published. */
  const mark = (posts) => { if (enabled) for (const p of posts) if (wantsFinish(p)) p.finish = { ...p.finish, state: "pending", tries: 0 }; return posts; };
  return { start, tick, mark, busy: () => busy, backfill, enabled, status: () => ({ on: enabled, waiting: store.posts.filter((p) => ["pending", "redo"].includes(p.finish?.state)).length, done: store.posts.filter((p) => p.finish?.state === "done").length, failed: store.posts.filter((p) => p.finish?.state === "failed").length }) };
}

// Child process: `node server/finish.mjs voice.f32` prints when people speak.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pcm = await readFile(process.argv[2]);
  console.log(JSON.stringify(await speech(new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length >> 2))));
  process.exit(0);
}
