// Finished videos, kept in Postgres in 1 MB parts and served from a local copy with range support.
// The art service only keeps uploads for a while, and this host's disk is wiped on every deploy.
import { createReadStream } from "node:fs";
import { copyFile, mkdir, open, rename, rm, stat } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";

const NAME = /^[A-Za-z0-9_-]{1,80}\.mp4$/;
const PART = 1024 * 1024;

export async function createMedia({ env = process.env, pool = null, origin = "", dir = join(tmpdir(), "yumori-media") } = {}) {
  if (!pool && env.DATABASE_URL) {
    const { default: pg } = await import("pg");
    pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 2, ssl: /\.render\.com/.test(env.DATABASE_URL) ? { rejectUnauthorized: false } : undefined });
    pool.on("error", (e) => console.error("media_pool", e.message));
  }
  await mkdir(dir, { recursive: true });
  if (pool) await pool.query("CREATE TABLE IF NOT EXISTS yumori_media (name text NOT NULL, part int NOT NULL, bytes bytea NOT NULL, PRIMARY KEY (name, part))");
  const loading = new Map();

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
    })().finally(() => loading.delete(name)));
    await loading.get(name);
    const now = await stat(path).catch(() => null);
    return now ? { path, size: now.size } : null;
  }

  async function serve(name, req, res) {
    const f = await local(name);
    if (!f) return false;
    const head = { "content-type": "video/mp4", "accept-ranges": "bytes", "cache-control": "public, max-age=31536000, immutable", "access-control-allow-origin": "*" };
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
    const s = createReadStream(f.path, { start, end });
    s.on("error", () => res.destroy());
    res.on("close", () => s.destroy());
    s.pipe(res);
    return true;
  }

  /** Drop videos whose post has left the feed. */
  async function prune(keep) {
    if (!pool) return 0;
    const { rows } = await pool.query("SELECT DISTINCT name FROM yumori_media");
    const gone = rows.map((r) => r.name).filter((n) => !keep.has(n));
    for (const n of gone) { await pool.query("DELETE FROM yumori_media WHERE name = $1", [n]); await rm(join(dir, n), { force: true }); }
    return gone.length;
  }
  return { put, local, serve, prune };
}
