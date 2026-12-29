// What a shared post link shows on X, Telegram, Discord and the like: a 1200 x 630 picture of that very scene with its
// title on it, and a small page carrying the tags those apps read. People who open the link go straight to the post.
import { fileURLToPath } from "node:url";
import sharp from "sharp";

/** The Yume crane, as in src/components/ui.tsx. */
const CRANE = '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="586 564 915 915" fill="#fff"><path d="M601 588Q870 881 1102 1182L953 1301L763 1151Z"/><path d="M980 948L1226 747L1111 1115Z"/><path d="M1136 1198L1284 968Q1317 916 1373 944L1486 1010H1333L1248 1297L910 1455L949 1350Z"/><path d="M637 1275L838 1262L912 1319L878 1420Z"/></svg>';

const ASSETS = fileURLToPath(new URL("./assets/", import.meta.url));
const W = 1200, H = 630, MAX_BYTES = 20 * 1024 * 1024;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const cut = (s, n) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : t; };
const BEAT = { origin: "Origin", quiet: "Quiet day", encounter: "Encounter", flashback: "Flashback", setback: "Setback", training: "Training", change: "New look", showdown: "Showdown", episode: "Full episode" };

/** The words on the card and in the tags. */
export function wording(p, name) {
  const kicker = p.debut ? "Debut" : p.grand ? "Grand showdown" : [p.ep && p.beat !== "episode" ? `Episode ${p.ep}` : "", BEAT[p.beat] ?? ""].filter(Boolean).join("  ·  ") || "Yume";
  const title = p.title?.en ?? name;
  return { kicker, title, sub: p.versus ? (/ vs /i.test(p.versus) ? p.versus : `${name} vs ${p.versus}`) : p.title ? name : "", heading: p.title ? `${name}: ${p.title.en}` : `${name}${p.ep ? `, episode ${p.ep}` : ""} on Yume`, text: cut(p.text, 180) };
}

export function createShare({ load, max = 40 }) {
  const cache = new Map();
  let queue = Promise.resolve(); // one drawing at a time: this host is small

  const words = async (text, font, file, size, color, width) => {
    const { data, info } = await sharp({ text: { text: `<span foreground="${color}" size="${size * 1024}">${esc(text)}</span>`, font, fontfile: ASSETS + "fonts/" + file, rgba: true, dpi: 72, ...(width ? { width, wrap: "word" } : {}) } }).png().toBuffer({ resolveWithObject: true });
    return { input: data, w: info.width, h: info.height };
  };

  async function draw(p, name) {
    const src = await load(p), t = wording(p, name);
    if (!src || src.length > MAX_BYTES) throw new Error("share_source");
    const base = await sharp(src).resize(W, H, { fit: "cover", position: p.page ? "top" : "centre" }).toBuffer();
    const bold = ["Inter Display Bold", "InterDisplay-Bold.otf"];
    const title = await words(cut(t.title, 60), ...bold, 64, "#ffffff", 900);
    const kicker = await words(t.kicker.toUpperCase(), ...bold, 24, "#ffffff");
    const sub = t.sub ? await words(cut(t.sub, 60), ...bold, 30, "#d6d6d2") : null;
    const brand = await words("YUME", ...bold, 34, "#ffffff");
    const logo = { input: Buffer.from(CRANE), w: 48, h: 48 };
    const shade = Buffer.from(`<svg width="${W}" height="${H}"><defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="#000000" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity=".94"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000000" stop-opacity=".6"/><stop offset=".2" stop-color="#000000" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#a)"/><rect width="100%" height="100%" fill="url(#b)"/>${p.video ? `<circle cx="1112" cy="542" r="40" fill="#ffffff"/><path d="M1100 522v40l33-20z" fill="#1a2306"/>` : ""}</svg>`);
    let y = H - 48;
    const at = [];
    if (sub) { y -= sub.h; at.push({ input: sub.input, left: 56, top: y }); y -= 18; }
    y -= title.h; at.push({ input: title.input, left: 56, top: y });
    y -= 18 + kicker.h; at.push({ input: kicker.input, left: 56, top: y });
    return sharp(base).composite([{ input: shade }, ...at, { input: logo.input, left: 56, top: 36 }, { input: brand.input, left: 56 + logo.w + 14, top: 36 + Math.round((logo.h - brand.h) / 2) + 2 }]).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
  }

  /** The card for a post, drawn once and kept a while. */
  function picture(p, name) {
    const key = `${p.id}|${p.poster ?? p.image ?? ""}|${p.title?.en ?? ""}`;
    if (!cache.has(key)) {
      const job = (queue = queue.catch(() => {}).then(() => draw(p, name)));
      job.catch(() => cache.delete(key));
      cache.set(key, job);
      if (cache.size > max) cache.delete(cache.keys().next().value);
    }
    return cache.get(key);
  }
  return { picture };
}

/** The tags for one post. */
export function tags(p, name, image) {
  const t = wording(p, name);
  const m = (k, v, by = "property") => `<meta ${by}="${k}" content="${esc(v)}" />`;
  return [`<title>${esc(t.heading)}</title>`, m("description", t.text, "name"), m("og:type", p.video ? "video.other" : "article"), m("og:site_name", "Yume"), m("og:title", t.heading), m("og:description", t.text), m("og:image", image), m("og:image:width", W), m("og:image:height", H), m("twitter:card", "summary_large_image", "name"), m("twitter:site", "@UseYumeStudios", "name"), m("twitter:title", t.heading, "name"), m("twitter:description", t.text, "name"), m("twitter:image", image, "name")].join("\n    ");
}

/** The site's own page with this post's tags in place of the general ones, for links on the site's address. */
export const dress = (html, head) => html.replace(/<title>[\s\S]*?<\/title>/i, "").replace(/\s*<meta\s[^>]*?(?:name|property)="(?:description|og:[^"]*|twitter:[^"]*)"[^>]*>/gi, "").replace(/<head>/i, `<head>\n    <meta charset="utf-8" />\n    <meta name="yumori-post" content="1" />\n    ${head}`);

/** Without the site's page at hand: the tags, and a way through to the post. */
export const door = (head, to) => `<!doctype html><html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />${head}<script>location.replace(${JSON.stringify(to).replace(/</g, "\\u003c")})</script></head><body style="background:#000000;color:#efeeea;font-family:sans-serif;padding:40px"><a style="color:#ffffff" href="${esc(to)}">Open the post on Yume</a></body></html>`;
