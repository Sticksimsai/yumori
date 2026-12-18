// Scene pipeline: manga page -> anime scene. One scene is two paid Higgsfield
// jobs, run one after the other, so every step is idempotent and capped.

import { randomUUID } from "node:crypto";
import { HiggsfieldError, SCENE_MODEL, status, submit } from "./higgsfield.mjs";
import { mangaPrompt, scenePrompt } from "./prompts.mjs";

export const CAST = {
  arashi: { name: "Arashi", look: "a young woman sky-pirate captain with short storm-grey hair, brass goggles on her forehead, a patched brown leather flight jacket and a long red scarf." },
  kitsune: { name: "Kitsune", look: "a lean courier in a white fox mask with red markings, a dark indigo hooded cloak and a wrapped parcel strapped to the back." },
  tetsu: { name: "Tetsu", look: "a towering battle-scarred mech in angular grey and rust plate armour with a crested helmet and a single glowing blue visor slit." },
  oni: { name: "Oni", look: "a powerfully built young brawler with two short red horns, wild black hair, a torn black kimono jacket, bandaged fists and one glowing red eye." },
  tsuki: { name: "Tsuki", look: "a young witch with long silver hair, a large dark blue pointed hat with a crescent charm and a dark travelling cloak, barefoot." },
  kujira: { name: "Kujira", look: "a small boy in a bright yellow raincoat riding a colossal spirit whale made of translucent glowing blue light." },
};

export function createPipeline({ env = process.env, fetcher = fetch, now = () => new Date(), scenes = new Map() } = {}) {
  const site = (env.PUBLIC_SITE_URL || "https://yumori.onrender.com").replace(/\/$/, "");
  const imageModel = env.HF_IMAGE_MODEL || "marketing-studio/image";
  const resolution = ["480p", "720p", "1080p"].includes(env.SCENE_RESOLUTION) ? env.SCENE_RESOLUTION : "1080p";
  const seconds = Math.min(45, Math.max(2, Number(env.SCENE_SECONDS) || 10));
  const dailyCap = Math.max(0, Number(env.DAILY_SCENE_CAP ?? 20));
  const opts = { fetcher, env };
  const keyArt = (id) => `${site}/cast/${id}.jpg`;
  const day = (d) => d.toISOString().slice(0, 10);

  function view(s) {
    const { id, state, cast, createdAt, mangaUrl, videoUrl, error } = s;
    return { id, state, cast, createdAt, mangaUrl, videoUrl, error };
  }

  /** Start a scene for one to three characters. Throws on bad input or when the daily cap is hit. */
  async function create({ cast, beats, sound } = {}) {
    if (!Array.isArray(cast) || cast.length < 1 || cast.length > 3 || new Set(cast).size !== cast.length || cast.some((id) => !Object.hasOwn(CAST, id))) {
      throw new HiggsfieldError("bad_cast", "cast must be one to three different known character ids");
    }
    const today = day(now());
    const madeToday = [...scenes.values()].filter((s) => s.createdAt.slice(0, 10) === today).length;
    if (madeToday >= dailyCap) throw new HiggsfieldError("daily_cap", `already made ${madeToday} scenes today`);

    const people = cast.map((id) => CAST[id]);
    const id = randomUUID();
    const scene = { id, state: "manga", cast, beats, sound, createdAt: now().toISOString() };
    const prompt = mangaPrompt(people, beats); // validates beats before anything is billed
    scene.scenePrompt = scenePrompt(people, beats, sound);
    scene.mangaJob = await submit(
      imageModel,
      { prompt, quality: "high", resolution: "2k", aspect_ratio: "16:9", enhance_prompt: false, moderation: "auto", image_urls: cast.map(keyArt) },
      `${id}-manga`,
      opts,
    );
    scenes.set(id, scene);
    return view(scene);
  }

  /** Move a scene forward if its current job has finished. Safe to call as often as you like. */
  async function advance(id) {
    const s = scenes.get(id);
    if (!s) return undefined;
    if (s.state === "manga") {
      const r = await status(s.mangaJob, opts);
      if (r.status === "completed" && r.url) {
        s.mangaUrl = r.url;
        s.videoJob = await submit(
          SCENE_MODEL,
          {
            mode: "omni_reference",
            prompt: s.scenePrompt,
            image_urls: [s.mangaUrl, ...s.cast.map(keyArt)],
            resolution,
            aspect_ratio: "16:9",
            duration: seconds,
            generate_audio: true,
          },
          `${id}-scene`,
          opts,
        );
        s.state = "video";
      } else if (r.status !== "queued" && r.status !== "in_progress") {
        s.state = "failed";
        s.error = `manga page ${r.status}${r.error ? `: ${r.error}` : ""}`;
      }
    } else if (s.state === "video") {
      const r = await status(s.videoJob, opts);
      if (r.status === "completed" && r.url) {
        s.videoUrl = r.url;
        s.state = "done";
      } else if (r.status !== "queued" && r.status !== "in_progress") {
        s.state = "failed";
        s.error = `scene ${r.status}${r.error ? `: ${r.error}` : ""}`;
      }
    }
    return view(s);
  }

  return { create, advance, list: () => [...scenes.values()].map(view), settings: { resolution, seconds, dailyCap, imageModel, site } };
}
