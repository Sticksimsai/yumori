import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createMedia } from "./media.mjs";

const MB = 1024 * 1024;
function fakePool() {
  const rows = new Map();
  const query = async (q, a = []) => {
    if (q.startsWith("INSERT")) rows.set(`${a[0]}/${a[1]}`, Buffer.from(a[2]));
    if (q.includes("octet_length")) { const m = [...rows].filter(([k]) => k.startsWith(`${a[0]}/`)).map(([k, v]) => ({ part: Number(k.split("/")[1]), len: v.length })).sort((x, y) => y.part - x.part); return { rows: m.slice(0, 1) }; }
    if (q.startsWith("SELECT bytes")) { const b = rows.get(`${a[0]}/${a[1]}`); return { rows: b ? [{ bytes: b }] : [] }; }
    return { rows: [] };
  };
  return { query, connect: async () => ({ query, release() {} }) };
}

test("right after a deploy, any stretch of a video comes straight from the database", async () => {
  const pool = fakePool(), a = await mkdtemp(join(tmpdir(), "m-")), b = await mkdtemp(join(tmpdir(), "m-")), file = join(a, "in");
  const bytes = Buffer.alloc(2.5 * MB); for (let i = 0; i < bytes.length; i++) bytes[i] = (i * 31 + (i >> 9)) & 255;
  await writeFile(file, bytes);
  await (await createMedia({ env: {}, pool, dir: a })).put("x.mp4", file);
  const fresh = await createMedia({ env: {}, pool, dir: b }); // an empty disk
  const srv = createServer(async (q, r) => { if (!(await fresh.serve(q.url.slice(1), q, r))) { r.writeHead(404); r.end(); } }).listen(0);
  const url = `http://localhost:${srv.address().port}`;
  try {
    const cut = async (range) => { const r = await fetch(`${url}/x.mp4`, { headers: { range } }); return [r.status, r.headers.get("content-range"), Buffer.from(await r.arrayBuffer())]; };
    const from = MB - 10, to = 2 * MB + 5, [code, said, got] = await cut(`bytes=${from}-${to}`);
    assert.equal(code, 206); assert.equal(said, `bytes ${from}-${to}/${bytes.length}`); assert.ok(got.equals(bytes.subarray(from, to + 1)));
    assert.ok((await cut("bytes=0-"))[2].equals(bytes));
    assert.ok((await cut("bytes=-7"))[2].equals(bytes.subarray(-7)));
    assert.equal((await fetch(`${url}/nope.mp4`)).status, 404);
  } finally { srv.close(); srv.closeAllConnections?.(); }
});

test("a posted video gets a thumbnail from itself, once, and again if the video is replaced", async () => {
  const { createMirror } = await import("./mirror.mjs");
  const put = [], posts = [{ id: "a", video: "https://api/media/abc.mp4?v=1", poster: "/cast/old.jpg" }, { id: "b", image: "https://api/media/x.jpg" }];
  const store = { characters: new Map(), launches: [], posts, scenes: new Map(), previews: new Map(), meta: {}, save: async () => {} };
  const media = { local: async (n) => ({ path: `/tmp/${n}` }), put: async (n) => { put.push(n); return `https://api/media/${n}?v=${put.length}`; } };
  const m = createMirror({ store, media, still: async () => {}, log: { log() {}, warn() {}, error() {} } });
  await m.tick(); await m.tick();
  assert.deepEqual(put, ["abc-t.jpg"]);
  assert.equal(posts[0].poster, "https://api/media/abc-t.jpg?v=1");
  assert.ok(m.inUse().has("abc-t.jpg"));
  posts[0].video = "https://api/media/def.mp4?v=2";
  await m.tick();
  assert.equal(posts[0].poster, "https://api/media/def-t.jpg?v=2");
});
