// Square profile pictures (500 x 500) cut from a character's 16:9 key art.
// Used as the coin image in the token metadata (what Pump.fun shows) and as the
// character's avatar on the site.
//
// The crop is centred on the character's face: with ANTHROPIC_API_KEY set, a
// small vision call finds the face, and the square is a head-and-shoulders
// framing around it. Without the key (or if that call fails) it falls back to
// sharp's attention strategy.

import sharp from "sharp";

export const PFP_SIZE = 500;
const MAX_BYTES = 20 * 1024 * 1024;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Ask Claude where the main character's face is. Returns {x, y, h} as fractions of the image, or null. */
export async function findFace(buf, { env = process.env, fetcher = fetch } = {}) {
  if (!env.ANTHROPIC_API_KEY) return null;
  try {
    const small = await sharp(buf).resize(1024, 1024, { fit: "inside" }).jpeg({ quality: 80 }).toBuffer();
    const res = await fetcher("https://api.anthropic.com/v1/messages", {
      method: "POST",
      redirect: "error",
      headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: env.PFP_MODEL || env.STORY_MODEL || "claude-sonnet-5-5",
        max_tokens: 200,
        system:
          "You locate the main character's face in an anime illustration so a square profile picture can be cropped around it. " +
          'Reply with one JSON object only: {"x": horizontal centre of the face, "y": vertical centre of the face, "h": height of the head including hair and horns} ' +
          "with every value a fraction of the image width or height between 0 and 1. If there are several characters, use the most prominent one.",
        messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: "image/jpeg", data: small.toString("base64") } }, { type: "text", text: "Where is the face?" }] }],
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) return null;
    const raw = (await res.json()).content?.find((b) => b.type === "text")?.text ?? "";
    const out = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
    const [x, y, h] = [out.x, out.y, out.h].map(Number);
    if (![x, y, h].every((v) => Number.isFinite(v) && v >= 0 && v <= 1) || h < 0.03) return null;
    return { x, y, h };
  } catch {
    return null;
  }
}

/** The square region (in pixels) for a head-and-shoulders framing around a face. */
export function faceSquare(width, height, face) {
  const head = face.h * height;
  // About 2.6 head-heights tall: hair and horns at the top, shoulders at the bottom.
  const side = Math.round(clamp(head * 2.6, Math.min(width, height) * 0.35, Math.min(width, height)));
  const cx = face.x * width;
  const cy = face.y * height + head * 0.3; // a little below the face, so the shoulders fit
  const left = Math.round(clamp(cx - side / 2, 0, width - side));
  const top = Math.round(clamp(cy - side / 2, 0, height - side));
  return { left, top, width: side, height: side };
}

export function createPfp({ fetcher = fetch, env = process.env, locate = findFace, max = 300 } = {}) {
  const cache = new Map(); // source url -> Promise<Buffer>

  async function draw(url) {
    if (!/^https:\/\//.test(url ?? "")) throw new Error("pfp_bad_source");
    const res = await fetcher(url, { redirect: "follow", signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`pfp_source_${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_BYTES) throw new Error("pfp_source_too_big");
    const { width, height } = await sharp(buf).metadata();
    const face = width && height ? await locate(buf, { env }) : null;
    const img = sharp(buf);
    if (face) img.extract(faceSquare(width, height, face)).resize(PFP_SIZE, PFP_SIZE);
    else img.resize(PFP_SIZE, PFP_SIZE, { fit: "cover", position: sharp.strategy.attention });
    return img.png({ compressionLevel: 9 }).toBuffer();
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
