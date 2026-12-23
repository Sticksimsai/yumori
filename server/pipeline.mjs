// Production pipeline. Four kinds of piece:
//   scene:   (key art ->) (manga page ->) anime video
//   page:    a manga page, posted as it is
//   still:   one finished frame
//   episode: opening frame -> a long Kling episode (a whole day, Japanese dialogue)
// Each step is one paid Higgsfield job, so every step is idempotent and capped.

import { pausedUntil } from "./pause.mjs";
import { randomUUID } from "node:crypto";
import { CLIP_MODEL, EPISODE_MODEL, HiggsfieldError, SCENE_MODEL, status, submit } from "./higgsfield.mjs";
import { checkShots, clipPrompt, episodePrompt, filmPrompt, framePrompt, keyArtPrompt, mangaPrompt, scenePrompt, stillPrompt } from "./prompts.mjs";

/** The example cast. Their key art ships with the site. */
export const CAST = {
  arashi: { name: "Arashi", world: "Cloud Sea", look: "a young woman sky-pirate captain with short storm-grey hair, brass goggles on her forehead, a patched brown leather flight jacket and a long red scarf." },
  kitsune: { name: "Kitsune", world: "Lantern Ward", look: "a lean courier in a white fox mask with red markings, a dark indigo hooded cloak and a wrapped parcel strapped to the back." },
  tetsu: { name: "Tetsu", world: "Rust Garden", look: "a towering battle-scarred mech in angular grey and rust plate armour with a crested helmet and a single glowing blue visor slit." },
  oni: { name: "Oni", world: "Neon Yokocho", look: "a powerfully built young brawler with two short red horns, wild black hair, a torn black kimono jacket, bandaged fists and one glowing red eye." },
  tsuki: { name: "Tsuki", world: "Tide Moon", look: "a young witch with long silver hair, a large dark blue pointed hat with a crescent charm and a dark travelling cloak, barefoot." },
  kujira: { name: "Kujira", world: "Deep Sky", look: "a small boy in a bright yellow raincoat riding a colossal spirit whale made of translucent glowing blue light." },
};

const ACTIVE = new Set(["keyart", "manga", "video", "still", "frame"]);
const KINDS = new Set(["scene", "page", "still", "episode"]);
const STUCK_MS = 60 * 60_000; // a job that has not finished in an hour is treated as lost
const waiting = (s) => s === "queued" || s === "in_progress";

export function createPipeline({ env = process.env, fetcher = fetch, now = () => new Date(), scenes = new Map(), onChange = () => {}, ledger = null, current = async () => true } = {}) {
  const site = (env.PUBLIC_SITE_URL || "https://yumori.onrender.com").replace(/\/$/, "");
  const imageModel = env.HF_IMAGE_MODEL || "marketing-studio/image";
  const resolution = ["480p", "720p", "1080p"].includes(env.SCENE_RESOLUTION) ? env.SCENE_RESOLUTION : "1080p";
  const seconds = Math.min(45, Math.max(2, Number(env.SCENE_SECONDS) || 10));
  const episodeModel = /^[a-z0-9][a-z0-9./-]*$/.test(env.HF_EPISODE_MODEL ?? "") ? env.HF_EPISODE_MODEL : EPISODE_MODEL;
  const episodeResolution = env.EPISODE_RESOLUTION === "480p" ? "480p" : "1080p";
  const episodeSeconds = Math.min(45, Math.max(3, Math.round(Number(env.EPISODE_SECONDS) || 30)));
  // Short clips: "film" (made like the long episodes: a drawn opening frame, then the episode model), "wan" (by way of a
  // manga page) or "kling" (Kling 4.0 from one picture per character: flatter and glossier than the rest of the series).
  const clipEngine = ["wan", "kling"].includes(env.CLIP_ENGINE) ? env.CLIP_ENGINE : "film";
  const clipModel = /^[a-z0-9][a-z0-9./-]*$/.test(env.HF_CLIP_MODEL ?? "") ? env.HF_CLIP_MODEL : CLIP_MODEL;
  const clipResolution = env.CLIP_RESOLUTION === "720p" ? "720p" : "1080p";
  const dailyCap = Math.max(0, Number(env.DAILY_SCENE_CAP ?? 20));
  const configured = Boolean(env.HF_API_KEY_ID && env.HF_API_KEY_SECRET);
  const opts = { fetcher, env };
  // Every accepted job is written to the spend ledger as it is sent.
  const paidImage = async (body, key) => { const job = await submit(imageModel, body, key, opts); ledger?.charge(job, { image: true }); return job; };
  const paidVideo = async (model, body, key, what) => { const job = await submit(model, body, key, opts); ledger?.charge(job, what); return job; };
  const image = (prompt, refs) => ({ prompt, quality: "high", resolution: "2k", aspect_ratio: "16:9", enhance_prompt: false, moderation: "auto", ...(refs.length ? { image_urls: refs } : {}) });

  const view = ({ id, kind, format, state, people, createdAt, keyArtUrl, mangaUrl, imageUrl, videoUrl, seconds: length, error, meta }) => ({
    id, kind, format, state, cast: people.map((p) => p.id), createdAt, keyArtUrl, mangaUrl, imageUrl, videoUrl, seconds: length, error, meta,
  });

  /** A cast entry is an example-cast id, or { id, name, look, keyArtUrl?, formUrl?, traits? } for anyone else. */
  function resolve(entry) {
    if (typeof entry === "string") {
      if (!Object.hasOwn(CAST, entry)) throw new HiggsfieldError("bad_cast", `unknown character ${entry}`);
      return { id: entry, ...CAST[entry], keyArtUrl: `${site}/cast/${entry}.jpg` };
    }
    if (!entry || typeof entry.id !== "string" || typeof entry.name !== "string" || typeof entry.look !== "string") throw new HiggsfieldError("bad_cast");
    const { id, name, look, keyArtUrl, formUrl, traits, world, direction } = entry;
    return { id, name, look, keyArtUrl: keyArtUrl ?? (Object.hasOwn(CAST, id) ? `${site}/cast/${id}.jpg` : undefined), formUrl, traits, world, direction };
  }

  /**
   * One reference image per character: their latest changed look if they have one, otherwise their key art.
   * Sending both made the image model read an early and a later look of the same person as two people, so a
   * character could appear twice in one frame.
   */
  const castRefs = (people) => people.flatMap((p) => { const url = p.formUrl ?? p.keyArtUrl; return url ? [{ url, for: p.name }] : []; });
  const urls = (refs) => refs.map((r) => r.url);

  const startManga = (s) => paidImage(image(mangaPrompt(s.people, s.shots, s.format, s.foe), urls(castRefs(s.people))), `${s.id}-manga`);
  const startStill = (s) => paidImage(image(stillPrompt(s.people, s.shots[0], s.format, s.look, s.foe), urls(castRefs(s.people))), `${s.id}-still`);
  function startVideo(s) {
    const refs = [...(s.mangaUrl ? [{ url: s.mangaUrl, for: "page" }] : []), ...castRefs(s.people)];
    return paidVideo(
      SCENE_MODEL,
      { mode: "omni_reference", prompt: scenePrompt(s.people, s.shots, s.sound, s.format, refs, s.lines, s.foe), image_urls: urls(refs), resolution, aspect_ratio: "16:9", duration: s.seconds, generate_audio: true },
      `${s.id}-scene`,
      { model: "wan", resolution, seconds: s.seconds },
    );
  }
  const startFrame = (s) => paidImage(image(stillPrompt(s.people, s.shots[0], s.format === "grand" ? "grand" : "episode", "", s.foe), urls(castRefs(s.people))), `${s.id}-frame`);
  /** Only the people a clip really shows: someone cast but never named in a shot must not be drawn into it. */
  const shown = (s) => { const said = s.shots.join(" ").toLowerCase(), on = s.people.filter((p) => p.name.toLowerCase().split(/\s+/).some((w) => w.length > 2 && said.includes(w))); return on.length ? on : s.people; };
  const startFilmFrame = (s) => paidImage(image(framePrompt(shown(s), s.shots, s), urls(castRefs(shown(s)))), `${s.id}-frame`);
  const startEpisode = (s) => paidVideo(
    episodeModel,
    { prompt: s.kind === "scene" ? filmPrompt(shown(s), s.shots, s) : episodePrompt(s.people, s.shots, s.sound, s.lines, s.seconds, s.format, s.foe), image_url: s.imageUrl, duration: s.seconds, resolution: episodeResolution, draft: false },
    `${s.id}-episode`,
    { model: "kling", resolution: episodeResolution, seconds: s.seconds },
  );
  function startClip(s) {
    const refs = castRefs(s.people);
    return paidVideo(
      clipModel,
      { prompt: clipPrompt(s.people, s.shots, { ...s, refs }), image_urls: urls(refs), aspect_ratio: "16:9", duration: s.seconds, resolution: clipResolution },
      `${s.id}-clip`,
      { model: "kling4", resolution: clipResolution, seconds: s.seconds },
    );
  }
  /** The opponent and any side characters: nobody has a picture of them, so their written looks go in the prompt. */
  const drawnFromWords = (meta, people) => {
    const cast = new Set(people.map((p) => p.name.toLowerCase()));
    const foe = meta?.foe?.look && !cast.has(meta.foe.name.toLowerCase()) ? meta.foe : undefined;
    const others = (meta?.others ?? []).filter((o) => !cast.has(o.name.toLowerCase()));
    return foe || others.length ? { ...foe, others } : undefined;
  };
  /** The first paid step once everyone has key art. */
  async function begin(s) {
    if (s.kind === "episode") return (s.state = "frame"), startFrame(s);
    if (s.kind === "still") return (s.state = "still"), startStill(s);
    if (s.kind === "scene" && s.engine === "film") return (s.state = "frame"), startFilmFrame(s);
    if (s.kind === "scene" && s.engine === "kling") {
      try {
        const job = await startClip(s);
        s.state = "video";
        return job;
      } catch (e) {
        // Refused before anything was billed: make it the older way rather than lose the beat.
        if (s.test || !(e instanceof HiggsfieldError) || e.code !== "submit_rejected" || /credit|balance|insufficient/i.test(e.message)) throw e;
        console.error("clip_model_refused", e.message);
        s.engine = "wan";
      }
    }
    if (s.kind === "page" || s.viaPage) return (s.state = "manga"), startManga(s);
    return (s.state = "video"), startVideo(s);
  }

  /**
   * Start a piece for one to three characters. `beats` (or `shots`) are the
   * shot descriptions; `format` picks the film grammar. Throws on bad input or
   * when the daily cap is hit, before anything is billed.
   */
  async function create({ kind = "scene", format = "action", cast, beats, shots = beats, sound, lines = [], meta, viaPage = true, seconds: length, look, cuts, light, test = false } = {}) {
    if (!test && pausedUntil(env, now().getTime())) throw new HiggsfieldError("paused", "The studio is resting. Back in the morning.");
    if (!KINDS.has(kind)) throw new HiggsfieldError("bad_cast", "kind must be scene, page or still");
    if (!Array.isArray(cast) || cast.length < 1 || cast.length > 3) throw new HiggsfieldError("bad_cast", "cast must be one to three characters");
    const people = cast.map(resolve);
    if (new Set(people.map((p) => p.id)).size !== people.length) throw new HiggsfieldError("bad_cast", "the same character twice");
    const needsArt = people.filter((p) => !p.keyArtUrl);
    if (needsArt.length > 1 || (needsArt.length === 1 && people.length > 1)) throw new HiggsfieldError("bad_cast", "a new character's first scene must be solo");
    const checked = checkShots(shots, kind === "still" ? "keyart" : kind === "episode" ? (format === "grand" ? "grand" : "episode") : format); // validates before anything is billed

    const today = now().toISOString().slice(0, 10);
    const madeToday = [...scenes.values()].filter((s) => s.createdAt.slice(0, 10) === today).length;
    if (madeToday >= dailyCap) throw new HiggsfieldError("daily_cap", `already made ${madeToday} pieces today`);

    // Last stop before money is spent: a copy of the service that has been replaced orders nothing new.
    if (!(await current())) throw new HiggsfieldError("replaced", "a newer copy of the service has taken over");

    const id = randomUUID();
    if (kind === "episode" && format !== "grand") format = "episode";
    const s = { id, kind, format, viaPage, engine: kind === "scene" ? clipEngine : undefined, test: test || undefined, cuts, light, state: "keyart", people, foe: drawnFromWords(meta, people), shots: checked, sound, lines: kind === "scene" || kind === "episode" ? lines.filter((l) => l.shot >= 1 && l.shot <= checked.length).slice(0, kind === "episode" ? 6 : 4) : [], meta, look: typeof look === "string" ? look.slice(0, 160) : undefined, seconds: kind === "episode" ? Math.min(45, Math.max(3, Math.round(Number(length) || episodeSeconds))) : Math.min(15, Math.max(4, Number(length) || seconds)), createdAt: now().toISOString() };
    s.job = needsArt.length ? await paidImage(image(keyArtPrompt(people[0], people[0].world, people[0].direction), []), `${id}-keyart`) : await begin(s);
    scenes.set(id, s);
    await onChange(s);
    return view(s);
  }

  /** Move a piece forward if its current job has finished. Safe to call as often as you like. */
  async function advance(id) {
    const s = scenes.get(id);
    if (!s) return undefined;
    if (!ACTIVE.has(s.state)) return view(s);
    const fail = (why) => { s.error = why; s.state = "failed"; };
    let r;
    try {
      r = await status(s.job, opts);
    } catch (e) {
      // A status check that keeps failing must not leave the piece polling for ever.
      if (now().getTime() - Date.parse(s.createdAt) < STUCK_MS) throw e;
      r = { status: "failed", error: "no answer from the art service for an hour" };
    }
    if (waiting(r.status)) {
      if (now().getTime() - Date.parse(s.createdAt) < STUCK_MS) return view(s);
      r = { status: "failed", error: "timed out after an hour" };
    }
    // Higgsfield does not bill a job it reports failed or cancelled; one we gave up on, or blocked as nsfw, may have been.
    if (r.status === "failed" || r.status === "canceled") ledger?.refund(s.job);
    if (r.status !== "completed" || !r.url) fail(`${s.state} ${r.status}${r.error ? `: ${r.error}` : ""}`);
    else if (s.state === "keyart") {
      s.keyArtUrl = s.people[0].keyArtUrl = r.url;
      s.job = await begin(s);
    } else if (s.state === "manga") {
      s.mangaUrl = r.url;
      if (s.kind === "page") s.state = "done";
      else {
        s.job = await startVideo(s);
        s.state = "video";
      }
    } else if (s.state === "frame") {
      s.imageUrl = r.url;
      s.job = await startEpisode(s);
      s.state = "video";
    } else if (s.state === "still") {
      s.imageUrl = r.url;
      s.state = "done";
    } else {
      s.videoUrl = r.url;
      s.state = "done";
    }
    await onChange(s);
    return view(s);
  }

  /** Advance every unfinished piece once. One failure never blocks the rest. */
  async function advanceAll() {
    for (const s of scenes.values()) {
      if (ACTIVE.has(s.state)) await advance(s.id).catch((e) => console.error("scene_advance_failed", s.id, e instanceof Error ? e.message : e));
    }
  }

  const busy = (subject) => [...scenes.values()].some((s) => ACTIVE.has(s.state) && s.meta?.subject === subject);
  return { create, advance, advanceAll, busy, list: () => [...scenes.values()].map(view), configured, settings: { resolution, seconds, dailyCap, imageModel, site, episodeModel, episodeResolution, episodeSeconds } };
}
