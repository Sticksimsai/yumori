// Square profile pictures (500 x 500) cut from a character's 16:9 key art.
// Used as the coin image in the token metadata (what Pump.fun shows) and as the
// character's avatar on the site. The crop follows the most interesting region
// of the picture (sharp's attention strategy), which is almost always the face.

import sharp from "sharp";

export const PFP_SIZE = 500;
const MAX_BYTES = 20 * 1024 * 1024;

export function createPfp({ fetcher = fetch, max = 300 } = {}) {
  const cache = new Map(); // source url -> Promise<Buffer>

  async function draw(url) {
    if (!/^https:\/\//.test(url ?? "")) throw new Error("pfp_bad_source");
    const res = await fetcher(url, { redirect: "follow", signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`pfp_source_${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_BYTES) throw new Error("pfp_source_too_big");
    return sharp(buf).resize(PFP_SIZE, PFP_SIZE, { fit: "cover", position: sharp.strategy.attention }).png({ compressionLevel: 9 }).toBuffer();
  }

  /** The square for one source image, drawn once and kept. */
  function get(url) {
    if (!cache.has(url)) {
      const p = draw(url);
      p.catch(() => cache.delete(url)); // a failed draw is retried next time
      cache.set(url, p);
      if (cache.size > max) cache.delete(cache.keys().next().value);
    }
    return cache.get(url);
  }

  return { get };
}
