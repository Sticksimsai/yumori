// Our own copy of everything the art service draws. It deletes finished files after seven days, so every image
// and clip the site points at is copied into the media store and the link in our data is swapped for ours.
// One file at a time in the background; safe to stop and restart at any point; costs no credits.
import { createHash, randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

const MAX_BYTES = 200 * 1024 * 1024;
const HOSTED = /^https:\/\/[a-z0-9-]+\.cloudfront\.net\/[^\s"'<>]+\.(png|jpe?g|webp|mp4)(\?[^\s"'<>]*)?$/i;

/** Every string in the data, with a way to replace it. */
function* strings(node, seen = new Set()) {
  if (!node || typeof node !== "object" || seen.has(node)) return;
  seen.add(node);
  if (node instanceof Map) { for (const v of node.values()) yield* strings(v, seen); return; }
  for (const k of Object.keys(node)) {
    const v = node[k];
    if (typeof v === "string") yield [v, (x) => { node[k] = x; }];
    else yield* strings(v, seen);
  }
}

export function createMirror({ store, media, fetcher = fetch, env = process.env, busy = () => false, log = console, extra = null, still = null }) {
  const enabled = Boolean(media) && env.MIRROR_MEDIA !== "0";
  const roots = () => [store.characters, store.launches, store.posts, store.scenes, store.previews, store.meta?.archive?.characters ?? {}, ...(extra?.roots() ?? [])];
  const all = () => roots().flatMap((r) => [...strings(r)]);
  const tries = new Map();
  let working = false, copied = 0, lastError = null;
  const gone = () => (store.meta.mirrorGone ??= {});

  const pending = () => {
    const out = new Set();
    for (const [v] of all()) if (HOSTED.test(v) && !gone()[v] && (tries.get(v) ?? 0) < 5) out.add(v);
    return [...out];
  };

  async function copy(url) {
    const ext = url.match(HOSTED)[1].toLowerCase(), film = ext === "mp4";
    const tmp = join(tmpdir(), `yumori-mirror-${randomUUID()}`);
    try {
      const res = await fetcher(url, { signal: AbortSignal.timeout(180_000) });
      if (res.status === 403 || res.status === 404 || res.status === 410) { await res.body?.cancel(); return { gone: res.status }; }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      let size = 0;
      const cap = new Transform({ transform(b, _e, cb) { size += b.length; cb(size > MAX_BYTES ? new Error("too large") : null, b); } });
      await pipeline(Readable.fromWeb(res.body), cap, createWriteStream(tmp));
      const want = Number(res.headers.get("content-length"));
      if (!size || (want && !res.headers.get("content-encoding") && want !== size)) throw new Error("incomplete download");
      const id = createHash("sha256").update(url).digest("hex").slice(0, 32);
      if (film) return { url: await media.put(`${id}.mp4`, tmp) };
      // Pages load far quicker with a high-quality JPEG than with a 5 MB PNG, and it is still a good reference image.
      const { default: sharp } = await import("sharp");
      sharp.cache(false); sharp.concurrency(1);
      const jpg = await sharp(tmp).flatten({ background: "#000" }).jpeg({ quality: 92, chromaSubsampling: "4:4:4" }).toBuffer();
      await writeFile(tmp, jpg);
      return { url: await media.put(`${id}.jpg`, tmp) };
    } finally { await rm(tmp, { force: true }).catch(() => {}); }
  }

  /** A video's thumbnail is a frame of that video, so a new season's episodes don't show the character's first key art. */
  async function thumb() {
    if (!still) return null;
    const p = store.posts.find((x) => x.video && x.thumbOf !== x.video && /\/media\/[A-Za-z0-9_-]+\.mp4/.test(x.video) && (tries.get(`t:${x.video}`) ?? 0) < 3);
    if (!p) return null;
    working = true;
    const video = p.video, name = video.match(/\/media\/([A-Za-z0-9_-]+)\.mp4/)[1], tmp = join(tmpdir(), `yumori-thumb-${randomUUID()}.jpg`);
    tries.set(`t:${video}`, (tries.get(`t:${video}`) ?? 0) + 1);
    try {
      const f = await media.local(`${name}.mp4`);
      if (!f) return null;
      await still(f.path, tmp);
      const url = await media.put(`${name}-t.jpg`, tmp);
      if (p.video === video) { p.poster = url; p.thumbOf = video; await store.save(); }
      log.log(JSON.stringify({ event: "thumbnail_made", post: p.id }));
      return { url };
    } catch (e) { log.error("thumbnail_failed", p.id, `${e instanceof Error ? e.message : e}`.slice(0, 160)); return null; }
    finally { working = false; await rm(tmp, { force: true }).catch(() => {}); }
  }

  async function tick() {
    if (!enabled || working || busy()) return null;
    const [url] = pending();
    if (!url) return thumb();
    working = true;
    tries.set(url, (tries.get(url) ?? 0) + 1);
    try {
      const r = await copy(url);
      if (r.gone) { gone()[url] = r.gone; log.warn(JSON.stringify({ event: "mirror_gone", url, status: r.gone })); }
      else { for (const [v, set] of all()) if (v === url) set(r.url); copied++; }
      await store.save();
      await extra?.save();
      const left = pending().length;
      if (!left || copied % 25 === 0) log.log(JSON.stringify({ event: left ? "mirror_progress" : "mirror_complete", copied, left, gone: Object.keys(gone()).length }));
      return r;
    } catch (e) {
      lastError = `${e instanceof Error ? e.message : e}`.slice(0, 160);
      log.error("mirror_failed", url, lastError);
      return null;
    } finally { working = false; }
  }

  /** Names of our own files that the data still points at. */
  const inUse = () => { const s = new Set(); for (const [v] of all()) { const m = v.match(/\/media\/([A-Za-z0-9_-]+\.(?:mp4|jpg))/); if (m) s.add(m[1]); } return s; };
  const start = () => { if (enabled) setInterval(() => tick().catch((e) => log.error("mirror", e)), 4_000).unref(); };
  return { start, tick, pending, inUse, enabled, status: () => ({ on: enabled, copied, left: pending().length, gone: Object.keys(gone()).length, lastError }) };
}
