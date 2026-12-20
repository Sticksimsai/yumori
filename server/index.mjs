// Yumori service. Public: site state, launch prepare/confirm, token metadata.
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

import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { checkKey, HiggsfieldError } from "./higgsfield.mjs";
import { createPfp } from "./pfp.mjs";
import { createCoinStats } from "./coin.mjs";
import { createStats } from "./stats.mjs";

let hfKey = { ok: null, reason: "not_checked" };
import { CAST, createPipeline } from "./pipeline.mjs";
import { chainReader, confirmLaunch, LaunchError, loadLaunchConfig, prepareLaunch, PRESET, reclaimVanity, tokenMetadata } from "./launch.mjs";
import { createVanity } from "./vanity.mjs";
import { createLedger } from "./spend.mjs";
import { createStory } from "./story.mjs";
import { createPreviews } from "./preview.mjs";
import { createStore } from "./store.mjs";
import { loadEpisodes, withEpisodes } from "./episodes.mjs";

const env = process.env;
const store = await createStore(env);
const launch = loadLaunchConfig(env);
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
  store.posts.length = Math.min(store.posts.length, 300);
};

/** A finished piece becomes a post, and moves its character's story on. A new character's first piece also gives them their key art. */
async function onSceneChange(scene) {
  const c = scene.keyArtUrl ? store.characters.get(scene.people[0].id) : null;
  if (c && !c.keyArtUrl) c.keyArtUrl = scene.keyArtUrl;
  publish(story.settle(scene));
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
const pipeline = createPipeline({ env, scenes: store.scenes, onChange: onSceneChange, ledger });
const story = createStory({ store, pipeline, env, ledger });
const previews = createPreviews({ env, previews: store.previews, onChange: () => store.save(), ledger });
const site = pipeline.settings.site;
const apiOrigin = (process.env.PUBLIC_API_URL || "").replace(/\/$/, "");
const pfp = createPfp();
const coins = createCoinStats({ rpcUrl: launch.config?.rpcUrl });
const stats = createStats({ store, pipeline, characters: () => [...store.characters.values()], rpcUrl: launch.config?.rpcUrl, coins, env, ledger });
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

function state() {
  return {
    config: {
      launch: launch.config
        ? { live: true, quote: "SOL", treasury: launch.config.treasury, treasurySharePct: PRESET.treasuryShareBps / 100, maxDevBuySol: PRESET.maxDevBuySol, vanity: vanity?.enabled ? vanity.suffix : undefined }
        : { live: false, missing: launch.missing },
      scenes: pipeline.configured,
      durable: store.durable,
    },
    characters: [...store.characters.values()].map(({ id, name, kanji, tint, ticker, world, bio, mint, keyArtUrl, launchedAt }) => ({ id, name, kanji, tint, ticker, world, bio, mint, keyArtUrl, avatarUrl: keyArtUrl && apiOrigin ? `${apiOrigin}/pfp/${id}.png` : undefined, launchedAt })),
    arcs: story.arcs(),
    posts: withEpisodes(store.posts, episodes),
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

async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 16_384) throw new LaunchError("too_large", 413);
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  } catch {
    throw new LaunchError("bad_json", 400);
  }
}

const HF_STATUS = { not_configured: 503, daily_cap: 429, slow_down: 429, bad_cast: 400, bad_look: 400 };

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    const path = url.pathname;
    if (req.method === "OPTIONS") {
      const asked = req.headers.origin;
      res.writeHead(204, { ...cors, ...(origins.includes(asked) ? { "access-control-allow-origin": asked } : {}) });
      return res.end();
    }
    if (req.method === "GET") {
      if (path === "/health") return send(res, 200, { ok: true, launch: Boolean(launch.config), scenes: pipeline.configured, higgsfieldKey: hfKey.ok === null ? "not_checked" : hfKey.ok ? "accepted" : hfKey.reason, durable: store.durable });
      if (path === "/v1/state") return send(res, 200, state(), { "cache-control": "public, max-age=15" });
      if (path === "/v1/scenes") return send(res, 200, { scenes: pipeline.list() });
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
      // Public dashboard numbers: content made, estimated API spend, fees earned by the coins.
      if (path === "/v1/stats") {
        try {
          return send(res, 200, await stats.get(), { "cache-control": "public, max-age=60" });
        } catch (e) {
          console.error("stats_failed", e instanceof Error ? e.message : e);
          return send(res, 502, { error: "stats_unavailable" });
        }
      }
      // Live coin numbers for a launched character: market cap in USD and holders (cached a minute).
      const coin = path.match(/^\/v1\/coin\/([a-z0-9]{1,24})$/);
      if (coin) {
        const c = store.characters.get(coin[1]);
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
        const c = byLaunch ? (l && (store.characters.get(l.character.id) ?? l.character)) : store.characters.get(square[1]);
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
      if (path === "/v1/preview") {
        const body = await readBody(req);
        return send(res, 202, await previews.create({ look: body.look, world: body.world, visitor: visitor(req) }));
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
          return send(res, 200, await prepareLaunch({ store, cfg: launch.config, chain, input: body, keyArt, reserved: Object.keys(CAST), vanity }));
        }
        if (typeof body.launchId !== "string") return send(res, 400, { error: "launch_id_required" });
        const out = await confirmLaunch({ store, cfg: launch.config, chain, launchId: body.launchId, vanity });
        // The opening scene is ordered once, when the coin first goes live, and only inside the daily cap.
        if (out.character && pipeline.configured) {
          await story.begin(out.character.id).catch((e) => console.error("opening_scene_failed", out.id, e instanceof Error ? e.message : e));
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
    if (e instanceof HiggsfieldError) return send(res, HF_STATUS[e.code] ?? 502, { error: e.code, detail: HF_STATUS[e.code] ? e.message : undefined });
    if (e instanceof Error && /beats must be/.test(e.message)) return send(res, 400, { error: "bad_beats", detail: e.message });
    console.error(e);
    return send(res, 500, { error: "internal" });
  }
}).listen(Number(env.PORT) || 8787, () => {
  // Check the Higgsfield key once at boot (costs nothing) so a refused key shows in the log and /health.
  checkKey().then((r) => { hfKey = r; console.log(JSON.stringify({ event: "higgsfield_key_check", ...r })); });
  console.log(JSON.stringify({ event: "yumori_service_up", launch: launch.config ? "live" : `waiting for ${launch.missing.join(", ")}`, scenes: pipeline.configured, durable: store.durable }));
});

// Scenes take minutes; move them along in the background.
if (pipeline.configured) {
  setInterval(() => pipeline.advanceAll(), 20_000).unref();
  // Every STORY_HOURS one character's story moves on by one beat.
  // Posting schedule (see story.schedule): per-character times are saved, so restarts never reset it.
  const hours = Number(env.STORY_HOURS ?? env.AUTOPOST_HOURS);
  if (hours > 0) {
    let running = false;
    const check = async () => {
      if (running) return;
      running = true;
      try {
        for (const piece of await story.schedule()) {
          console.log(JSON.stringify({ event: "story_start", subject: piece?.meta?.subject, beat: piece?.meta?.beat, ep: piece?.meta?.ep, kind: piece?.kind }));
        }
      } catch (e) {
        console.error("schedule_failed", e instanceof Error ? e.message : e);
      } finally {
        running = false;
      }
    };
    setTimeout(check, 5_000).unref();
    setInterval(check, 30_000).unref();
  }
}
