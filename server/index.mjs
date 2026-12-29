// Yume service. Public: site state, launch prepare/confirm, token metadata.
// Admin (Bearer ADMIN_TOKEN): start a scene by hand, or tick the autoposter.
//
//   GET  /health
//   GET  /v1/state                     config + launched characters + posts
//   POST /v1/preview                   { look, world? } -> three key-art options, one per style
//   GET  /v1/preview/:id
//   POST /v1/launch/prepare            { owner, name, ticker, previewId, direction, kanji?, world?, bio? } | { owner, launchId }
//   POST /v1/launch/confirm            { launchId }
//   GET  /m/:id.json  (token metadata; /v1/token-metadata/:id.json also works)
//   GET  /v1/scenes, /v1/scenes/:id
//   POST /v1/scenes                    admin
//   POST /v1/story/tick  { id? }             admin

import { pausedUntil } from "./pause.mjs";
import { createServer } from "node:http";
import { Readable } from "node:stream";
import { timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { checkKey, HiggsfieldError } from "./higgsfield.mjs";
import { createPfp } from "./pfp.mjs";
import { createCoinStats } from "./coin.mjs";
import { anyCharacter, applySlate, archived } from "./slate.mjs";
import { createStats, publicStats } from "./stats.mjs";

let hfKey = { ok: null, reason: "not_checked" };
import { CAST, createPipeline } from "./pipeline.mjs";
import { createAutoClaim } from "./claim.mjs";
import { chainReader, confirmLaunch, LaunchError, loadLaunchConfig, prepareLaunch, PRESET, reclaimVanity, tokenMetadata } from "./launch.mjs";
import { createVanity } from "./vanity.mjs";
import { createLedger } from "./spend.mjs";
import { createStory, PLAN_VERSION } from "./story.mjs";
import { createPreviews } from "./preview.mjs";
import { createTeam } from "./team.mjs";
import { connect, rpcStatus } from "./rpc.mjs";
import { createStore } from "./store.mjs";
import { createStudio, createStudioStore, StudioError, streamFile } from "./studio.mjs";
import { loadEpisodes, withEpisodes } from "./episodes.mjs";
import { createFinisher, onAir, stillFrame } from "./finish.mjs";
import { createMedia } from "./media.mjs";
import { createMirror } from "./mirror.mjs";
import { applyCanon, MASTERMIND, RETIRED_POSTS } from "./canon.mjs";
import { debutPost } from "./debut.mjs";
import { createSwitches, ownerWallets } from "./owner.mjs";
import { createShare, door, dress, tags } from "./share.mjs";
import { createFans, createFanStore, FanError } from "./fans.mjs";
import { ClipError, createClips, createClipStore } from "./clips.mjs";

const env = process.env;
const store = await createStore(env);
const switches = createSwitches({ store, env });
const slate = applySlate(store, { env });
if (slate || !store.meta.slated) { store.meta.slated = true; await store.save(); console.log(JSON.stringify({ event: "clean_slate", ...slate })); }
const canonSet = applyCanon(store);
if (canonSet) { await store.save(); console.log(JSON.stringify({ event: "canon_set", id: MASTERMIND })); }
// LAUNCH_DISABLED=1 turns launches off (used by the private studio preview).
const launch = env.LAUNCH_DISABLED === "1" ? { missing: ["LAUNCH_DISABLED"] } : loadLaunchConfig(env);
const chain = launch.config ? chainReader(launch.config) : null;
// Vanity mint addresses for launches: a background thread keeps a few ready.
const vanity = launch.config ? createVanity({ store, env }) : null;
if (vanity) {
  vanity.start();
  console.log(JSON.stringify({ event: "vanity_ready", ...vanity.status() }));
  setInterval(() => reclaimVanity({ store, chain, vanity }).catch((e) => console.warn("vanity_reclaim_failed", e?.message)), 5 * 60_000).unref();
}

const publish = (posts) => {
  store.posts.unshift(...posts);
  // Room for 400. The story itself (videos and numbered beats) outlives the small talk between episodes.
  for (let i = store.posts.length - 1; store.posts.length > 400 && i >= 60; i--) if (!store.posts[i].beat && !store.posts[i].video && !store.posts[i].debut && !store.posts[i].season) store.posts.splice(i, 1);
  store.posts.length = Math.min(store.posts.length, 400);
};

/** A new character's first post, once: at launch, or when their first art arrives if they launched without any. */
function debut(c) {
  if (c.debuted) return;
  const p = debutPost(c);
  if (!p) return;
  c.debuted = true;
  publish([p]);
  console.log(JSON.stringify({ event: "debut_post", id: c.id }));
}

/** A finished piece becomes a post, and moves its character's story on. A new character's first piece also gives them their key art. */
async function onSceneChange(scene) {
  const c = scene.keyArtUrl ? store.characters.get(scene.people[0].id) : null;
  if (c && !c.keyArtUrl) { c.keyArtUrl = scene.keyArtUrl; debut(c); }
  if (scene.state === "failed" && !scene.reported) { scene.reported = true; console.warn(JSON.stringify({ event: "piece_failed", id: scene.id, subject: scene.meta?.subject, beat: scene.meta?.beat, error: String(scene.error ?? "").slice(0, 300) })); }
  publish(finisher.mark(story.settle(scene)));
  // A clip made again from its own script takes the old one's place in the same post.
  if (scene.state === "done" && scene.meta?.remake && !scene.meta.placed && scene.videoUrl) {
    const p = store.posts.find((x) => x.id === scene.meta.remake);
    scene.meta.placed = true;
    if (p) { scene.meta.was = { video: p.video, poster: p.poster }; Object.assign(p, { video: scene.videoUrl, manga: scene.mangaUrl, poster: store.characters.get(p.charId)?.story?.forms?.at(-1) ?? p.poster, lines: scene.meta.lines, shots: scene.meta.shots }); if (p.finish) { p.finish = { title: p.finish.title, foe: p.finish.foe, ...seasonCard(p) }; finisher.mark([p]); scene.meta.titled = true; } }
    console.log(JSON.stringify({ event: "clip_remade", post: scene.meta.remake, found: Boolean(p) }));
  }
  if (scene.state === "failed" && scene.meta?.remake) console.log(JSON.stringify({ event: "clip_remake_failed", post: scene.meta.remake, error: scene.error }));
  // Pieces ordered by hand (the admin endpoint) carry a caption but no story.
  if (scene.state === "done" && scene.meta?.caption && !scene.meta.subject && !scene.meta.posted) {
    scene.meta.posted = true;
    const [lead, ...feat] = scene.people.map((p) => p.id);
    publish([{ id: scene.id, charId: lead, at: new Date().toISOString(), text: scene.meta.caption, feat,
      ...(scene.kind === "scene" ? { length: `0:${String(scene.seconds).padStart(2, "0")}`, poster: scene.people[0].keyArtUrl ?? scene.mangaUrl, manga: scene.mangaUrl, video: scene.videoUrl } : { image: scene.imageUrl ?? scene.mangaUrl }) }]);
  }
  await store.save();
}
// Every paid call (Higgsfield jobs, Claude writer calls) is written to the spend ledger as it is made.
const ledger = createLedger({ store, env });
const pipeline = createPipeline({ env, scenes: store.scenes, onChange: onSceneChange, ledger, current: store.current });
const story = createStory({ store, pipeline, env, ledger, voted: (id, season) => fans.winner(id, season) });
const previews = createPreviews({ env, previews: store.previews, onChange: () => store.save(), ledger });
const site = pipeline.settings.site;
const apiOrigin = (process.env.PUBLIC_API_URL || "").replace(/\/$/, "");
const pfp = createPfp();
const coins = createCoinStats({ rpcUrl: launch.config?.rpcUrl });
// Yume Studio: pay-per-shot anime director, at /studio on the site.
const studioDb = await createStudioStore(env, null, store.current);
let ffmpegPath = null;
try { ffmpegPath = (await import("ffmpeg-static")).default; } catch { /* exports stay off without ffmpeg */ }
// Showdowns and long episodes get the logo, a title card and English subtitles before they air.
const mediaStore = await createMedia({ env, origin: apiOrigin }).catch((e) => { console.error("media_store_off", e instanceof Error ? e.message : e); return null; });
const finisher = createFinisher({
  store, ffmpeg: ffmpegPath, env, media: apiOrigin ? mediaStore : null,
  nameOf: (id) => store.characters.get(id)?.name ?? CAST[id]?.name ?? id,
  tickerOf: (id) => store.characters.get(id)?.ticker,
});
/** A finale's title and rival, from the season it closed. */
function seasonCard(p) {
  const plan = p.beat === "showdown" && !p.grand ? store.characters.get(p.charId)?.story?.plans?.[Math.floor((p.ep - 1) / 8)] : null;
  return plan ? { ...(plan.title ? { title: plan.title } : {}), ...(plan.antagonist?.name ? { foe: plan.antagonist.name } : {}) } : {};
}
// A finale remade before its title was kept: put the season's title back on its card.
for (const s of store.scenes.values()) {
  const p = s.meta?.remake && s.meta.placed && !s.meta.titled ? store.posts.find((x) => x.id === s.meta.remake) : null;
  if (!p?.finish) continue;
  s.meta.titled = true;
  p.finish = { ...p.finish, ...seasonCard(p), state: p.finish.state === "pending" ? "pending" : "redo", tries: 0 };
}
finisher.start();
// The art service deletes its files after a week: keep our own copy of everything and point the data at it.
const mirror = createMirror({ store, media: apiOrigin && mediaStore && store.durable ? mediaStore : null, env, busy: () => finisher.busy(), still: ffmpegPath ? (src, out) => stillFrame(ffmpegPath, src, out) : null,
  // Studio shots and frames too: people paid for them.
  extra: { roots: () => [studioDb.data.shots, studioDb.data.scenes], save: () => studioDb.save() } });
setTimeout(() => mirror.start(), 20_000).unref();
setInterval(() => mediaStore?.prune(mirror.inUse()).catch((e) => console.warn("media_prune", e?.message)), 6 * 3600_000).unref();
const studioRpc = env.SOLANA_RPC_URL || (env.HELIUS_API_KEY ? `https://mainnet.helius-rpc.com/?api-key=${env.HELIUS_API_KEY}` : "");
const studioChain = studioRpc ? connect(studioRpc) : null;
/** Characters a studio shot can cast: the example cast and every launched character with key art. */
function studioCast() {
  const ex = Object.entries(CAST).map(([id, c]) => ({ id, name: c.name, look: c.look, keyArtUrl: `${site}/cast/${id}.jpg`, avatar: `${site}/cast/${id}-avatar.jpg`, kind: "original" }));
  const live = [...store.characters.values()].filter((c) => c.keyArtUrl).map((c) => ({ id: c.id, name: c.name, look: c.look, keyArtUrl: c.keyArtUrl, avatar: apiOrigin ? `${apiOrigin}/pfp/${c.id}.png` : c.keyArtUrl, kind: "launched", ticker: c.ticker }));
  return [...live, ...ex];
}
/** Open for new orders. Once it has been open, closing it only pauses orders: people keep their account, shots and films. */
const studioOpen = () => env.STUDIO_OPEN === "1";
const studioState = () => (studioOpen() ? "open" : store.meta.studioOpened ? "paused" : undefined);
if (studioOpen() && !store.meta.studioOpened) store.meta.studioOpened = true;
const studio = createStudio({ env, db: studioDb, isOpen: studioOpen, media: apiOrigin && store.durable ? mediaStore : null, busy: () => finisher.busy(), chain: studioChain, ffmpeg: ffmpegPath, castLookup: (id) => studioCast().find((c) => c.id === id) });
const team = createTeam();
const owner = createTeam({ wallets: ownerWallets(env), what: "open the control room" });
const bearer = (req) => (req.headers.authorization || "").replace(/^Bearer /, "");
const stats = createStats({ store, pipeline, characters: () => [...store.characters.values()], rpcUrl: launch.config?.rpcUrl, coins, env, ledger });
// Auto-claim: sends each coin's creator fees from its Pump vault to the treasury (permissionless; CLAIM_PAYER_KEY only pays the network fee).
const autoclaim = createAutoClaim({ store, coins: () => [...store.characters.values(), ...archived(store)], env, rpcUrl: launch.config?.rpcUrl || studioRpc });
autoclaim.start();
// Clippers: people cut their own clips, post them on X and are paid for real views. Closed until CLIPS_OPEN=1.
const CLIP_BASE = ["showdown", "episode"];
const clips = createClips({
  env, db: await createClipStore(env, null, store.current), chain: studioChain,
  series: () => [...store.characters.values()].filter((c) => c.mint).map((c) => ({ id: c.id, name: c.name })),
  // Only whole episodes and showdowns, never the short scenes: cutting is the clipper's job.
  sources: () => visible(withEpisodes(airing(), episodes)).filter((p) => p.video && (p.grand || CLIP_BASE.includes(p.beat))).slice(0, 40)
    .map((p) => {
      // `clean` is the picture alone: no intro, no burned-in subtitles. Subtitles come as timed text, so they fit any shape.
      const f = store.posts.find((x) => x.id === p.id)?.finish, clean = f?.state === "done" && f.cues ? f.raw : p.clean ?? (p.intro || p.subs ? undefined : p.video), cues = f?.cues ?? p.cues ?? [];
      const burnt = p.intro ? p.intro + (p.grand || p.beat === "episode" ? 3.6 : 2.6) : 0;
      return { id: p.id, charId: p.charId, feat: p.feat ?? [], at: p.at, title: p.title ?? null, kind: p.grand ? "Grand showdown" : p.beat === "episode" ? "Episode" : "Showdown", ep: p.ep, length: (clean && (p.cleanLength ?? shorter(p.length, burnt))) || p.length, poster: p.poster, full: p.video, video: (clean && f?.kit?.clean) || (clean ?? p.video), edit: (clean && f?.kit?.edit) || p.edit, strip: (clean && f?.kit?.strip) || p.strip, clean: Boolean(clean), start: clean ? 0 : burnt, cues: clean ? cues : [] };
    }),
  fees: async () => (await stats.get()).fees,
});
story.setPace?.(clips.pace);
clips.start();
const visitor = (req) => String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
// ALLOWED_ORIGIN may list several origins, comma separated (the custom domain and the onrender one).
const origins = (env.ALLOWED_ORIGIN || site).split(",").map((o) => o.trim().replace(/\/$/, "")).filter(Boolean);
const origin = origins[0];

/** Launched characters can appear in scenes by id too. */
const castEntry = (id) => {
  const c = store.characters.get(id);
  return c ? { id: c.id, name: c.name, look: c.look, keyArtUrl: c.keyArtUrl, world: c.world, direction: c.direction } : id;
};
const episodes = loadEpisodes();

/** Posts taken down by hand: HIDDEN_POSTS is a comma-separated list of post ids. Replies to a hidden post go with it. */
const hidden = new Set([...RETIRED_POSTS, ...(env.HIDDEN_POSTS ?? "").split(",").map((s) => s.trim()).filter(Boolean)]);
// An entry may be a full id or its first 8+ characters.
const isHidden = (id) => !!id && [...hidden].some((h) => h.length >= 8 && id.startsWith(h));
const visible = (posts) => (hidden.size ? posts.filter((p) => !isHidden(p.id) && !isHidden(p.replyTo)) : posts);

const shorter = (len, by) => { const m = by && String(len ?? "").match(/^(\d+):(\d+)$/); if (!m) return len; const s = Math.max(1, Math.round(m[1] * 60 + Number(m[2]) - by)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
/** A clear file name for a downloaded video: yumori-kurayami-the-last-toll.mp4, or yumori-baek-ryu-training-ep-78.mp4. */
const slug = (v) => String(v ?? "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
function fileName(p, clean) {
  const c = store.characters.get(p.charId)?.name ?? CAST[p.charId]?.name ?? p.charId;
  return `${["yume", slug(c), slug(p.title?.en) || [slug(p.beat), p.ep && `ep-${p.ep}`].filter(Boolean).join("-") || p.id.slice(0, 8), clean && "clean"].filter(Boolean).join("-")}.mp4`;
}
/** GET /download/<post id>.mp4 (?clean=1 for the version without the intro and subtitles). */
async function download(id, clean, req, res) {
  const p = visible(airing()).some((x) => x.id === id) && store.posts.find((x) => x.id === id);
  const url = p ? (clean ? p.finish?.kit?.clean ?? p.finish?.raw : p.video) : undefined, ours = url?.match(/\/media\/([A-Za-z0-9_-]{1,80}\.mp4)/)?.[1];
  if (!url) return false;
  if (ours && mediaStore) return mediaStore.serve(ours, req, res, fileName(p, clean));
  // Not copied to our store yet: pass it through so it still arrives with a proper name.
  if (!/^https:\/\/[a-z0-9-]+\.cloudfront\.net\//.test(url)) return false;
  const up = await fetch(url, { signal: AbortSignal.timeout(180_000) });
  if (!up.ok) { await up.body?.cancel(); return false; }
  res.writeHead(200, { "content-type": "video/mp4", "content-disposition": `attachment; filename="${fileName(p, clean)}"`, ...(up.headers.get("content-length") ? { "content-length": up.headers.get("content-length") } : {}) });
  if (req.method === "HEAD") { await up.body?.cancel(); res.end(); return true; }
  const s = Readable.fromWeb(up.body); s.on("error", () => res.destroy()); res.on("close", () => s.destroy()); s.pipe(res);
  return true;
}

/** Posts ready to be seen: a showdown whose finished cut is still being made waits backstage, with its replies. */
function airing() {
  const held = new Set(store.posts.filter((p) => !onAir(p)).map((p) => p.id));
  return store.posts.filter((p) => !held.has(p.id) && !held.has(p.replyTo)).map(({ finish, ...p }) => p);
}

// Follows, votes and alerts, kept with the viewer's wallet.
const fans = createFans({
  db: await createFanStore(env, null, store.current), chain: studioChain, ballots: () => story.grands(), posts: () => visible(withEpisodes(airing(), episodes)),
  character: (id) => store.characters.get(id) ?? (Object.hasOwn(CAST, id) ? CAST[id] : null), site: homeOf(), origin: apiOrigin,
});
fans.start();

/** The site's address people know: the custom domain when there is one. */
function homeOf() { return origins.find((o) => !/\.onrender\.com$/.test(o)) ?? origin; }
const nameOf = (id) => store.characters.get(id)?.name ?? CAST[id]?.name ?? id;
/** Every picture a post can be shown by, best first. */
const share = createShare({ load: async (p) => {
  const c = store.characters.get(p.charId), up = p.replyTo ? store.posts.find((x) => x.id === p.replyTo) : null;
  for (const u of [p.poster, p.image, p.manga, up?.poster, up?.image, c?.keyArtUrl, CAST[p.charId] && `/cast/${p.charId}.jpg`].filter(Boolean)) {
    const ours = u.match(/\/media\/([A-Za-z0-9_-]{1,80}\.jpg)/)?.[1], f = ours && mediaStore ? await mediaStore.local(ours).catch(() => null) : null;
    if (f) return readFile(f.path);
    const r = await fetch(u.startsWith("/") ? homeOf() + u : u, { signal: AbortSignal.timeout(20_000) }).catch(() => null);
    if (r?.ok) return Buffer.from(await r.arrayBuffer());
  }
  return null;
} });
const findPost = (id) => visible(withEpisodes(airing(), episodes)).find((p) => p.id === id);
/** The site's own page, for links on the site's address (they reach us through a rewrite rule there). Kept a minute. */
let shell = { at: 0, html: "" };
async function shellPage() {
  if (Date.now() - shell.at > 60_000) {
    const html = await fetch(`${homeOf()}/index.html`, { signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.text() : "")).catch(() => "");
    shell = { at: Date.now(), html: /id="root"/.test(html) ? html : shell.html };
  }
  return shell.html;
}
/** Whether post links on the site's own address already carry their picture. Looked up now and then; until they do, shared links use ours. */
let siteLinks = false;
async function checkSiteLinks() {
  const p = store.posts.find((x) => x.video);
  if (!p || !apiOrigin) return;
  siteLinks = await fetch(`${homeOf()}/p/${p.id}`, { signal: AbortSignal.timeout(10_000) }).then(async (r) => r.ok && /name="yumori-post"/.test(await r.text())).catch(() => false);
}
setTimeout(checkSiteLinks, 8000).unref();
setInterval(checkSiteLinks, 10 * 60_000).unref();

/** A character by handle, including one they used to have. */
const byHandle = (id) => anyCharacter(store, id) ?? anyCharacter(store, store.meta.aliases?.[id]);

function state() {
  return {
    config: {
      launch: launch.config
        ? { live: true, quote: "SOL", treasury: launch.config.treasury, treasurySharePct: PRESET.treasuryShareBps / 100, maxDevBuySol: PRESET.maxDevBuySol, vanity: vanity?.enabled ? vanity.suffix : undefined }
        : { live: false, missing: launch.missing },
      scenes: pipeline.configured,
      durable: store.durable,
      clips: clips.open || clips.early,
      studio: studioState(),
      // Where a shared post's link should point so it shows its own picture.
      postLinks: siteLinks || !apiOrigin ? undefined : `${apiOrigin}/p/`,
    },
    characters: [...store.characters.values()].map(({ id, name, kanji, tint, ticker, world, bio, mint, keyArtUrl, launchedAt }) => ({ id, name, kanji, tint, ticker, world, bio, mint, keyArtUrl, avatarUrl: keyArtUrl && apiOrigin ? `${apiOrigin}/pfp/${id}.png` : undefined, launchedAt })),
    aliases: store.meta.aliases,
    arcs: story.arcs(),
    posts: visible(withEpisodes(airing(), episodes)),
  };
}

/** Everything the control page shows: each part, whether it is on, what it still needs, and today's numbers. */
function control() {
  const r = studio.ready, c = clips.ready, key = hfKey.ok !== false;
  const chk = (label, ok, fix, must = true) => ({ label, ok: Boolean(ok), fix, must });
  return {
    parts: [
      { id: "studio", on: studioOpen(), checks: [
        chk("Rendering", r.render && key, "the render service key is missing or refused (HF_API_KEY_ID and HF_API_KEY_SECRET in Render)"),
        chk("Taking payments", r.deposits, "payments need TREASURY_WALLET and the Solana connection"),
        chk("Saving accounts", r.saved, "accounts need the database (DATABASE_URL)"),
        chk("Joining films", r.films, "films need ffmpeg", false),
        chk("Keeping videos", mirror.enabled, "videos would be lost after a week without the media store"),
        chk("Render account has funds", !studio.report().paused, "top up the render account; orders are on hold until then", false),
      ] },
      { id: "clips", on: clips.open || clips.early, early: clips.early || undefined, checks: [
        chk("Sign in with X", c.signIn, "to count views, add PRIVY_APP_ID and PRIVY_APP_SECRET in Render", false),
        chk("Reading X posts", c.x, "to count views, add X_BEARER_TOKEN in Render", false),
        chk("Saving clips", c.saved, "clips need the database (DATABASE_URL)"),
        chk("Paying clippers", c.payouts, "payouts need the Solana connection", false),
      ] },
      { id: "posting", on: !pausedUntil(env), checks: [
        chk("Rendering", pipeline.configured && key, "the render service key is missing or refused"),
        chk("Story writer", env.ANTHROPIC_API_KEY, "stories need ANTHROPIC_API_KEY"),
      ] },
    ],
    studio: studio.report(), clips: { early: clips.earlyLinks().length, earlyLinks: clips.earlyLinks().slice(0, 50), toReview: clips.admin().clips.filter((x) => x.state === "review").length, counting: clips.admin().clips.filter((x) => x.state === "watching").length, toPayUsd: clips.admin().payouts.filter((x) => x.state !== "paid").reduce((t, x) => t + x.usd, 0) },
  };
}

function isAdmin(req) {
  const want = env.ADMIN_TOKEN;
  const got = (req.headers.authorization || "").replace(/^Bearer /, "");
  if (!want || want.length < 24 || got.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

const cors = { "access-control-allow-origin": origin, "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "GET, POST, OPTIONS", vary: "Origin" };
function send(res, code, body, extra = {}) {
  const asked = res.req?.headers.origin;
  res.writeHead(code, { "content-type": "application/json", ...cors, ...(origins.includes(asked) ? { "access-control-allow-origin": asked } : {}), ...extra });
  res.end(JSON.stringify(body));
}

async function readBody(req, limit = 16_384) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new LaunchError("too_large", 413);
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  } catch {
    throw new LaunchError("bad_json", 400);
  }
}

const HF_STATUS = { paused: 503, not_configured: 503, daily_cap: 429, slow_down: 429, bad_cast: 400, bad_look: 400 };

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    const path = url.pathname;
    if (req.method === "OPTIONS") {
      const asked = req.headers.origin;
      res.writeHead(204, { ...cors, ...(origins.includes(asked) ? { "access-control-allow-origin": asked } : {}) });
      return res.end();
    }
    // YUME 1.0 answers once it has been opened (STUDIO_OPEN=1, or the switch on the control page).
    if (path.startsWith("/v1/studio/") && !studioState()) return send(res, 503, { error: "studio_coming_soon", detail: "YUME 1.0 is coming soon" });
    if (req.method === "POST" && /^\/v1\/(studio|clips|owner|fans)\//.test(path)) {
      if (!studioOpen() && /^\/v1\/studio\/(shots|refs|deposit\/prepare|holder\/claim)$/.test(path)) return send(res, 503, { error: "studio_paused", detail: "The studio is taking a short break. Your credit, shots and films are safe." });
      // During a deploy two copies run side by side for a minute. The older one must not take anything in: the new one would never hear of it.
      if (!(await store.current())) return send(res, 503, { error: "updating", detail: "We're updating the site. Try again in a minute; nothing was charged." });
    }
    const film = (req.method === "GET" || req.method === "HEAD") && path.match(/^\/media\/([A-Za-z0-9_-]{1,80}\.(?:mp4|jpg))$/);
    if (film) {
      if (mediaStore && (await mediaStore.serve(film[1], req, res))) return;
      return send(res, 404, { error: "not_found" });
    }
    const dl = (req.method === "GET" || req.method === "HEAD") && path.match(/^\/download\/([A-Za-z0-9_-]{1,80})\.mp4$/);
    if (dl) return (await download(dl[1], url.searchParams.get("clean") === "1", req, res)) || send(res, 404, { error: "not_found" });
    const pic = (req.method === "GET" || req.method === "HEAD") && path.match(/^\/share\/([A-Za-z0-9_-]{1,80})\.jpg$/);
    if (pic) {
      const p = findPost(pic[1]);
      const jpg = p && (await share.picture(p, nameOf(p.charId)).catch((e) => { console.error("share_failed", p.id, e instanceof Error ? e.message : e); return null; }));
      if (!jpg) { res.writeHead(302, { location: `${homeOf()}/brand/share.jpg`, "cache-control": "public, max-age=300" }); return res.end(); }
      res.writeHead(200, { "content-type": "image/jpeg", "content-length": jpg.length, "cache-control": "public, max-age=86400", "access-control-allow-origin": "*" });
      return res.end(req.method === "HEAD" ? undefined : jpg);
    }
    const page = (req.method === "GET" || req.method === "HEAD") && path.match(/^\/p\/([A-Za-z0-9_-]{1,80})$/);
    if (page) {
      const p = findPost(page[1]), to = `${homeOf()}/p/${page[1]}`, name = p && nameOf(p.charId);
      const head = p ? tags(p, name, `${apiOrigin}/share/${p.id}.jpg`) : "<title>Yume</title>";
      const html = await shellPage();
      // On our own address the page moves on to the site; through the site's address it simply is the site.
      const body = html ? dress(html, `${head}\n    <script>if(location.origin!==${JSON.stringify(homeOf())}&&location.host===${JSON.stringify(apiOrigin.replace(/^https?:\/\//, ""))})location.replace(${JSON.stringify(to)})</script>`) : door(head, to);
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=60" });
      return res.end(req.method === "HEAD" ? undefined : body);
    }
    if (req.method === "GET") {
      if (path === "/v1/votes") return send(res, 200, fans.list(), { "cache-control": "public, max-age=10" });
      if (path === "/v1/fans/me") return send(res, 200, fans.me(fans.auth(bearer(req))), { "cache-control": "no-store" });
      if (path === "/health") return send(res, 200, { ok: true, launch: Boolean(launch.config), scenes: pipeline.configured, renderKey: hfKey.ok === null ? "not_checked" : hfKey.ok ? "accepted" : hfKey.reason, durable: store.durable, pausedUntil: pausedUntil(env)?.toISOString() ?? null, solana: rpcStatus(launch.config?.rpcUrl), finisher: finisher.status(), backup: mirror.status(), clips: { open: clips.open, ...clips.ready }, autoclaim: autoclaim.status() });
      if (path === "/v1/state") return send(res, 200, state(), { "cache-control": "public, max-age=15" });
      if (path === "/v1/scenes") return send(res, 200, { scenes: isAdmin(req) ? pipeline.list() : pipeline.list().map(({ error, ...p }) => ({ ...p, ...(error ? { error: "failed" } : {}) })) });
      if (path === "/v1/clips") return send(res, 200, clips.program(), { "cache-control": "public, max-age=30" });
      if (path === "/v1/clips/early") return send(res, 200, clips.earlyOf(fans.auth(bearer(req))), { "cache-control": "no-store" });
      if (path === "/v1/clips/me") return send(res, 200, clips.mine(clips.auth(bearer(req))), { "cache-control": "no-store" });
      if (path === "/v1/clips/admin") { clips.auth(bearer(req), true); return send(res, 200, clips.admin(), { "cache-control": "no-store" }); }
      if (path === "/v1/studio/config") return send(res, 200, studio.config(studioCast().map(({ look, keyArtUrl, ...c }) => c)), { "cache-control": "public, max-age=10" });
      if (path === "/v1/studio/me") return send(res, 200, studio.me(studio.auth(bearer(req))));
      const sshot = path.match(/^\/v1\/studio\/shots\/([0-9a-f-]{36})$/);
      if (sshot) return send(res, 200, await studio.getShot(studio.auth(bearer(req)), sshot[1]));
      const sref = path.match(/^\/v1\/studio\/refs\/([0-9a-f-]{36})\.jpg$/);
      if (sref) {
        const img = await studio.refImage(sref[1]);
        if (!img) return send(res, 404, { error: "not_found" });
        res.writeHead(200, { "content-type": "image/jpeg", "content-length": img.length, "cache-control": "public, max-age=31536000, immutable", ...cors });
        return res.end(img);
      }
      const sexp = path.match(/^\/v1\/studio\/scenes\/([0-9a-f-]{36})\/export\.mp4$/);
      if (sexp) {
        const f = await studio.exportFile(studio.auth(url.searchParams.get("token") || bearer(req)), sexp[1]);
        if (f.media) return (await mediaStore?.serve(f.media, req, res, f.name)) || send(res, 404, { error: "not_found" });
        res.writeHead(200, { "content-type": "video/mp4", "content-length": f.size, "content-disposition": `attachment; filename="${f.name}"`, ...cors });
        return streamFile(f.path).pipe(res);
      }
      const sfile = path.match(/^\/v1\/studio\/shots\/([0-9a-f-]{36})\/file\.mp4$/);
      if (sfile) {
        const f = studio.shotFile(studio.auth(url.searchParams.get("token") || bearer(req)), sfile[1]);
        if (f.media && (await mediaStore?.serve(f.media, req, res, f.name))) return;
        const up = await fetch(f.url, { signal: AbortSignal.timeout(180_000) });
        if (!up.ok) { await up.body?.cancel(); return send(res, 502, { error: "file_unavailable" }); }
        res.writeHead(200, { "content-type": "video/mp4", "content-disposition": `attachment; filename="${f.name}"`, ...(up.headers.get("content-length") ? { "content-length": up.headers.get("content-length") } : {}), ...cors });
        const body = Readable.fromWeb(up.body); body.on("error", () => res.destroy()); res.on("close", () => body.destroy());
        return body.pipe(res);
      }
      if (path === "/v1/owner") {
        if (!owner.wallet(bearer(req))) return send(res, 401, { error: "sign_in", detail: "Sign in with an owner wallet." });
        return send(res, 200, control(), { "cache-control": "no-store" });
      }
      const one = path.match(/^\/v1\/scenes\/([0-9a-f-]{36})$/);
      if (one) {
        const scene = await pipeline.advance(one[1]);
        return scene ? send(res, 200, scene) : send(res, 404, { error: "not_found" });
      }
      const draft = path.match(/^\/v1\/preview\/([0-9a-f-]{36})$/);
      if (draft) {
        const p = await previews.get(draft[1]);
        return p ? send(res, 200, p) : send(res, 404, { error: "not_found" });
      }
      // Our own costs: admin only.
      if (path === "/v1/admin/spend") {
        if (!isAdmin(req)) return send(res, 401, { error: "unauthorized" });
        const s = await stats.get();
        return send(res, 200, { spend: s.spend, totalUsd: s.totals.spendUsd, coins: s.coins.map((c) => ({ id: c.id, spendUsd: c.spendUsd })), days: s.days, hours: s.hours, budget: story.budget() }, { "cache-control": "no-store" });
      }
      // Public dashboard numbers: content made, fees earned by the coins.
      if (path === "/v1/stats") {
        try {
          return send(res, 200, publicStats(await stats.get()), { "cache-control": "public, max-age=60" });
        } catch (e) {
          console.error("stats_failed", e instanceof Error ? e.message : e);
          return send(res, 502, { error: "stats_unavailable" });
        }
      }
      // Live coin numbers for a launched character: market cap in USD and holders (cached a minute).
      const coin = path.match(/^\/v1\/coin\/([a-z0-9]{1,24})$/);
      if (coin) {
        const c = byHandle(coin[1]);
        if (!c?.mint) return send(res, 404, { error: "not_found" });
        try {
          return send(res, 200, await coins.get(c.mint), { "cache-control": "public, max-age=30" });
        } catch (e) {
          return send(res, 502, { error: "coin_unavailable" });
        }
      }
      // 500 x 500 profile picture: /m/<launchId>.png for the coin, /pfp/<characterId>.png for the site.
      const square = path.match(/^\/m\/([A-Za-z0-9_-]{8,36})\.png$/) ?? path.match(/^\/pfp\/([a-z0-9]{1,24})\.png$/);
      if (square) {
        const byLaunch = path.startsWith("/m/");
        const l = byLaunch ? store.launches.get(square[1]) : null;
        const c = byLaunch ? (l && (anyCharacter(store, l.character.id) ?? l.character)) : byHandle(square[1]);
        if (!c?.keyArtUrl) return send(res, 404, { error: "not_found" });
        try {
          const png = await pfp.get(c.keyArtUrl);
          res.writeHead(200, { "content-type": "image/png", "content-length": png.length, "cache-control": "public, max-age=86400", "access-control-allow-origin": "*" });
          return res.end(png);
        } catch (e) {
          console.error("pfp_failed", square[1], e instanceof Error ? e.message : e);
          return send(res, 502, { error: "pfp_unavailable" });
        }
      }
      const meta = path.match(/^\/(?:m|v1\/token-metadata)\/([A-Za-z0-9_-]{8,36})\.json$/);
      if (meta) {
        const json = tokenMetadata(store, meta[1], site, apiOrigin);
        return json ? send(res, 200, json, { "cache-control": "public, max-age=300" }) : send(res, 404, { error: "not_found" });
      }
    }
    if (req.method === "POST") {
      if (path.startsWith("/v1/studio/")) {
        const body = await readBody(req, path === "/v1/studio/refs" ? 600_000 : 16_384);
        if (path === "/v1/studio/nonce") return send(res, 200, studio.nonce(body.wallet));
        if (path === "/v1/studio/session") return send(res, 200, await studio.session(String(body.wallet), String(body.message), String(body.signature)));
        if (path === "/v1/studio/quote") return send(res, 200, studio.quote(body.shot));
        if (path === "/v1/studio/admin/grant") {
          if (!isAdmin(req)) return send(res, 401, { error: "unauthorized" });
          return send(res, 200, await studio.grant(body.wallet, body.usd));
        }
        const wallet = studio.auth(bearer(req));
        const drop = path.match(/^\/v1\/studio\/shots\/([0-9a-f-]{36})\/cancel$/);
        if (drop) return send(res, 200, await studio.cancel(wallet, drop[1]));
        if (path === "/v1/studio/shots") return send(res, 202, await studio.order(wallet, body.shot));
        if (path === "/v1/studio/scenes") return send(res, 200, await studio.saveScene(wallet, body));
        if (path === "/v1/studio/refs") return send(res, 200, await studio.uploadRef(wallet, body.image));
        if (path === "/v1/studio/deposit/prepare") return send(res, 200, await studio.prepareDeposit(wallet, body.usd));
        if (path === "/v1/studio/holder/claim") return send(res, 200, await studio.claimHolder(wallet));
        if (path === "/v1/studio/deposit/confirm") return send(res, 200, await studio.confirmDeposit(wallet, String(body.signature)));
        const ex = path.match(/^\/v1\/studio\/scenes\/([0-9a-f-]{36})\/export$/);
        if (ex) return send(res, 202, await studio.startExport(wallet, ex[1]));
        return send(res, 404, { error: "not_found" });
      }
      if (path.startsWith("/v1/clips/")) {
        const body = await readBody(req);
        if (path === "/v1/clips/session") return send(res, 200, await clips.session(body.token));
        if (path === "/v1/clips/signout") return send(res, 200, await clips.signOut(bearer(req)));
        if (path === "/v1/clips/early") return send(res, 200, await clips.saveEarly(fans.auth(bearer(req)), body));
        const staff = path.startsWith("/v1/clips/admin/"), me = clips.auth(bearer(req), staff);
        if (path === "/v1/clips/wallet") return send(res, 200, await clips.setWallet(me, body.wallet));
        if (path === "/v1/clips/submit") return send(res, 200, await clips.submit(me, body.url));
        if (path === "/v1/clips/admin/review") return send(res, 200, await clips.review(me, String(body.id), body.decision, body.note));
        if (path === "/v1/clips/admin/ban") return send(res, 200, await clips.ban(me, String(body.id), body.banned));
        if (path === "/v1/clips/admin/close") return send(res, 200, await clips.closeWeek(me, body.week));
        if (path === "/v1/clips/admin/pay") return send(res, 200, await clips.preparePay(me, String(body.id), String(body.payer), body.again === true));
        if (path === "/v1/clips/admin/paid") return send(res, 200, await clips.confirmPay(me, String(body.id), body.signature));
        return send(res, 404, { error: "not_found" });
      }
      if (path.startsWith("/v1/fans/")) {
        const body = await readBody(req);
        if (path === "/v1/fans/hello") return send(res, 200, fans.hello(body.wallet));
        if (path === "/v1/fans/session") return send(res, 200, fans.session(body.wallet, body.message, body.signature));
        const wallet = fans.auth(bearer(req));
        if (path === "/v1/fans/follow") return send(res, 200, await fans.follow(wallet, body));
        if (path === "/v1/fans/vote") return send(res, 200, await fans.vote(wallet, body));
        if (path === "/v1/fans/alerts") return send(res, 200, await fans.alerts(wallet, body));
        return send(res, 404, { error: "not_found" });
      }
      if (path.startsWith("/v1/owner/")) {
        const body = await readBody(req);
        if (path === "/v1/owner/message") return send(res, 200, { message: owner.message(body.wallet) });
        if (path === "/v1/owner/session") {
          const token = owner.session(body.wallet, body.message, body.signature);
          return token ? send(res, 200, { token }) : send(res, 401, { error: "bad_signature", detail: "The wallet signature didn't match. Try again." });
        }
        const by = owner.wallet(bearer(req));
        if (!by) return send(res, 401, { error: "sign_in", detail: "Sign in with an owner wallet." });
        if (path === "/v1/owner/switch") {
          const blocked = body.on === true && control().parts.find((x) => x.id === body.name)?.checks.find((x) => !x.ok && x.must);
          if (blocked) return send(res, 409, { error: "not_ready", detail: `Not ready yet: ${blocked.fix}` });
          if (!(await switches.set(body.name, body.on, by))) return send(res, 400, { error: "bad_switch" });
          return send(res, 200, control());
        }
        if (path === "/v1/owner/credit") { await studio.grant(body.wallet, body.usd); return send(res, 200, control()); }
        return send(res, 404, { error: "not_found" });
      }
      if (path === "/v1/team/message") return send(res, 200, { message: team.message((await readBody(req)).wallet) });
      if (path === "/v1/team/session") {
        const body = await readBody(req);
        const token = team.session(body.wallet, body.message, body.signature);
        return token ? send(res, 200, { token }) : send(res, 401, { error: "bad_signature", detail: "The wallet signature didn't match. Try again." });
      }
      if (path === "/v1/preview") {
        const body = await readBody(req);
        return send(res, 202, await previews.create({ look: body.look, world: body.world, visitor: visitor(req), team: Boolean(team.wallet(bearer(req))) }));
      }
      if (path === "/v1/launch/prepare" || path === "/v1/launch/confirm") {
        if (!launch.config) return send(res, 503, { error: "launch_not_live", missing: launch.missing });
        const body = await readBody(req);
        if (path === "/v1/launch/prepare") {
          let keyArt;
          if (body.previewId && !body.launchId) {
            keyArt = previews.pick(String(body.previewId), body.direction);
            if (!keyArt) return send(res, 400, { error: "preview_not_ready", detail: "pick one of the finished styles first" });
          }
          return send(res, 200, await prepareLaunch({ store, cfg: launch.config, chain, input: body, keyArt, reserved: Object.keys(CAST), vanity, team: team.wallet(bearer(req)) }));
        }
        if (typeof body.launchId !== "string") return send(res, 400, { error: "launch_id_required" });
        const out = await confirmLaunch({ store, cfg: launch.config, chain, launchId: body.launchId, vanity });
        // Their first post goes up straight away; the opening scene takes minutes, so it is ordered in the background
        // (once, when the coin first goes live, and only inside the daily cap) and the creator is not kept waiting.
        if (out.character) { debut(out.character); await store.save(); }
        if (out.character && pipeline.configured) {
          story.begin(out.character.id).catch((e) => console.error("opening_scene_failed", out.id, e instanceof Error ? e.message : e));
        }
        return send(res, 200, { launched: out.launched, id: out.id, mint: out.mint, stage: out.stage, problems: out.problems });
      }
      if (path === "/v1/scenes" || path === "/v1/story/tick" || path === "/v1/autopost/tick") {
        if (!isAdmin(req)) return send(res, 401, { error: "unauthorized" });
        const body = await readBody(req);
        // Advance one character's story: the named one, or whoever has waited longest.
        if (path !== "/v1/scenes") return send(res, 202, await story.tick(typeof body.id === "string" ? body.id : undefined));
        return send(res, 202, await pipeline.create({ ...body, cast: Array.isArray(body.cast) ? body.cast.map((c) => (typeof c === "string" ? castEntry(c) : c)) : body.cast, meta: body.caption ? { caption: String(body.caption).slice(0, 280) } : undefined }));
      }
    }
    return send(res, 404, { error: "not_found" });
  } catch (e) {
    if (e instanceof LaunchError) return send(res, e.status, { error: e.code, detail: e.detail });
    if (e instanceof ClipError) return send(res, e.status === 202 ? 409 : e.status, { error: e.code, detail: e.detail, ...e.extra });
    if (e instanceof FanError) return send(res, e.status, { error: e.code, detail: e.detail });
    if (e instanceof StudioError) return send(res, e.status, { error: e.code, detail: e.detail });
    if (e instanceof HiggsfieldError) return send(res, HF_STATUS[e.code] ?? 502, { error: e.code, detail: e.code === "not_configured" ? "the studio can't draw right now" : HF_STATUS[e.code] ? e.message : undefined });
    if (e instanceof Error && /beats must be/.test(e.message)) return send(res, 400, { error: "bad_beats", detail: e.message });
    console.error(e);
    return send(res, 500, { error: "internal" });
  }
}).listen(Number(env.PORT) || 8787, () => {
  // Check the Higgsfield key once at boot (costs nothing) so a refused key shows in the log and /health.
  checkKey().then((r) => { hfKey = r; console.log(JSON.stringify({ event: "higgsfield_key_check", ...r })); });
  // Same for Solana: say at boot which connection is answering.
  if (launch.config) connect(launch.config.rpcUrl).getLatestBlockhash("confirmed").then(() => true, () => false).then((ok) => console.log(JSON.stringify({ event: "solana_check", ok, ...rpcStatus(launch.config.rpcUrl) })));
  console.log(JSON.stringify({ event: "yumori_service_up", pausedUntil: pausedUntil(env)?.toISOString() ?? null, launch: launch.config ? "live" : `waiting for ${launch.missing.join(", ")}`, scenes: pipeline.configured, durable: store.durable }));
});

// Scenes take minutes; move them along in the background.
if (pipeline.configured) setInterval(() => studio.advanceAll(), 15_000).unref();
if (pipeline.configured) {
  setInterval(() => pipeline.advanceAll(), 20_000).unref();
  // The world story changed: plan every season under way again, the mastermind last so he can work through the others.
  (async () => {
    const old = [...store.characters].filter(([, c]) => { const p = c.story?.plans?.[Math.floor((c.story.beat ?? 0) / 8)]; return p?.logline && p.v !== PLAN_VERSION; }).map(([id]) => id).sort((a, b) => Number(a === MASTERMIND) - Number(b === MASTERMIND));
    for (const id of old) await story.replan(id, { fresh: true }).catch((e) => console.error("replan_failed", id, e?.message));
  })().then(trials).then(remakes);
  // TEST_STUDIO=<name>: one real run of the studio at start-up (about a dollar), once per name, printed to the log.
  if (env.TEST_STUDIO && !(store.meta.trials ??= {})[`studio-${env.TEST_STUDIO}`]) setTimeout(async () => {
    if (!(await store.current())) return;
    store.meta.trials[`studio-${env.TEST_STUDIO}`] = true;
    await store.save();
    await studio.trial(process.env.TRIAL_CAST||"baekryu").catch((e) => console.error("studio_trial_failed", e instanceof Error ? e.message : e));
  }, Number(process.env.TRIAL_WAIT || 100_000)).unref();
  /** TEST_CLIPS="name=baekryu:setback:3, ...": trial clips, each made once, printed to the log and never posted. */
  async function trials() {
    for (const t of (env.TEST_CLIPS ?? "").split(",").map((x) => x.trim()).filter(Boolean)) {
      const [name, spec = ""] = t.split("="), [id, kind, season] = spec.split(":");
      if ((store.meta.trials ??= {})[name]) continue;
      store.meta.trials[name] = true;
      await store.save();
      const out = await story.retake(id, kind, { season: season ? Number(season) - 1 : undefined, order: { test: `${id}:${kind}` } }).catch((e) => ({ error: e?.message ?? String(e) }));
      console.log(JSON.stringify({ event: "trial_clip", name, spec, ...out }));
    }
  }
  /** REMAKE_CLIPS="name=post id, ...": make a posted clip again from its own script, each once; it replaces the old video when it is done. */
  async function remakes() {
    for (const t of (env.REMAKE_CLIPS ?? "").split(",").map((x) => x.trim()).filter(Boolean)) {
      const [name, id = ""] = t.split("="), s = store.scenes.get(id);
      if ((store.meta.trials ??= {})[`remake-${name}`]) continue;
      store.meta.trials[`remake-${name}`] = true;
      await store.save();
      const m = s?.meta, c = m?.subject && store.characters.get(m.subject);
      if (!c || s.kind !== "scene") { console.log(JSON.stringify({ event: "clip_remake_failed", post: id, error: "no such clip" })); continue; }
      const out = await story.retake(m.subject, m.beat, { season: m.season, told: [m.summary, m.setting && `Place: ${m.setting}.`, m.caption && `In their words: ${m.caption}`].filter(Boolean).join(" "), partner: s.people.some((p) => p.id === m.partner) ? m.partner : undefined, guest: m.guest, foe: m.foe, order: { remake: id } }).then((r) => r ?? { error: "the writer had no answer" }).catch((e) => ({ error: e?.message ?? String(e) }));
      console.log(JSON.stringify({ event: out.error ? "clip_remake_failed" : "clip_remake_started", post: id, scene: out.id, script: out.script, error: out.error }));
    }
  }
  // Every STORY_HOURS one character's story moves on by one beat.
  // Posting schedule (see story.schedule): per-character times are saved, so restarts never reset it.
  const hours = Number(env.STORY_HOURS ?? env.AUTOPOST_HOURS);
  if (hours > 0) {
    let running = false;
    const check = async () => {
      if (running) return;
      running = true;
      try {
        if (!(await store.current())) return; // a newer copy is running the schedule now
        for (const piece of await story.schedule()) {
          console.log(JSON.stringify({ event: "story_start", subject: piece?.meta?.subject, beat: piece?.meta?.beat, ep: piece?.meta?.ep, kind: piece?.kind }));
        }
      } catch (e) {
        console.error("schedule_failed", e instanceof Error ? e.message : e);
      } finally {
        running = false;
      }
    };
    // During a deploy the old copy keeps running for a while after this one starts: wait it out, so the two
    // never start (and pay for) the same piece.
    setTimeout(() => { check(); setInterval(check, 30_000).unref(); }, 150_000).unref();
  }
}
