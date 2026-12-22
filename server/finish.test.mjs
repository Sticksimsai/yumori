import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { cardFor, createFinisher, HOLD_MS, onAir, placeLines, subsAss, wantsFinish } from "./finish.mjs";
import { createMedia } from "./media.mjs";

const quiet = { log() {}, error() {} };
const grand = (o = {}) => ({ id: "aaaaaaaa-1", charId: "kurayami", at: new Date().toISOString(), beat: "showdown", grand: true, ep: 72, versus: "Vael Hoarwick", feat: ["tetsu"], title: { jp: "最後の鐘", en: "The Last Toll" }, video: "https://cdn.example/raw.mp4", shots: 9, lines: [{ jp: "俺がいる。", en: "I'm here.", shot: 5, speaker: "tetsu" }], ...o });

test("lines land on the voices heard, in order, and a stray grunt is ignored", () => {
  const lines = [{ jp: "また来たか、小僧。", en: "Back again, boy?", shot: 1 }, { jp: "力じゃない……制御だ。", en: "Not power... control.", shot: 5 }, { jp: "なぜ……止めを刺さない。", en: "Why... won't you finish me?", shot: 8 }, { jp: "強さは、壊すことじゃない。", en: "Strength isn't about destroying.", shot: 8 }];
  const voices = [[2.9, 4.8], [12.6, 13.9], [22.5, 23.3], [24.7, 25.4], [35.6, 37.1], [37.6, 38.3], [38.7, 39.7]];
  const q = placeLines(lines, voices, 45, 9);
  assert.deepEqual(q.map((x) => Math.round(x.start)), [3, 22, 36, 38]);
  for (let i = 1; i < q.length; i++) assert.ok(q[i - 1].end <= q[i].start);
});

test("with no voice found the lines fall back to their shots", () => {
  const q = placeLines([{ jp: "行くぞ。", en: "Let's go.", shot: 2 }, { jp: "ああ。", en: "Yeah.", shot: 4 }], [], 40, 4);
  assert.deepEqual(q.map((x) => Math.floor(x.start)), [10, 30]);
});

test("subtitles cannot smuggle styling codes in", () => {
  assert.ok(!subsAss([{ start: 0, end: 1, who: "A", en: "{\\p1}hi\\N" }]).includes("\\p1"));
});

test("the title card names the season, both sides and the coin", () => {
  assert.deepEqual(cardFor(grand(), (id) => id[0].toUpperCase() + id.slice(1), () => "KURA"), { kicker: "Season 9 · Grand showdown", title: { jp: "最後の鐘", en: "The Last Toll" }, versus: "Kurayami & Tetsu vs Vael Hoarwick", ticker: "KURA" });
});

test("a new showdown waits for its cut, then airs finished; ordinary posts are left alone", async () => {
  const store = { posts: [], save: async () => {} };
  const f = createFinisher({ store, ffmpeg: "x", env: {}, log: quiet, nameOf: (x) => x, tickerOf: () => "KURA", media: { put: async (n) => `https://api/media/${n}` }, work: async (s) => { assert.equal(s.small, false); await writeFile(s.out, "v"); return { seconds: 52.6, card: 4, lines: 1, heard: 1, cues: [{}] }; } });
  const [p, other] = f.mark([grand(), { id: "b", video: "https://x/y.mp4", beat: "quiet", at: "" }]);
  store.posts.push(p, other);
  assert.equal(onAir(p), false);
  assert.equal(onAir(p, Date.now() + HOLD_MS + 5000), true);
  assert.equal(other.finish, undefined);
  await f.tick();
  assert.equal(onAir(p), true);
  assert.equal(p.video, "https://api/media/aaaaaaaa-1.mp4");
  assert.deepEqual([p.length, p.subs, p.intro, p.finish.raw], ["0:53", "en", 4, "https://cdn.example/raw.mp4"]);
  assert.equal(await f.tick(), null);
});

test("a failing edit retries small, then lets the raw video air", async () => {
  const store = { posts: [grand()], save: async () => {} }, small = [];
  const f = createFinisher({ store, ffmpeg: "x", env: {}, log: quiet, nameOf: (x) => x, media: {}, work: async (s) => { small.push(s.small); throw new Error("no"); } });
  f.backfill();
  assert.equal(store.posts[0].finish.state, "redo");
  assert.equal(onAir(store.posts[0]), true);
  for (let i = 0; i < 4; i++) { store.posts[0].finish.next = 0; await f.tick(); }
  assert.deepEqual(small, [false, true, true]);
  assert.equal(store.posts[0].finish.state, "failed");
  assert.equal(store.posts[0].video, "https://cdn.example/raw.mp4");
});

test("episodes edited by hand are not touched", () => assert.equal(wantsFinish({ beat: "episode", video: "/episodes/x.mp4" }), false));

test("media survives a wiped disk and serves ranges", async () => {
  const rows = new Map();
  const query = async (q, a = []) => {
    if (q.startsWith("INSERT")) rows.set(`${a[0]}#${a[1]}`, Buffer.from(a[2]));
    if (q.startsWith("DELETE")) for (const k of [...rows.keys()]) if (k.startsWith(`${a[0]}#`)) rows.delete(k);
    if (q.startsWith("SELECT bytes")) return { rows: rows.has(`${a[0]}#${a[1]}`) ? [{ bytes: rows.get(`${a[0]}#${a[1]}`) }] : [] };
    if (q.startsWith("SELECT DISTINCT")) return { rows: [...new Set([...rows.keys()].map((k) => k.split("#")[0]))].map((name) => ({ name })) };
    return { rows: [] };
  };
  const pool = { query, connect: async () => ({ query, release() {} }) };
  const a = await mkdtemp(join(tmpdir(), "m-")), b = await mkdtemp(join(tmpdir(), "m-"));
  const body = Buffer.alloc(2_500_000, 7); body[2_100_000] = 9;
  await writeFile(join(a, "src"), body);
  const url = await (await createMedia({ env: {}, pool, origin: "https://api", dir: a })).put("x.mp4", join(a, "src"));
  assert.match(url, /^https:\/\/api\/media\/x\.mp4\?v=/);
  const fresh = await createMedia({ env: {}, pool, dir: b });
  const srv = createServer(async (q, r) => { if (!(await fresh.serve(q.url.slice(1), q, r))) { r.writeHead(404); r.end(); } }).listen(0);
  const at = `http://127.0.0.1:${srv.address().port}`;
  const part = await fetch(`${at}/x.mp4`, { headers: { range: "bytes=2100000-2100001" } });
  assert.equal(part.status, 206);
  assert.equal(part.headers.get("content-range"), "bytes 2100000-2100001/2500000");
  assert.deepEqual([...new Uint8Array(await part.arrayBuffer())], [9, 7]);
  assert.ok(Buffer.from(await (await fetch(`${at}/x.mp4`)).arrayBuffer()).equals(body));
  assert.equal((await fetch(`${at}/..%2fsecret.mp4`)).status, 404);
  assert.equal(await fresh.prune(new Set()), 1);
  assert.equal((await fetch(`${at}/x.mp4`)).status, 404);
  srv.close();
  await Promise.all([a, b].map((d) => rm(d, { recursive: true, force: true })));
});
