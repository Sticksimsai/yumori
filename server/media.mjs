// Finished videos and copied art, kept in Postgres in 1 MB parts and served from a local copy with range support.
// The art service only keeps uploads for a while, and this host's disk is wiped on every deploy.
import { createReadStream } from "node:fs";
import { copyFile, mkdir, open, readdir, rename, rm, stat } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";

const NAME = /^[A-Za-z0-9_-]{1,80}\.(mp4|jpg)$/;
const PART = 1024 * 1024;

export async function createMedia({ env = process.env, pool = null, origin = "", dir = join(tmpdir(), "yumori-media"), maxLocal = 1.5e9 } = {}) {
  if (!pool && env.DATABASE_URL) {
    const { default: pg } = await import("pg");
    pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 4, ssl: /\.render\.com/.test(env.DATABASE_URL) ? { rejectUnauthorized: false } : undefined });
    pool.on("error", (e) => console.error("media_pool", e.message));
  }
  await mkdir(dir, { recursive: true });
  if (pool) await pool.query("CREATE TABLE IF NOT EXISTS yumori_media (name text NOT NULL, part int NOT NULL, bytes bytea NOT NULL, PRIMARY KEY (name, part))");
  if (pool) await pool.query("ALTER TABLE yumori_media ADD COLUMN IF NOT EXISTS at timestamptz NOT NULL DEFAULT now()");
  const loading = new Map();

  /** Keep the local copies under maxLocal, oldest out first. Postgres still has them. */
  async function trim() {
    if (!pool) return;
    const files = (await Promise.all((await readdir(dir)).filter((f) => NAME.test(f)).map(async (f) => ({ f, s: await stat(join(dir, f)).catch(() => null) })))).filter((x) => x.s);
    let total = files.reduce((t, x) => t + x.s.size, 0);
    for (const x of files.sort((a, b) => a.s.mtimeMs - b.s.mtimeMs)) { if (total <= maxLocal) break; await rm(join(dir, x.f), { force: true }); total -= x.s.size; }
  }

  async function put(name, path) {
    if (!NAME.test(name)) throw new Error("bad media name");
    if (pool) {
      const db = await pool.connect(), f = await open(path);
      try {
        await db.query("BEGIN");
        await db.query("DELETE FROM yumori_media WHERE name = $1", [name]);
        for (let part = 0; ; part++) {
          const buf = Buffer.alloc(PART);
          const { bytesRead } = await f.read(buf, 0, PART, part * PART);
          if (!bytesRead) break;
          await db.query("INSERT INTO yumori_media (name, part, bytes) VALUES ($1, $2, $3)", [name, part, buf.subarray(0, bytesRead)]);
        }
        await db.query("COMMIT");
      } catch (e) {
        await db.query("ROLLBACK").catch(() => {});
        throw e;
      } finally {
        await f.close();
        db.release();
      }
    }
    await copyFile(path, join(dir, name));
    await trim().catch(() => {});
    return `${origin}/media/${name}?v=${Date.now().toString(36)}`;
  }

  /** The local copy, fetched from Postgres the first time it is asked for after a deploy. */
  async function local(name) {
    if (!NAME.test(name)) return null;
    const path = join(dir, name);
    const have = await stat(path).catch(() => null);
    if (have) return { path, size: have.size };
    if (!pool) return null;
    if (!loading.has(name)) loading.set(name, (async () => {
      const tmp = `${path}.${randomUUID()}`;
      const f = await open(tmp, "w");
      let part = 0;
      try {
        for (; ; part++) {
          const row = (await pool.query("SELECT bytes FROM yumori_media WHERE name = $1 AND part = $2", [name, part])).rows[0];
          if (!row) break;
          await f.write(row.bytes);
        }
      } finally { await f.close(); }
      if (!part) { await rm(tmp, { force: true }); return; }
      await rename(tmp, path);
      await trim().catch(() => {});
    })().finally(() => loading.delete(name)));
    await loading.get(name);
    const now = await stat(path).catch(() => null);
    return now ? { path, size: now.size } : null;
  }

  /** How big a file is in Postgres, without reading it. */
  async function sizeOf(name) {
    if (!pool || !NAME.test(name)) return 0;
    const r = (await pool.query("SELECT part, octet_length(bytes) AS len FROM yumori_media WHERE name = $1 ORDER BY part DESC LIMIT 1", [name])).rows[0];
    return r ? Number(r.part) * PART + Number(r.len) : 0;
  }
  /** Bytes start..end straight from Postgres, a part at a time, so nobody waits for a whole file after a deploy. */
  async function* fromDb(name, start, end) {
    for (let part = Math.floor(start / PART); part * PART <= end; part++) {
      const row = (await pool.query("SELECT bytes FROM yumori_media WHERE name = $1 AND part = $2", [name, part])).rows[0];
      if (!row) throw new Error("missing part");
      yield row.bytes.subarray(Math.max(0, start - part * PART), Math.min(row.bytes.length, end - part * PART + 1));
    }
  }
  // Files people are watching are copied to disk one at a time, so the copying never crowds out the watching.
  const queue = [];
  let filling = false;
  async function fill(name) {
    if (!queue.includes(name) && !loading.has(name)) queue.push(name);
    if (filling) return;
    filling = true;
    try { while (queue.length) await local(queue.shift()).catch((e) => console.error("media_fill", e instanceof Error ? e.message : e)); } finally { filling = false; }
  }

  /** `as` sends it as a download under that file name. */
  async function serve(name, req, res, as) {
    if (!NAME.test(name)) return false;
    const have = await stat(join(dir, name)).catch(() => null);
    const f = have ? { path: join(dir, name), size: have.size } : { path: null, size: await sizeOf(name) };
    if (!f.size) return false;
    if (!f.path) fill(name);
    const head = { "content-type": name.endsWith(".jpg") ? "image/jpeg" : "video/mp4", "accept-ranges": "bytes", "cache-control": "public, max-age=31536000, immutable", "access-control-allow-origin": "*", ...(as ? { "content-disposition": `attachment; filename="${as}"` } : {}) };
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? "");
    let start = 0, end = f.size - 1, code = 200;
    if (m && (m[1] || m[2])) {
      if (m[1]) { start = Number(m[1]); if (m[2]) end = Math.min(end, Number(m[2])); }
      else start = Math.max(0, f.size - Number(m[2]));
      if (start > end) { res.writeHead(416, { ...head, "content-range": `bytes */${f.size}` }); res.end(); return true; }
      code = 206;
    }
    res.writeHead(code, { ...head, "content-length": end - start + 1, ...(code === 206 ? { "content-range": `bytes ${start}-${end}/${f.size}` } : {}) });
    if (req.method === "HEAD") { res.end(); return true; }
    const s = f.path ? createReadStream(f.path, { start, end }) : Readable.from(fromDb(name, start, end), { objectMode: false, highWaterMark: 1 });
    s.on("error", () => res.destroy());
    res.on("close", () => s.destroy());
    s.pipe(res);
    return true;
  }

  /** Drop files nothing points at any more, once they are a day old. */
  async function prune(keep) {
    if (!pool) return 0;
    const { rows } = await pool.query("SELECT DISTINCT name FROM yumori_media WHERE at < now() - interval '1 day'");
    const gone = rows.map((r) => r.name).filter((n) => !keep.has(n));
    for (const n of gone) { await pool.query("DELETE FROM yumori_media WHERE name = $1", [n]); await rm(join(dir, n), { force: true }); }
    return gone.length;
  }
  return { put, local, serve, prune };
}
