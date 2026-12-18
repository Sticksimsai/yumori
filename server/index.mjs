// Yumori service. Public: site state, launch prepare/confirm, token metadata.
// Admin (Bearer ADMIN_TOKEN): start a scene by hand, or tick the autoposter.
//
//   GET  /health
//   GET  /v1/state                     config + launched characters + posts
//   POST /v1/preview                   { look, world? } -> three key-art options, one per style
//   GET  /v1/preview/:id
//   POST /v1/launch/prepare            { owner, name, ticker, previewId, direction, kanji?, world?, bio? } | { owner, launchId }
//   POST /v1/launch/confirm            { launchId }
//   GET  /v1/token-metadata/:id.json
//   GET  /v1/scenes, /v1/scenes/:id
//   POST /v1/scenes                    admin
//   POST /v1/autopost/tick             admin

import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { HiggsfieldError } from "./higgsfield.mjs";
import { CAST, createPipeline } from "./pipeline.mjs";
import { chainReader, confirmLaunch, LaunchError, loadLaunchConfig, prepareLaunch, PRESET, tokenMetadata } from "./launch.mjs";
import { openingStory, SAMPLE_STORIES } from "./stories.mjs";
import { createPreviews } from "./preview.mjs";
import { createStore } from "./store.mjs";

const env = process.env;
const store = await createStore(env);
const launch = loadLaunchConfig(env);
const chain = launch.config ? chainReader(launch.config) : null;

/** A finished scene becomes a post; a new character's first scene also gives them their key art. */
async function onSceneChange(scene) {
  if (scene.state === "done" && scene.meta?.caption && !scene.meta.posted) {
    scene.meta.posted = true;
    const [lead, ...feat] = scene.people.map((p) => p.id);
    store.posts.unshift({ id: scene.id, charId: lead, at: new Date().toISOString(), text: scene.meta.caption, feat, length: `0:${String(pipeline.settings.seconds).padStart(2, "0")}`,
      poster: scene.people[0].keyArtUrl ?? scene.mangaUrl, manga: scene.mangaUrl, video: scene.videoUrl });
    store.posts.length = Math.min(store.posts.length, 200);
  }
  const c = scene.keyArtUrl ? store.characters.get(scene.people[0].id) : null;
  if (c && !c.keyArtUrl) c.keyArtUrl = scene.keyArtUrl;
  await store.save();
}
const pipeline = createPipeline({ env, scenes: store.scenes, onChange: onSceneChange });
const previews = createPreviews({ env, previews: store.previews, onChange: () => store.save() });
const site = pipeline.settings.site;
const visitor = (req) => String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
// ALLOWED_ORIGIN may list several origins, comma separated (the custom domain and the onrender one).
const origins = (env.ALLOWED_ORIGIN || site).split(",").map((o) => o.trim().replace(/\/$/, "")).filter(Boolean);
const origin = origins[0];

/** Launched characters can appear in scenes by id too. */
const castEntry = (id) => {
  const c = store.characters.get(id);
  return c ? { id: c.id, name: c.name, look: c.look, keyArtUrl: c.keyArtUrl, world: c.world, direction: c.direction } : id;
};
const startStory = (story) => pipeline.create({ cast: story.cast.map((c) => (typeof c === "string" ? castEntry(c) : c)), beats: story.beats, sound: story.sound, meta: { caption: story.caption } });

async function autopost() {
  const i = (store.meta.autopost ?? 0) % SAMPLE_STORIES.length;
  const scene = await startStory(SAMPLE_STORIES[i]);
  store.meta.autopost = i + 1;
  await store.save();
  return scene;
}

function state() {
  return {
    config: {
      launch: launch.config
        ? { live: true, mint: launch.config.quoteMint, treasury: launch.config.treasury, creatorFeePct: PRESET.creatorFeeBps / 100, treasurySharePct: PRESET.treasuryShareBps / 100 }
        : { live: false, missing: launch.missing },
      scenes: pipeline.configured,
      durable: store.durable,
    },
    characters: [...store.characters.values()].map(({ id, name, kanji, tint, ticker, world, bio, mint, keyArtUrl, launchedAt }) => ({ id, name, kanji, tint, ticker, world, bio, mint, keyArtUrl, launchedAt })),
    posts: store.posts,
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
    if (req.method === "OPTIONS") return send(res, 204, {});
    if (req.method === "GET") {
      if (path === "/health") return send(res, 200, { ok: true, launch: Boolean(launch.config), scenes: pipeline.configured, durable: store.durable });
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
      const meta = path.match(/^\/v1\/token-metadata\/([0-9a-f-]{36})\.json$/);
      if (meta) {
        const json = tokenMetadata(store, meta[1], site);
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
          return send(res, 200, await prepareLaunch({ store, cfg: launch.config, chain, input: body, keyArt, reserved: Object.keys(CAST) }));
        }
        if (typeof body.launchId !== "string") return send(res, 400, { error: "launch_id_required" });
        const out = await confirmLaunch({ store, cfg: launch.config, chain, launchId: body.launchId });
        // The opening scene is ordered once, when the coin first goes live, and only inside the daily cap.
        if (out.character && pipeline.configured) {
          await startStory(openingStory(out.character)).catch((e) => console.error("opening_scene_failed", out.id, e instanceof Error ? e.message : e));
        }
        return send(res, 200, { launched: out.launched, id: out.id, mint: out.mint, stage: out.stage, problems: out.problems });
      }
      if (path === "/v1/scenes" || path === "/v1/autopost/tick") {
        if (!isAdmin(req)) return send(res, 401, { error: "unauthorized" });
        if (path === "/v1/autopost/tick") return send(res, 202, await autopost());
        const body = await readBody(req);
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
  console.log(JSON.stringify({ event: "yumori_service_up", launch: launch.config ? "live" : `waiting for ${launch.missing.join(", ")}`, scenes: pipeline.configured, durable: store.durable }));
});

// Scenes take minutes; move them along in the background.
if (pipeline.configured) {
  setInterval(() => pipeline.advanceAll(), 20_000).unref();
  const hours = Number(env.AUTOPOST_HOURS);
  if (hours > 0) setInterval(() => autopost().catch((e) => console.error("autopost_failed", e instanceof Error ? e.message : e)), hours * 3_600_000).unref();
}
