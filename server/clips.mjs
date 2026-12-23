// Yumori clippers: people cut their own clips from full episodes, post them on X and are paid for real views.
//
//   sign in     Privy (X only). The post must come from exactly the X account that signed in.
//   submit      the post is read from X and checked against every rule; a post that breaks one is not accepted.
//   watch       views are read on a schedule for HOLD_DAYS; breaking a rule later, or deleting the post, voids it.
//   score       a bot score from 0 to 100 built from how the views arrived and what people did with them.
//   review      a person approves or rejects every clip. Nothing is ever paid automatically.
//   close week  the pot (a share of creator fees) is split by series, then by verified views, never exceeding it.
//   pay         the owner signs each USDC transfer in their own wallet; the server only checks it landed.
//
// Keys: PRIVY_APP_ID, PRIVY_APP_SECRET, X_BEARER_TOKEN. Nothing opens to the public until CLIPS_OPEN=1.
//
// Opened without those keys it runs early: people make and post clips and save the links with their wallet. Nothing is
// read, scored or owed yet. Once the keys are in they sign in with X and submit the same links, which are not too old by then.
import { createHash, createPublicKey, randomBytes, randomUUID, verify as verifySig } from "node:crypto";
import bs58 from "bs58";
import { buildDeposit, depositAmount } from "./studio.mjs";

const HOUR = 3600_000, DAY = 24 * HOUR;
export const RULES_VERSION = 1;
/** Hours after posting is accepted at which the post is read again. The last one is the final count. */
export const CHECKS = [3, 12, 24, 48, 72, 96, 120, 144, 168];

export class ClipError extends Error {
  constructor(code, status = 400, detail, extra) { super(detail ?? code); Object.assign(this, { code, status, detail, extra }); }
}

export const settings = (env = process.env) => {
  const num = (k, d) => { const v = Number(env[k]); return env[k] !== undefined && env[k] !== "" && Number.isFinite(v) && v >= 0 ? v : d; };
  return {
    rate: num("CLIP_RATE_USD", 1), cap: num("CLIP_CAP_USD", 25), minViews: num("CLIP_MIN_VIEWS", 1000), holdDays: 7,
    share: Math.min(1, num("CLIP_FEE_SHARE", 0.2)), weeklyUsd: num("CLIP_WEEKLY_USD", null), weeklyMax: num("CLIP_WEEKLY_MAX_USD", null),
    perWeek: num("CLIP_MAX_PER_WEEK", 5), minAgeDays: num("CLIP_MIN_ACCOUNT_DAYS", 30), minFollowers: num("CLIP_MIN_FOLLOWERS", 25),
    minSeconds: 7, maxSeconds: 60, xDaily: num("X_DAILY_USD", 3), handle: (env.CLIP_HANDLE || "YumoriStudios").replace(/^@/, ""),
  };
};

export const tagFor = (name) => `#${String(name).replace(/[^\p{L}\p{N}]/gu, "")}`;

/** What every clipper reads before posting. The checks in judge() are these same rules. */
export const rulesText = (s = settings({})) => [
  ["Cut it yourself", "Make your own edit from the full episodes here. Don't repost our posts, a whole episode or someone else's clip."],
  ["Post from the account you signed in with", "Upload the video straight to X as a new post. Replies, quotes, reposts and reused videos don't count."],
  [`${s.minSeconds} to ${s.maxSeconds} seconds`, "One video, no other media in the post."],
  [`Tag @${s.handle} and the character`, "For example #BaekRyu or #Kurayami. One character per post, so we know whose series it lifts."],
  ["Write #ad in the post", "You're being paid for it, so people have to be told. No #ad, no payout."],
  ["No coins, prices or promises", "No tickers, contract addresses, price talk or \"buy\". Talk about the anime."],
  ["Real views only", "No bought views, engagement groups, bots or giveaways for likes. One account and one wallet per person."],
  [`Submit within 48 hours and leave it up for ${s.holdDays} days`, "Don't delete or edit it, and don't make your account private. If you do, it pays nothing."],
].map(([title, text]) => ({ title, text }));
/** The two rules that read differently before X sign-in and view counting are on. */
export const earlyRules = (s = settings({})) => rulesText(s).map((r, i) => (i === 1 ? { title: "Post from your own X account", text: "Upload the video straight to X as a new post. Replies, quotes, reposts and reused videos don't count. You'll sign in with that account when view counting starts, so use one you'll keep." } : i === 7 ? { title: "Save the link within 48 hours and leave the post up", text: "Don't delete or edit it, and don't make your account private. It has to still be up when counting starts, and for the 7 days after." } : r));

// ── Reading a post ─────────────────────────────────────────────────────────

export const postId = (url) => String(url ?? "").trim().match(/^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\/[A-Za-z0-9_]{1,15}\/status\/(\d{5,25})(?:[/?#].*)?$/i)?.[1] ?? null;
const MONEY = /(^|\s)\$[a-z][a-z0-9]{1,9}\b|\bpump\.fun\b|\b(buy|ape|moon(ing)?|presale|airdrop|market ?cap|mcap|profit|guaranteed|\d+x)\b|[1-9A-HJ-NP-Za-km-z]{32,44}/i;

/** Each rule against a post, as { id, ok, text }. `text` says what is wrong in words the clipper can act on. */
export function judge({ post, media = [], user, clipper, series, now, s, first = true, savedAt }) {
  const text = post.note_tweet?.text ?? post.text ?? "";
  // X's own shortened links can look like anything, so they are left out of the wording checks.
  const words = text.replace(/https:\/\/t\.co\/\w+/g, " ");
  const lower = words.toLowerCase(), has = (t) => new RegExp(`${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}_])`, "iu").test(words);
  const vids = media.filter((m) => m.type === "video"), secs = (vids[0]?.duration_ms ?? 0) / 1000;
  const source = post.attachments?.media_source_tweet_id?.find?.((x) => x !== post.id)
    ?? (post.entities?.urls ?? []).map((u) => u.expanded_url?.match(/\/status\/(\d+)\/(?:video|photo)\//)?.[1]).find((x) => x && x !== post.id);
  const hits = series.filter((c) => has(c.tag));
  const age = Date.parse(post.created_at);
  const out = [
    ["account", post.author_id === clipper.x.id, `Post it from @${clipper.x.username}, the account you signed in with.`],
    ["original", !(post.referenced_tweets?.length), "It has to be a new post, not a reply, quote or repost."],
    ["video", vids.length === 1 && media.length === 1, "The post needs exactly one uploaded video and no other media."],
    ["own_upload", !source, "The video was reused from another post. Upload your own file."],
    ["length", !vids.length || (secs >= s.minSeconds - 0.5 && secs <= s.maxSeconds + 1), `The video must be ${s.minSeconds} to ${s.maxSeconds} seconds long. Yours is ${Math.round(secs)}.`],
    ["handle", has(`@${s.handle}`), `Tag @${s.handle} in the post.`],
    ["series", hits.length === 1, hits.length ? "Use one character hashtag only." : `Add the character's hashtag: ${series.map((c) => c.tag).join(" or ")}.`],
    ["ad", /(^|[^\p{L}\p{N}_])#ad(?![\p{L}\p{N}_])/iu.test(words), "Write #ad in the post."],
    ["money", !MONEY.test(lower) && !MONEY.test(words), "Take out tickers, contract addresses, price talk and \"buy\"."],
  ];
  if (first) out.push(
    ["fresh", (savedAt ?? now) - age <= 48 * HOUR && now >= age, "Submit within 48 hours of posting."],
    ["joined", savedAt !== undefined || age >= clipper.joinedAt - 10 * 60_000, "Only posts made after you signed up count."],
  );
  if (first && user) out.push(
    ["public", !user.protected, "Your X account is private. Make it public."],
    ["age", now - Date.parse(user.created_at) >= s.minAgeDays * DAY, `Your X account must be at least ${s.minAgeDays} days old.`],
    ["followers", (user.public_metrics?.followers_count ?? 0) >= s.minFollowers, `Your X account needs at least ${s.minFollowers} followers.`],
  );
  return { rules: out.map(([id, ok, t]) => ({ id, ok: Boolean(ok), text: t })), series: hits.length === 1 ? hits[0].id : null, seconds: Math.round(secs), text };
}

export const snapshot = (post, media, t) => {
  const m = post.public_metrics ?? {}, v = media?.find((x) => x.type === "video")?.public_metrics?.view_count;
  return { t, v: m.impression_count ?? 0, vv: v ?? null, l: m.like_count ?? 0, r: (m.retweet_count ?? 0) + (m.quote_count ?? 0), c: m.reply_count ?? 0, b: m.bookmark_count ?? 0 };
};
const acts = (q) => q.l + q.r + q.c + q.b;

/**
 * How bot-like the views look, 0 to 100, with every reason spelled out, and how many views are worth paying for.
 * No single signal proves anything, which is why a person makes the decision.
 */
export function botScore({ snaps, user, strikes = 0, s = settings({}), at, twin = false }) {
  const flags = [], flag = (id, pts, text) => flags.push({ id, pts, text });
  const q = snaps.at(-1);
  if (!q) return { score: 0, flags, verified: 0 };
  const per = q.v ? (acts(q) / q.v) * 1000 : 0, followers = user?.followers ?? 0;
  let drop = 0, peak = 0, bought = 0;
  if (q.v >= 1000) {
    if (per < 3) flag("dead_views", per < 1 ? 60 : 40, `Only ${per.toFixed(1)} likes, replies, reposts or saves per 1,000 views`);
    else if (per < 6) flag("low_engagement", 15, `Low engagement: ${per.toFixed(1)} per 1,000 views`);
    if (per > 350) flag("bought_likes", 20, `Unusually high engagement: ${Math.round(per)} per 1,000 views`);
    if (q.vv !== null && q.vv < q.v * 0.03) flag("not_watched", 20, "Almost nobody who saw the post played the video");
    if (q.vv !== null && q.vv > q.v * 1.3) flag("video_only", 20, "Far more video plays than post views");
  }
  if (q.l >= 50 && q.r + q.c + q.b < q.l * 0.02) flag("hollow_likes", 15, "Plenty of likes but almost no replies, reposts or saves");
  if (q.v >= 5000 && q.v > Math.max(100, followers) * 100 && per < 10) flag("reach", 20, `${Math.round(q.v / Math.max(1, followers))} times more views than followers, with little engagement`);
  const steps = snaps.slice(1).map((b, i) => { const a = snaps[i]; return { h: Math.max(0.1, (b.t - a.t) / HOUR), gain: b.v - a.v, acts: acts(b) - acts(a), from: (a.t - snaps[0].t) / HOUR }; });
  for (const b of snaps) { if (peak - b.v > peak * 0.03 && peak >= 500) drop = Math.max(drop, peak - b.v); peak = Math.max(peak, b.v); }
  if (drop) flag("removed", 30, `X took back about ${drop.toLocaleString("en-US")} views`);
  for (const x of steps) if (x.from >= 20 && x.gain >= 1000 && x.gain >= q.v * 0.4 && (x.acts / x.gain) * 1000 < 4) bought += x.gain;
  if (bought) flag("late_spike", 30, `${bought.toLocaleString("en-US")} views arrived in a late burst with almost no reaction`);
  const later = steps.filter((x) => x.from >= 10 && x.gain > 0);
  if (later.length >= 5 && later.reduce((t, x) => t + x.gain, 0) >= 1000) {
    const rates = later.map((x) => x.gain / x.h), mean = rates.reduce((a, b) => a + b, 0) / rates.length;
    const cv = Math.sqrt(rates.reduce((t, x) => t + (x - mean) ** 2, 0) / rates.length) / mean;
    if (cv < 0.12) flag("clockwork", 25, "Views arrive at a perfectly steady rate, day and night");
  }
  const capViews = s.rate ? (s.cap / s.rate) * 1000 : Infinity;
  if (steps.length >= 4 && q.v >= capViews && q.v <= capViews * 1.15 && steps.slice(-2).every((x) => x.gain < q.v * 0.01) && steps.some((x) => x.gain > q.v * 0.15)) flag("stops_at_cap", 20, "Views stop just after the payout limit");
  if (user?.createdAt && (at ?? q.t) - user.createdAt < 90 * DAY) flag("new_account", 10, "X account is under 90 days old");
  if ((user?.following ?? 0) > 1000 && user.following > followers * 20) flag("follow_farm", 10, "Follows far more accounts than follow back");
  if (twin) flag("same_file", 40, "The same video length, to the millisecond, as another clipper's clip");
  if (strikes) flag("history", Math.min(30, 15 * strikes), `${strikes} earlier clip${strikes > 1 ? "s" : ""} rejected`);
  // Pay only for views that reactions support, without the burst.
  const verified = Math.max(0, Math.min(q.v - bought, Math.floor((acts(q) / 3) * 1000)));
  return { score: Math.min(100, flags.reduce((t, f) => t + f.pts, 0)), flags, verified };
}
export const verdictOf = (score) => (score >= 60 ? "likely_bots" : score >= 30 ? "check" : "clean");

// ── The pot ────────────────────────────────────────────────────────────────

/** Monday 00:00 UTC of the week holding `t`, as YYYY-MM-DD. */
export const weekOf = (t) => { const d = new Date(t); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
const weekEnd = (w) => Date.parse(`${w}T00:00:00Z`) + 7 * DAY;

/** Half the pot is split evenly, half by traction; no series takes more than 70% (50% once there are three). */
export function seriesShares(scores) {
  const ids = Object.keys(scores), n = ids.length;
  if (!n) return {};
  const total = ids.reduce((t, k) => t + scores[k], 0), top = n === 1 ? 1 : n === 2 ? 0.7 : 0.5;
  const out = Object.fromEntries(ids.map((k) => [k, 0.5 / n + 0.5 * (total ? scores[k] / total : 1 / n)]));
  const over = ids.filter((k) => out[k] > top);
  for (const k of over) { const extra = out[k] - top, rest = ids.filter((x) => x !== k); out[k] = top; for (const x of rest) out[x] += extra / rest.length; }
  return out;
}

/** What each clip earns in cents. Money a series doesn't need goes to the others; the total never passes the pot. */
export function splitPot(potCents, shares, clips) {
  const need = {}, give = {};
  for (const c of clips) need[c.series] = (need[c.series] ?? 0) + c.cents;
  const ids = Object.keys(need);
  for (const k of ids) give[k] = Math.min(need[k], potCents * (shares[k] ?? 0));
  for (let i = 0; i < 20; i++) {
    const left = potCents - ids.reduce((t, k) => t + give[k], 0), open = ids.filter((k) => need[k] - give[k] > 0.01);
    if (left < 0.01 || !open.length) break;
    const want = open.reduce((t, k) => t + need[k] - give[k], 0);
    for (const k of open) give[k] = Math.min(need[k], give[k] + (left * (need[k] - give[k])) / want);
  }
  return clips.map((c) => ({ ...c, pay: Math.floor(c.cents * (need[c.series] ? give[c.series] / need[c.series] : 0) + 1e-6) }));
}

// ── Storage ────────────────────────────────────────────────────────────────

export async function createClipStore(env = process.env, pool = null, current = async () => true) {
  const data = { clippers: {}, sessions: {}, clips: {}, payouts: {}, weeks: {}, admins: {}, spend: {}, early: {}, log: [] };
  let write = async () => {};
  if (env.DATABASE_URL || pool) {
    const db = pool ?? new (await import("pg")).default.Pool({ connectionString: env.DATABASE_URL, max: 2, ssl: /\.render\.com/.test(env.DATABASE_URL) ? { rejectUnauthorized: false } : undefined });
    await db.query("CREATE TABLE IF NOT EXISTS yumori_state (key text PRIMARY KEY, value jsonb NOT NULL)");
    const saved = (await db.query("SELECT value FROM yumori_state WHERE key = 'clips'")).rows[0]?.value;
    if (saved) Object.assign(data, saved);
    write = (json) => db.query("INSERT INTO yumori_state (key, value) VALUES ('clips', $1) ON CONFLICT (key) DO UPDATE SET value = $1", [json]);
  }
  let queue = Promise.resolve();
  /** Rejects if the write fails, so money steps can refuse to go on. A copy of the service that a deploy has replaced never writes. */
  const save = () => { const json = JSON.stringify(data); const p = queue.then(async () => { if (await current()) await write(json); }); queue = p.catch((e) => console.error("clips_save_failed", e instanceof Error ? e.message : e)); return p; };
  return { data, save, current, durable: Boolean(env.DATABASE_URL || pool) };
}

// ── The service ────────────────────────────────────────────────────────────

export function createClips({ env = process.env, db, fetcher = fetch, now = () => Date.now(), series = () => [], sources = () => [], fees = async () => null, chain = null, log = console }) {
  const s = settings(env), d = db.data;
  const appId = (env.PRIVY_APP_ID || "").trim(), secret = (env.PRIVY_APP_SECRET || "").trim(), bearer = (env.X_BEARER_TOKEN || "").trim();
  const ready = { signIn: Boolean(appId && secret), x: Boolean(bearer), saved: db.durable, payouts: Boolean(chain) };
  // Read each time: the control page can open and close clipping while the service runs.
  const canOpen = ready.signIn && ready.x && (ready.saved || env.CLIPS_ALLOW_MEMORY === "1"), isOpen = () => env.CLIPS_OPEN === "1" && canOpen;
  const isEarly = () => env.CLIPS_OPEN === "1" && !canOpen && (ready.saved || env.CLIPS_ALLOW_MEMORY === "1");
  const early = (d.early ??= {});
  const adminNames = (env.CLIP_ADMINS || s.handle).split(",").map((x) => x.trim().replace(/^@/, "").toLowerCase()).filter(Boolean);
  const note = (event, extra) => { d.log.unshift({ at: now(), event, ...extra }); d.log.length = Math.min(d.log.length, 300); };
  const tagged = () => series().map((c) => ({ id: c.id, name: c.name, tag: tagFor(c.name) }));

  // ---- sign in ----
  let keys = { at: 0, list: [] };
  async function jwks(kid) {
    if (!keys.list.length || now() - keys.at > HOUR || (kid && !keys.list.some((k) => k.kid === kid) && now() - keys.at > 60_000)) {
      const res = await fetcher(`https://api.privy.io/v1/apps/${encodeURIComponent(appId)}/jwks.json`, { signal: AbortSignal.timeout(15_000) });
      if (!res.ok) throw new ClipError("sign_in_offline", 502, "Sign in isn't answering right now. Try again in a minute.");
      keys = { at: now(), list: (await res.json()).keys ?? [] };
    }
    return keys.list;
  }
  /** The Privy user behind an access token, or throws. */
  async function verifyToken(token) {
    const bad = () => new ClipError("bad_token", 401, "That sign-in has expired. Sign in again.");
    const [h, p, sig, more] = String(token ?? "").split(".");
    if (!sig || more !== undefined || token.length > 8000) throw bad();
    let head, claims;
    try { head = JSON.parse(Buffer.from(h, "base64url")); claims = JSON.parse(Buffer.from(p, "base64url")); } catch { throw bad(); }
    if (head.alg !== "ES256") throw bad();
    const jwk = (await jwks(head.kid)).find((k) => k.kty === "EC" && (!head.kid || k.kid === head.kid));
    if (!jwk) throw bad();
    let ok = false;
    try { ok = verifySig("sha256", Buffer.from(`${h}.${p}`), { key: createPublicKey({ key: jwk, format: "jwk" }), dsaEncoding: "ieee-p1363" }, Buffer.from(sig, "base64url")); } catch { throw bad(); }
    const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!ok || claims.iss !== "privy.io" || !aud.includes(appId) || !(claims.exp * 1000 > now()) || !/^did:privy:[a-z0-9]+$/i.test(claims.sub ?? "")) throw bad();
    return claims.sub;
  }
  async function session(token) {
    if (!ready.signIn) throw new ClipError("not_open", 503, "Sign in isn't set up yet.");
    const did = await verifyToken(token);
    const res = await fetcher(`https://api.privy.io/v1/users/${encodeURIComponent(did)}`, { headers: { "privy-app-id": appId, Authorization: `Basic ${Buffer.from(`${appId}:${secret}`).toString("base64")}` }, signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new ClipError("sign_in_offline", 502, "Couldn't read your X account. Try again.");
    const x = ((await res.json()).linked_accounts ?? []).find((a) => a.type === "twitter_oauth");
    if (!x?.subject || !/^\d+$/.test(x.subject)) throw new ClipError("no_x_account", 403, "Sign in with X to clip for Yumori.");
    const id = `x${x.subject}`, me = (d.clippers[id] ??= { id, joinedAt: now(), wallet: null, strikes: 0 });
    me.x = { id: x.subject, username: x.username, name: x.name ?? x.username, avatar: x.profile_picture_url ?? null };
    const handle = String(x.username ?? "").toLowerCase();
    // An owner handle is tied to the first X account that signs in with it, so nobody can pick the name up later.
    if (adminNames.includes(handle)) d.admins[handle] ??= x.subject;
    const raw = randomBytes(32).toString("base64url");
    for (const [k, v] of Object.entries(d.sessions)) if (v.exp < now()) delete d.sessions[k];
    d.sessions[createHash("sha256").update(raw).digest("hex")] = { id, exp: now() + 14 * DAY };
    await db.save();
    return { token: raw, ...me_(me) };
  }
  const isAdmin = (c) => adminNames.some((h) => d.admins[h] && d.admins[h] === c.x.id);
  function auth(token, admin = false) {
    const row = token && d.sessions[createHash("sha256").update(String(token)).digest("hex")];
    const c = row && row.exp > now() ? d.clippers[row.id] : null;
    if (!c) throw new ClipError("sign_in", 401, "Sign in with X first.");
    if (admin && !isAdmin(c)) throw new ClipError("not_allowed", 403, "This page is for the Yumori team.");
    return c;
  }
  async function signOut(token) { delete d.sessions[createHash("sha256").update(String(token ?? "")).digest("hex")]; await db.save(); return { ok: true }; }

  // ---- X ----
  const today = () => new Date(now()).toISOString().slice(0, 10);
  const spent = () => d.spend[today()] ?? 0;
  /** Read up to 100 posts. Returns Map id -> { post, media, user } with missing posts absent. */
  async function readPosts(ids, withUser) {
    const q = new URLSearchParams({ ids: ids.join(","), "tweet.fields": "created_at,author_id,public_metrics,entities,referenced_tweets,attachments,note_tweet", expansions: `attachments.media_keys${withUser ? ",author_id" : ""}`, "media.fields": "type,duration_ms,public_metrics" });
    if (withUser) q.set("user.fields", "created_at,public_metrics,protected,username");
    const res = await fetcher(`https://api.x.com/2/tweets?${q}`, { headers: { Authorization: `Bearer ${bearer}` }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) { log.error("x_read_failed", res.status); throw new ClipError("x_offline", 502, res.status === 429 ? "X is busy. Try again in a few minutes." : "X isn't answering right now. Try again in a few minutes."); }
    const j = await res.json();
    d.spend[today()] = spent() + (j.data?.length ?? 0) * (withUser ? 0.015 : 0.005);
    for (const k of Object.keys(d.spend).sort().slice(0, -60)) delete d.spend[k];
    const media = new Map((j.includes?.media ?? []).map((m) => [m.media_key, m])), users = new Map((j.includes?.users ?? []).map((u) => [u.id, u]));
    return new Map((j.data ?? []).map((p) => [p.id, { post: p, media: (p.attachments?.media_keys ?? []).map((k) => media.get(k)).filter(Boolean), user: users.get(p.author_id) }]));
  }
  const userFacts = (u) => u && { followers: u.public_metrics?.followers_count ?? 0, following: u.public_metrics?.following_count ?? 0, createdAt: Date.parse(u.created_at) };

  // ---- early links, kept with a wallet until X sign-in is on ----
  const earlyOf = (wallet) => ({ links: (early[wallet] ?? []).map(({ id, url, at }) => ({ id, url, at })), left: Math.max(0, s.perWeek - (early[wallet] ?? []).filter((x) => weekOf(x.at) === weekOf(now())).length) });
  async function saveEarly(wallet, { url, remove } = {}) {
    if (remove !== undefined) {
      early[wallet] = (early[wallet] ?? []).filter((x) => x.id !== String(remove));
      if (!early[wallet].length) delete early[wallet];
    } else {
      if (!isEarly()) throw new ClipError("not_open", 503, isOpen() ? "View counting is on now. Sign in with X to submit this post." : "Clipping isn't open yet.");
      const id = postId(url), handle = String(url ?? "").match(/\.com\/([A-Za-z0-9_]{1,15})\/status\//i)?.[1];
      if (!id || !handle) throw new ClipError("bad_link", 400, "Paste the link to your X post, like https://x.com/you/status/123.");
      if ((early[wallet] ?? []).some((x) => x.id === id)) throw new ClipError("already_in", 409, "You've already saved this post.");
      if (!earlyOf(wallet).left) throw new ClipError("weekly_limit", 429, `You can save ${s.perWeek} clips a week. The next week starts Monday.`);
      if (!early[wallet] && Object.keys(early).length >= 20_000) throw new ClipError("full", 503, "We can't take new links right now. Try again later.");
      early[wallet] = [{ id, url: `https://x.com/${handle}/status/${id}`, at: now() }, ...(early[wallet] ?? [])].slice(0, 60);
    }
    await db.save();
    return earlyOf(wallet);
  }
  /** When a post was first saved early, by anyone: its age is judged from then. */
  const savedEarly = (id) => { const at = Object.values(early).flat().filter((x) => x.id === id).map((x) => x.at); return at.length ? Math.min(...at) : undefined; };
  /** Every early post once, newest first, for the owner. */
  const earlyLinks = () => [...new Map(Object.entries(early).flatMap(([wallet, list]) => list.map((x) => [x.id, { ...x, wallet }]))).values()].sort((a, b) => b.at - a.at);

  // ---- clippers ----
  const submitting = new Set();
  async function submit(me, url) {
    if (!isOpen()) throw new ClipError("not_open", 503, "Clipping isn't open yet.");
    if (me.banned) throw new ClipError("banned", 403, "This account can't submit clips any more.");
    if (!me.wallet) throw new ClipError("no_wallet", 400, "Add the wallet you want to be paid to first.");
    const id = postId(url);
    if (!id) throw new ClipError("bad_link", 400, "Paste the link to your X post, like https://x.com/you/status/123.");
    if (d.clips[id]) throw new ClipError("already_in", 409, d.clips[id].by === me.id ? "You've already submitted this post." : "That post was already submitted.");
    const week = weekOf(now()), mine = Object.values(d.clips).filter((c) => c.by === me.id && c.week === week && c.state !== "void");
    const savedAt = savedEarly(id);
    if (savedAt === undefined && mine.length >= s.perWeek) throw new ClipError("weekly_limit", 429, `You can submit ${s.perWeek} clips a week. The next week starts Monday.`);
    me.tries = (me.tries ?? []).filter((t) => now() - t < DAY);
    if (me.tries.length >= 15) throw new ClipError("slow_down", 429, "Too many tries today. Come back tomorrow.");
    if (spent() >= s.xDaily) throw new ClipError("busy_today", 503, "We've hit today's limit for checking posts. Try again tomorrow.");
    if (submitting.has(id)) throw new ClipError("already_in", 409, "That post is being checked.");
    submitting.add(id);
    try {
      me.tries.push(now());
      const got = (await readPosts([id], true)).get(id);
      if (!got) throw new ClipError("not_found", 404, "We can't see that post. Check it's public and hasn't been deleted.");
      const r = judge({ ...got, clipper: me, series: tagged(), now: now(), s, savedAt });
      const broken = r.rules.filter((x) => !x.ok);
      if (broken.length) { await db.save(); throw new ClipError("rules", 422, broken[0].text, { rules: r.rules }); }
      if (d.clips[id]) throw new ClipError("already_in", 409, "That post was already submitted.");
      // Counted again: several posts can be sent in at once.
      if (savedAt === undefined && Object.values(d.clips).filter((c) => c.by === me.id && c.week === week && c.state !== "void").length >= s.perWeek) throw new ClipError("weekly_limit", 429, `You can submit ${s.perWeek} clips a week. The next week starts Monday.`);
      const c = (d.clips[id] = { id, by: me.id, url: `https://x.com/${me.x.username}/status/${id}`, text: r.text.slice(0, 400), series: r.series, seconds: r.seconds, at: now(), postedAt: Date.parse(got.post.created_at), week, state: "watching", check: 0, snaps: [snapshot(got.post, got.media, now())], user: userFacts(got.user), rulesVersion: RULES_VERSION });
      // Two people posting the very same file is a copied clip: the later one is flagged.
      c.ms = got.media.find((m) => m.type === "video")?.duration_ms;
      c.twin = Object.values(d.clips).find((x) => x.id !== id && x.by !== me.id && x.ms && x.ms === c.ms && x.series === c.series)?.id;
      rescore(c);
      note("submitted", { clip: id, by: me.x.username });
      await db.save();
      return viewClip(c);
    } finally { submitting.delete(id); }
  }
  function rescore(c) { Object.assign(c, botScore({ snaps: c.snaps, user: c.user, strikes: d.clippers[c.by]?.strikes ?? 0, s, at: now(), twin: Boolean(c.twin) })); }

  async function setWallet(me, wallet) {
    const w = String(wallet ?? "").trim();
    let ok = false;
    try { ok = bs58.decode(w).length === 32; } catch { /* not base58 */ }
    if (!ok) throw new ClipError("bad_wallet", 400, "That isn't a Solana wallet address.");
    if (Object.values(d.clippers).some((c) => c.id !== me.id && c.wallet === w)) throw new ClipError("wallet_taken", 409, "That wallet is already used by another clipper.");
    if (Object.values(d.payouts).some((p) => p.by === me.id && p.state === "sending")) throw new ClipError("payout_moving", 409, "A payout is on its way. Change the wallet once it has arrived.");
    if (me.wallet && me.wallet !== w) me.walletChangedAt = now();
    me.wallet = w;
    await db.save();
    return me_(me);
  }

  const estimate = (c) => (c.verified >= s.minViews ? Math.min(s.cap, (c.verified / 1000) * s.rate) : 0);
  const payable = (c) => !["void", "rejected"].includes(c.state);
  /** What the clipper sees. The bot signals themselves are not listed, so they can't be used as a checklist. */
  const viewClip = (c) => {
    const q = c.snaps.at(-1), prev = c.snaps.at(-2);
    return { id: c.id, url: c.url, text: c.text, series: c.series, seconds: c.seconds, at: c.at, week: c.week, state: c.state, reason: c.reason, views: q.v, gained: prev ? q.v - prev.v : 0, verified: c.verified, likes: q.l, reposts: q.r, replies: q.c, trend: c.snaps.map((x) => x.v), checkedAt: q.t, finalAt: c.at + s.holdDays * DAY, review: verdictOf(c.score) !== "clean", estimateUsd: payable(c) ? Math.round(estimate(c) * 100) / 100 : 0, paidUsd: c.payCents != null ? c.payCents / 100 : null };
  };
  const me_ = (c) => ({ id: c.id, x: c.x, wallet: c.wallet, admin: isAdmin(c), banned: Boolean(c.banned), joinedAt: c.joinedAt });
  function mine(me) {
    const clips = Object.values(d.clips).filter((c) => c.by === me.id).sort((a, b) => b.at - a.at).map(viewClip);
    const pays = Object.values(d.payouts).filter((p) => p.by === me.id).sort((a, b) => b.at - a.at).map(({ id, week, cents, state, sig, clips: n, at }) => ({ id, week, usd: cents / 100, state, sig, clips: n.length, at }));
    return { ...me_(me), clips, payouts: pays, leftThisWeek: Math.max(0, s.perWeek - Object.values(d.clips).filter((c) => c.by === me.id && c.week === weekOf(now()) && c.state !== "void").length) };
  }

  // ---- traction and the pot ----
  /** Traction per series: verified views weighted by how much people react; one clipper can make up at most 40%. */
  function traction(since = now() - 7 * DAY, until = Infinity) {
    const out = {};
    for (const c of series()) {
      const per = {};
      for (const x of Object.values(d.clips)) {
        if (x.series !== c.id || x.at < since || x.at >= until || !payable(x) || verdictOf(x.score) === "likely_bots") continue;
        const q = x.snaps.at(-1), rate = q.v ? (acts(q) / q.v) * 1000 : 0;
        per[x.by] = (per[x.by] ?? 0) + x.verified * Math.min(1.5, Math.max(0.5, rate / 20));
      }
      const all = Object.values(per), total = all.reduce((t, v) => t + v, 0);
      out[c.id] = Math.round(all.length > 2 ? all.reduce((t, v) => t + Math.min(v, total * 0.4), 0) : total);
    }
    return out;
  }
  function weekRow(w = weekOf(now())) {
    const row = d.weeks[w], fresh = row && !row.closed && w === weekOf(now()) ? series().filter((c) => !(c.id in row.shares)) : [];
    // A character that launches mid-week joins that week's split with an even share; the others keep their proportions.
    if (fresh.length) {
      const n = Object.keys(row.shares).length + fresh.length, even = 1 / n;
      for (const k of Object.keys(row.shares)) row.shares[k] *= 1 - even * fresh.length;
      for (const c of fresh) row.shares[c.id] = Object.keys(row.shares).length ? even : 1 / fresh.length;
    }
    return (d.weeks[w] ??= { shares: seriesShares(traction(Date.parse(`${w}T00:00:00Z`) - 7 * DAY, Date.parse(`${w}T00:00:00Z`))), fromSol: null, toSol: null, solUsd: null, closed: null });
  }
  function potOf(w) {
    const r = d.weeks[w];
    if (r?.closed) return r.closed.pot;
    const fromFees = r?.toSol != null && r.solUsd ? Math.max(0, r.toSol - r.fromSol) * r.solUsd * s.share : 0;
    const usd = s.weeklyUsd ?? fromFees;
    return Math.round(Math.min(usd, s.weeklyMax ?? Infinity) * 100) / 100;
  }
  async function trackFees() {
    const f = await fees().catch(() => null);
    if (!f || !Number.isFinite(f.earnedSol)) return;
    const r = weekRow(), before = Object.entries(d.weeks).filter(([, x]) => x !== r && x.toSol != null).map(([, x]) => x.toSol);
    // Totals only ever go up; a failed coin read must not shrink them.
    const seen = Math.max(f.earnedSol, r.toSol ?? 0, ...before);
    r.fromSol ??= before.length ? Math.max(...before) : seen;
    r.toSol = seen;
    if (f.solUsd) r.solUsd = f.solUsd;
  }
  /** How often a series gets new pieces, relative to normal: the traction leaders wait less, the others a little more. */
  function pace(id) {
    if (!isOpen() || env.CLIP_STEER === "0") return 1;
    const sh = weekRow().shares, n = Object.keys(sh).length;
    return sh[id] && n > 1 ? Math.min(1.5, Math.max(0.7, 1 / (sh[id] * n))) : 1;
  }

  // ---- watching ----
  const dueAt = (c) => c.at + CHECKS[c.check] * HOUR;
  let ticking = false;
  async function tick() {
    if (!ready.x || ticking || (db.current && !(await db.current()))) return 0;
    ticking = true;
    try {
      const due = Object.values(d.clips).filter((c) => c.state === "watching" && now() >= dueAt(c) && now() >= (c.retryAt ?? 0)).sort((a, b) => dueAt(a) - dueAt(b)).slice(0, 50);
      if (!due.length || spent() >= s.xDaily) return 0;
      const last = due.filter((c) => c.check === CHECKS.length - 1), rest = due.filter((c) => !last.includes(c));
      for (const [list, withUser] of [[rest, false], [last, true]]) {
        if (!list.length) continue;
        const got = await readPosts(list.map((c) => c.id), withUser);
        // Several posts all missing at once is X having a problem, not everyone deleting their clip.
        if (!got.size && list.length >= 3) { for (const c of list) c.retryAt = now() + HOUR; log.error("x_returned_nothing", list.length); continue; }
        for (const c of list) {
          const g = got.get(c.id), me = d.clippers[c.by];
          if (!g) {
            // One miss can be X having a bad minute; two in a row means the post is gone or hidden.
            c.missed = (c.missed ?? 0) + 1; c.retryAt = now() + HOUR;
            if (c.missed >= 2) stop(c, "The post was deleted or hidden before the 7 days were up.");
            continue;
          }
          c.missed = 0; c.retryAt = 0;
          c.snaps.push(snapshot(g.post, g.media, now()));
          if (g.user) { c.user = userFacts(g.user); if (g.user.protected) { stop(c, "Your X account was made private."); continue; } }
          const broken = judge({ ...g, clipper: me, series: tagged(), now: now(), s, first: false }).rules.find((r) => !r.ok);
          if (broken) { stop(c, broken.text); continue; }
          while (c.check < CHECKS.length && now() >= dueAt(c)) c.check++;
          rescore(c);
          if (c.check >= CHECKS.length) { c.state = "review"; note("final_count", { clip: c.id, views: c.snaps.at(-1).v, score: c.score }); }
        }
      }
      await db.save();
      return due.length;
    } finally { ticking = false; }
  }
  function stop(c, reason) { c.state = "void"; c.reason = reason; note("void", { clip: c.id, reason }); }

  // ---- the team ----
  function admin() {
    const by = (c) => ({ x: d.clippers[c.by]?.x, strikes: d.clippers[c.by]?.strikes ?? 0, banned: Boolean(d.clippers[c.by]?.banned) });
    const clips = Object.values(d.clips).sort((a, b) => b.at - a.at).slice(0, 400).map((c) => ({ ...viewClip(c), clipper: { id: c.by, ...by(c) }, score: c.score, verdict: verdictOf(c.score), flags: c.flags, user: c.user, note: c.note, twin: c.twin && d.clips[c.twin]?.url }));
    const weeks = Object.keys({ ...d.weeks, [weekOf(now())]: 1 }).sort().reverse().slice(0, 12).map((w) => {
      const own = Object.values(d.clips).filter((c) => c.week === w), left = own.filter((c) => c.state === "watching" || c.state === "review");
      return { week: w, pot: potOf(w), shares: d.weeks[w]?.shares ?? {}, clips: own.length, watching: left.filter((c) => c.state === "watching").length, toReview: left.filter((c) => c.state === "review").length, approved: own.filter((c) => c.state === "approved").length, closed: d.weeks[w]?.closed ?? null, canClose: !d.weeks[w]?.closed && now() >= weekEnd(w) && !left.length && own.some((c) => c.state === "approved") };
    });
    const payouts = Object.values(d.payouts).sort((a, b) => b.at - a.at).slice(0, 200).map((p) => ({ ...p, usd: p.cents / 100, clipper: d.clippers[p.by]?.x, wallet: p.wallet ?? d.clippers[p.by]?.wallet, walletChangedAt: d.clippers[p.by]?.walletChangedAt }));
    return { ready, open: isOpen(), settings: s, clips, weeks, payouts, traction: traction(), pace: Object.fromEntries(series().map((c) => [c.id, pace(c.id)])), xSpend: { today: spent(), cap: s.xDaily }, clippers: Object.values(d.clippers).length, log: d.log.slice(0, 40) };
  }
  async function review(who, id, decision, text) {
    const c = d.clips[id];
    if (!c) throw new ClipError("not_found", 404, "No such clip.");
    if (d.weeks[c.week]?.closed) throw new ClipError("week_closed", 409, "That week is already closed.");
    if (decision === "reject") {
      if (!["watching", "review", "approved"].includes(c.state)) throw new ClipError("not_reviewable", 409, "That clip is already out.");
      c.state = "rejected"; c.reason = String(text || "The views didn't pass our checks.").slice(0, 200);
      const me = d.clippers[c.by]; me.strikes = (me.strikes ?? 0) + 1;
      if (me.strikes >= 3) me.banned = true;
    } else if (decision === "approve") {
      if (c.state !== "review") throw new ClipError("not_ready", 409, "A clip can be approved after its 7-day count.");
      c.state = "approved"; delete c.reason;
    } else throw new ClipError("bad_decision");
    c.note = String(text ?? "").slice(0, 200) || undefined;
    note(decision, { clip: id, by: who.x.username });
    await db.save();
    return admin();
  }
  async function ban(who, id, banned) {
    const c = d.clippers[id];
    if (!c) throw new ClipError("not_found", 404, "No such clipper.");
    c.banned = Boolean(banned); if (!banned) c.strikes = 0;
    note(banned ? "banned" : "unbanned", { clipper: c.x.username, by: who.x.username });
    await db.save();
    return admin();
  }
  async function closeWeek(who, w) {
    if (!/^\d{4}-\d\d-\d\d$/.test(String(w)) || d.weeks[w]?.closed) throw new ClipError("week_closed", 409, "That week is already closed.");
    if (now() < weekEnd(w)) throw new ClipError("week_running", 409, "That week isn't over yet.");
    const own = Object.values(d.clips).filter((c) => c.week === w);
    if (own.some((c) => c.state === "watching" || c.state === "review")) throw new ClipError("clips_left", 409, "Every clip from that week has to be counted and reviewed first.");
    const good = own.filter((c) => c.state === "approved" && estimate(c) > 0).map((c) => ({ id: c.id, by: c.by, series: c.series, cents: Math.round(estimate(c) * 100) }));
    const pot = potOf(w), paid = splitPot(Math.round(pot * 100), weekRow(w).shares, good), per = {};
    for (const c of paid) { d.clips[c.id].payCents = c.pay; if (c.pay > 0) (per[c.by] ??= []).push(c); }
    for (const c of own) c.payCents ??= 0;
    for (const [by, list] of Object.entries(per)) { const id = randomUUID(); d.payouts[id] = { id, by, week: w, cents: list.reduce((t, c) => t + c.pay, 0), clips: list.map((c) => c.id), state: "due", at: now() }; }
    weekRow(w).closed = { at: now(), pot, paidUsd: paid.reduce((t, c) => t + c.pay, 0) / 100, wantedUsd: good.reduce((t, c) => t + c.cents, 0) / 100 };
    note("week_closed", { week: w, by: who.x.username, pot });
    await db.save();
    return admin();
  }
  /** An unsigned USDC transfer from the owner's wallet to the clipper. The owner sees and signs it in their wallet. */
  async function preparePay(who, id, payer, again = false) {
    const p = d.payouts[id];
    if (!p) throw new ClipError("not_found", 404, "No such payout.");
    if (!chain) throw new ClipError("payouts_offline", 503, "Payouts need SOLANA_RPC_URL.");
    if (p.state === "paid" || p.sig) throw new ClipError("already_sent", 409, "This payout was already sent.");
    if (p.state === "sending" && !again) throw new ClipError("maybe_sent", 409, "A payment for this was already opened. Check your wallet's history before sending it again.");
    const c = d.clippers[p.by];
    if (!c?.wallet) throw new ClipError("no_wallet", 409, "This clipper hasn't added a wallet.");
    if (c.banned) throw new ClipError("banned", 409, "This clipper is banned.");
    if (c.walletChangedAt && now() - c.walletChangedAt < DAY) throw new ClipError("wallet_new", 409, "They changed their wallet in the last 24 hours. Wait a day in case the account was taken over.");
    if (payer === c.wallet) throw new ClipError("same_wallet", 400, "That's the clipper's own wallet.");
    const transaction = await buildDeposit({ conn: chain, wallet: payer, treasury: c.wallet, micro: p.cents * 10_000 });
    Object.assign(p, { state: "sending", payer, wallet: c.wallet, openedAt: now() });
    await db.save(); // before the owner can sign, so a crash can't forget a payment that may go out
    return { transaction, usd: p.cents / 100, wallet: c.wallet };
  }
  async function confirmPay(who, id, signature) {
    const p = d.payouts[id], sig = signature || p?.sig;
    if (!p) throw new ClipError("not_found", 404, "No such payout.");
    if (p.state === "paid") return admin();
    if (p.state !== "sending" || !/^[1-9A-HJ-NP-Za-km-z]{64,90}$/.test(String(sig))) throw new ClipError("bad_signature", 400, "That isn't a payment signature.");
    if (Object.values(d.payouts).some((x) => x.id !== id && x.sig === sig)) throw new ClipError("sig_used", 409, "That payment already covers another payout.");
    let tx = null;
    for (let i = 0; i < 8 && !tx; i++) { tx = await chain.getTransaction(sig, { commitment: "confirmed", maxSupportedTransactionVersion: 0 }).catch(() => null); if (!tx) await new Promise((r) => setTimeout(r, i ? 1500 : 10)); }
    if (!tx) { p.sig = sig; await db.save(); throw new ClipError("not_landed", 202, "The payment hasn't shown up on Solana yet. Press check again in a minute."); }
    if (depositAmount(tx, { wallet: p.payer, treasury: p.wallet }) < p.cents * 10_000) { delete p.sig; await db.save(); throw new ClipError("wrong_payment", 409, tx.meta?.err ? "That payment failed on chain, so nothing was sent." : "That payment doesn't match this payout."); }
    Object.assign(p, { state: "paid", sig, paidAt: now() });
    note("paid", { payout: id, usd: p.cents / 100, to: d.clippers[p.by].x.username, by: who.x.username });
    await db.save();
    return admin();
  }

  function program() {
    const w = weekOf(now()), sh = weekRow(w).shares, score = traction();
    const list = Object.values(d.clips).filter((c) => payable(c) && verdictOf(c.score) !== "likely_bots");
    return {
      open: isOpen(), early: isEarly() || undefined, earlyClips: isEarly() ? earlyLinks().length : undefined, privyAppId: ready.signIn ? appId : null, handle: s.handle, rate: s.rate, cap: s.cap, minViews: s.minViews, holdDays: s.holdDays, perWeek: s.perWeek, minSeconds: s.minSeconds, maxSeconds: s.maxSeconds, minAgeDays: s.minAgeDays, minFollowers: s.minFollowers, feeShare: s.weeklyUsd == null ? s.share : null,
      rules: isEarly() ? earlyRules(s) : rulesText(s), week: { start: w, ends: weekEnd(w), pot: potOf(w) },
      series: tagged().map((c) => ({ ...c, share: sh[c.id] ?? 0, score: score[c.id] ?? 0, clips: list.filter((x) => x.series === c.id).length, views: list.filter((x) => x.series === c.id).reduce((t, x) => t + x.verified, 0) })),
      paidUsd: Object.values(d.payouts).filter((p) => p.state === "paid").reduce((t, p) => t + p.cents, 0) / 100,
      sources: sources(),
    };
  }
  function start() {
    if (!ready.x && !ready.signIn) return;
    setInterval(() => tick().catch((e) => log.error("clips_tick", e instanceof Error ? e.message : e)), 5 * 60_000).unref();
    const f = () => trackFees().then(() => db.save()).catch((e) => log.error("clips_fees", e instanceof Error ? e.message : e));
    setTimeout(f, 60_000).unref(); setInterval(f, HOUR).unref();
  }
  return { program, session, signOut, auth, mine, submit, setWallet, admin, review, ban, closeWeek, preparePay, confirmPay, tick, trackFees, traction, pace, potOf, start, earlyOf, saveEarly, earlyLinks, get open() { return isOpen(); }, get early() { return isEarly(); }, canOpen, ready };
}
