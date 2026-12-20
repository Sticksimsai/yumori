#!/usr/bin/env node
// Post a weekly episode to the site: finish the video (Yumori logo intro, title card, burned-in English
// subtitles), make a web copy and a poster, and add it to server/episodes.json as the home-page highlight.
// Commit and merge the result to publish it. Needs ffmpeg with libass, and Python with Pillow for the cards.
//
//   node scripts/post-episode.mjs episode.json
//
// episode.json:
// {
//   "id": "baek-s4-finale",               // file name and post id
//   "source": "/path/to/clip.mp4",         // the Anime Studio render
//   "charId": "baekryu", "ticker": "BAEK",
//   "kicker": "Season 4 · Finale",
//   "title": { "jp": "力じゃない、制御だ", "en": "Control, Not Force" },
//   "versus": "Baek Ryu vs Gorhan the Rootcrowned",
//   "text": "The caption for the feed.",
//   "poster": 34.4,                        // second of the source to use as the poster
//   "subs": [ { "start": 1.2, "end": 4.2, "who": "GORHAN", "en": "Back again, boy?" } ]
// }
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, renameSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(new URL("..", import.meta.url).pathname);
const spec = JSON.parse(readFileSync(process.argv[2] ?? "", "utf8"));
for (const k of ["id", "source", "charId", "title", "text"]) if (!spec[k]) throw new Error(`episode.json needs ${k}`);
if (!/^[a-z0-9-]+$/.test(spec.id)) throw new Error("id: lower-case letters, digits and dashes only");

const work = mkdtempSync(join(tmpdir(), "episode-"));
const run = (cmd, args) => execFileSync(cmd, args, { stdio: ["ignore", "inherit", "inherit"] });
const ff = (args) => run("ffmpeg", ["-v", "error", "-y", ...args]);
const ENC = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p", "-r", "24", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2"];

// 1. The logo and title cards, drawn with Pillow.
run("python3", [join(root, "scripts/episode-cards.py"), work, JSON.stringify(spec), join(root, "public/brand/coin.png")]);

// 2. Subtitles as ASS, so they look the same everywhere the video goes (site, X, Telegram).
const t = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = (s % 60).toFixed(2).padStart(5, "0"); return `${h}:${String(m).padStart(2, "0")}:${x}`; };
const esc = (s) => s.replace(/[{}\\]/g, "").replace(/\n/g, "\\N");
writeFileSync(join(work, "subs.ass"), `[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Inter Display,54,&H00EEECEC,&H000000FF,&H00000000,&H64000000,-1,0,0,0,100,100,0.5,0,1,3.2,1.5,2,120,120,70,1
Style: Who,Inter Display,30,&H0033F2C4,&H000000FF,&H00000000,&H64000000,-1,0,0,0,100,100,3,0,1,2.4,1,2,120,120,138,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${(spec.subs ?? []).flatMap((s) => [
  s.who ? `Dialogue: 0,${t(s.start)},${t(s.end)},Who,,0,0,0,,${esc(s.who)}` : null,
  `Dialogue: 0,${t(s.start)},${t(s.end)},Sub,,0,0,0,,${esc(s.en)}`,
]).filter(Boolean).join("\n")}
`);

// 3. Each part as its own file with the same settings, then joined without re-encoding.
const dur = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", spec.source]).toString());
ff(["-framerate", "24", "-i", join(work, "logo.png"), "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-vf", "format=yuv420p,loop=-1:1,trim=duration=4,fade=in:st=0.6:d=1.0,fade=out:st=3.2:d=0.8", "-t", "4", ...ENC, "-shortest", join(work, "p1.mp4")]);
ff(["-framerate", "24", "-i", join(work, "title.png"), "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-vf", "format=yuv420p,loop=-1:1,trim=duration=3.6,fade=in:st=0:d=0.5,fade=out:st=3.1:d=0.5", "-t", "3.6", ...ENC, "-shortest", join(work, "p2.mp4")]);
ff(["-i", spec.source, "-vf", `scale=1920:1080,setsar=1,ass=${join(work, "subs.ass")},fade=in:st=0:d=0.4,fade=out:st=${(dur - 0.8).toFixed(2)}:d=0.75`, "-af", `afade=in:st=0:d=0.4,afade=out:st=${(dur - 1.5).toFixed(2)}:d=1.4`, ...ENC, join(work, "p3.mp4")]);
writeFileSync(join(work, "list.txt"), "file p1.mp4\nfile p2.mp4\nfile p3.mp4\n");
const master = join(work, `${spec.id}-master.mp4`);
ff(["-f", "concat", "-safe", "0", "-i", join(work, "list.txt"), "-c", "copy", "-movflags", "+faststart", master]);

// 4. A lighter copy for the site and a clean poster frame.
const out = join(root, "public/episodes");
mkdirSync(out, { recursive: true });
ff(["-i", master, "-c:v", "libx264", "-preset", "veryfast", "-crf", "25", "-maxrate", "4M", "-bufsize", "8M", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", join(work, "web.mp4")]);
renameSync(join(work, "web.mp4"), join(out, `${spec.id}.mp4`));
ff(["-ss", String(spec.poster ?? dur / 2), "-i", spec.source, "-frames:v", "1", "-vf", "scale=1280:720", "-q:v", "3", join(out, `${spec.id}.jpg`)]);

// 5. The entry. Replaces an earlier entry with the same id.
const total = Math.round(Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", master]).toString()));
const file = join(root, "server/episodes.json");
let list = [];
try { list = JSON.parse(readFileSync(file, "utf8")); } catch { /* first episode */ }
list = list.filter((e) => e.id !== `ep-${spec.id}`);
list.unshift({
  id: `ep-${spec.id}`, charId: spec.charId, at: spec.at ?? new Date().toISOString(),
  kicker: spec.kicker, title: spec.title, versus: spec.versus, text: spec.text,
  video: `/episodes/${spec.id}.mp4`, poster: `/episodes/${spec.id}.jpg`,
  length: `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`, subs: spec.subs?.length ? "en" : undefined,
});
writeFileSync(file, JSON.stringify(list, null, 2) + "\n");

console.log(`\nDone. Full-quality cut for X: ${master}\nSite copy: public/episodes/${spec.id}.mp4\nCommit public/episodes and server/episodes.json, then merge to publish.`);
