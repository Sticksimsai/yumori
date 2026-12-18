// Scene pipeline: (key art ->) manga page -> anime scene. Each step is one paid
// Higgsfield job, run one after the other, so every step is idempotent and capped.

import { randomUUID } from "node:crypto";
import { HiggsfieldError, SCENE_MODEL, status, submit } from "./higgsfield.mjs";
import { keyArtPrompt, mangaPrompt, scenePrompt } from "./prompts.mjs";

/** The example cast. Their key art ships with the site. */
export const CAST = {
  arashi: { name: "Arashi", look: "a young woman sky-pirate captain with short storm-grey hair, brass goggles on her forehead, a patched brown leather flight jacket and a long red scarf." },
  kitsune: { name: "Kitsune", look: "a lean courier in a white fox mask with red markings, a dark indigo hooded cloak and a wrapped parcel strapped to the back." },
  tetsu: { name: "Tetsu", look: "a towering battle-scarred mech in angular grey and rust plate armour with a crested helmet and a single glowing blue visor slit." },
  oni: { name: "Oni", look: "a powerfully built young brawler with two short red horns, wild black hair, a torn black kimono jacket, bandaged fists and one glowing red eye." },
  tsuki: { name: "Tsuki", look: "a young witch with long silver hair, a large dark blue pointed hat with a crescent charm and a dark travelling cloak, barefoot." },
  kujira: { name: "Kujira", look: "a small boy in a bright yellow raincoat riding a colossal spirit whale made of translucent glowing blue light." },
};

const ACTIVE = new Set(["keyart", "manga", "video"]);
const waiting = (s) => s === "queued" || s === "in_progress";

export function createPipeline({ env = process.env, fetcher = fetch, now = () => new Date(), scenes = new Map(), onChange = () => {} } = {}) {
  const site = (env.PUBLIC_SITE_URL || "https://yumori.onrender.com").replace(/\/$/, "");
  const imageModel = env.HF_IMAGE_MODEL || "marketing-studio/image";
  const resolution = ["480p", "720p", "1080p"].includes(env.SCENE_RESOLUTION) ? env.SCENE_RESOLUTION : "1080p";
  const seconds = Math.min(45, Math.max(2, Number(env.SCENE_SECONDS) || 10));
  const dailyCap = Math.max(0, Number(env.DAILY_SCENE_CAP ?? 20));
  const configured = Boolean(env.HF_API_KEY_ID && env.HF_API_KEY_SECRET);
  const opts = { fetcher, env };
  const still = (prompt, refs) => ({ prompt, quality: "high", resolution: "2k", aspect_ratio: "16:9", enhance_prompt: false, moderation: "auto", ...(refs.length ? { image_urls: refs } : {}) });

  const view = ({ id, state, people, createdAt, keyArtUrl, mangaUrl, videoUrl, error, meta }) => ({
    id, state, cast: people.map((p) => p.id), createdAt, keyArtUrl, mangaUrl, videoUrl, error, meta,
  });

  /** A cast entry is an example-cast id, or { id, name, look, keyArtUrl? } for a launched character. */
  function resolve(entry) {
    if (typeof entry === "string") {
      if (!Object.hasOwn(CAST, entry)) throw new HiggsfieldError("bad_cast", `unknown character ${entry}`);
      return { id: entry, ...CAST[entry], keyArtUrl: `${site}/cast/${entry}.jpg` };
    }
    if (!entry || typeof entry.id !== "string" || typeof entry.name !== "string" || typeof entry.look !== "string") throw new HiggsfieldError("bad_cast");
    return { id: entry.id, name: entry.name, look: entry.look, keyArtUrl: entry.keyArtUrl, world: entry.world, direction: entry.direction };
  }

  /** Start a scene for one to three characters. Throws on bad input or when the daily cap is hit. */
  async function create({ cast, beats, sound, meta } = {}) {
    if (!Array.isArray(cast) || cast.length < 1 || cast.length > 3) throw new HiggsfieldError("bad_cast", "cast must be one to three characters");
    const people = cast.map(resolve);
    if (new Set(people.map((p) => p.id)).size !== people.length) throw new HiggsfieldError("bad_cast", "the same character twice");
    const needsArt = people.filter((p) => !p.keyArtUrl);
    if (needsArt.length > 1 || (needsArt.length === 1 && people.length > 1)) throw new HiggsfieldError("bad_cast", "a new character's first scene must be solo");

    const today = now().toISOString().slice(0, 10);
    const madeToday = [...scenes.values()].filter((s) => s.createdAt.slice(0, 10) === today).length;
    if (madeToday >= dailyCap) throw new HiggsfieldError("daily_cap", `already made ${madeToday} scenes today`);

    const id = randomUUID();
    const scene = { id, state: "manga", people, beats, sound, meta, createdAt: now().toISOString() };
    const manga = mangaPrompt(people, beats); // validates the beats before anything is billed
    if (needsArt.length) {
      scene.state = "keyart";
      scene.job = await submit(imageModel, still(keyArtPrompt(people[0], people[0].world, people[0].direction), []), `${id}-keyart`, opts);
    } else {
      scene.job = await submit(imageModel, still(manga, people.map((p) => p.keyArtUrl)), `${id}-manga`, opts);
    }
    scenes.set(id, scene);
    await onChange(scene);
    return view(scene);
  }

  /** Move a scene forward if its current job has finished. Safe to call as often as you like. */
  async function advance(id) {
    const s = scenes.get(id);
    if (!s) return undefined;
    if (!ACTIVE.has(s.state)) return view(s);
    const r = await status(s.job, opts);
    if (waiting(r.status)) return view(s);
    if (r.status !== "completed" || !r.url) {
      s.error = `${s.state} ${r.status}${r.error ? `: ${r.error}` : ""}`;
      s.state = "failed";
    } else if (s.state === "keyart") {
      s.keyArtUrl = s.people[0].keyArtUrl = r.url;
      s.job = await submit(imageModel, still(mangaPrompt(s.people, s.beats), [r.url]), `${id}-manga`, opts);
      s.state = "manga";
    } else if (s.state === "manga") {
      s.mangaUrl = r.url;
      s.job = await submit(
        SCENE_MODEL,
        {
          mode: "omni_reference",
          prompt: scenePrompt(s.people, s.beats, s.sound),
          image_urls: [s.mangaUrl, ...s.people.map((p) => p.keyArtUrl)],
          resolution,
          aspect_ratio: "16:9",
          duration: seconds,
          generate_audio: true,
        },
        `${id}-scene`,
        opts,
      );
      s.state = "video";
    } else {
      s.videoUrl = r.url;
      s.state = "done";
    }
    await onChange(s);
    return view(s);
  }

  /** Advance every unfinished scene once. One failure never blocks the rest. */
  async function advanceAll() {
    for (const s of scenes.values()) {
      if (ACTIVE.has(s.state)) await advance(s.id).catch((e) => console.error("scene_advance_failed", s.id, e instanceof Error ? e.message : e));
    }
  }

  return { create, advance, advanceAll, list: () => [...scenes.values()].map(view), configured, settings: { resolution, seconds, dailyCap, imageModel, site } };
}
