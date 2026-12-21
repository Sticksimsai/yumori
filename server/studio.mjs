// Yumori Studio: a director's tool for anime, paid per shot in USDC.
//
// Accounts are Solana wallets. A wallet signs in by signing a one-time message,
// deposits USDC to the treasury on-chain, and the verified amount becomes its
// balance. Every shot is priced before it starts; the price is taken from the
// balance when the shot is ordered and given back if the shot fails.
//
// A shot is made in two paid steps on Higgsfield:
//   1. a storyboard frame (still image) that fixes the composition, angle and lens
//   2. the anime shot itself, animated from that frame with the camera move,
//      the cast references and, if there are lines, Japanese dialogue with lip sync
//
// Shots are cut together into scenes (multishot). A scene can be exported to
// one MP4 with ffmpeg, with the chosen transition between each pair of shots.
//
//   GET  /v1/studio/config
//   POST /v1/studio/nonce          { wallet }                       -> { message }
//   POST /v1/studio/session        { wallet, message, signature }   -> { token }
//   GET  /v1/studio/me                                              (Bearer token)
//   POST /v1/studio/quote          { shot }
//   POST /v1/studio/deposit/prepare{ usdc }                         -> { transaction }
//   POST /v1/studio/deposit/confirm{ signature }
//   POST /v1/studio/shots          { shot }                         -> shot (charged)
//   GET  /v1/studio/shots/:id
//   POST /v1/studio/scenes         { id?, title, shots: [{ id, transition }] }
//   POST /v1/studio/scenes/:id/export
//   GET  /v1/studio/scenes/:id/export(.mp4)?token=…
//   POST /v1/studio/admin/grant    { wallet, usdc }                 (admin)

import { createHash, createPublicKey, randomBytes, randomUUID, verify as edVerify } from "node:crypto";
import { spawn } from "node:child_process";
import { createReadStream, existsSync } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import bs58 from "bs58";
import { HiggsfieldError, SCENE_MODEL, status as hfStatus, submit as hfSubmit } from "./higgsfield.mjs";

export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const MICRO = 1_000_000; // USDC has 6 decimals; balances are kept in micro-USDC integers
const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export class StudioError extends Error {
  constructor(code, status = 400, detail) {
    super(detail ?? code);
    this.code = code;
    this.status = status;
    this.detail = detail;
  }
}

// ── The director's vocabulary ───────────────────────────────────────────────
// Every option the UI offers, and the film language it becomes in the prompt.
export const OPTIONS = {
  // Preset 3D sets: each is a hosted Blender scene rendered from every camera angle, day and night.
  // The render for the chosen set, angle and light is the layout reference for the shot's storyboard frame.
  locations: [
    ["classroom", "Classroom", "教室", "a Japanese high-school classroom with rows of desks, a blackboard and tall windows"],
    ["forest", "Forest clearing", "森", "a grassy meadow at the edge of a dense forest, with snow-capped mountains rising behind"],
    ["festival", "Town street", "町", "a colourful little Japanese town street of painted houses, potted plants and power lines, stepping down to a canal"],
    ["train-platform", "Train platform", "駅", "a small train station platform with a silver commuter train at the platform, a numbered station building and waiting shelters"],
    ["custom", "Prompt only", "自由", ""],
  ],
  times: [["dawn", "Dawn", "at dawn, soft pink and gold light"], ["day", "Day", "in bright daylight"], ["dusk", "Dusk", "at dusk, warm orange backlight"], ["night", "Night", "at night, deep blue shadows and practical lights"]],
  weather: [["clear", "Clear", ""], ["rain", "Rain", "heavy rain streaking through the light"], ["snow", "Snow", "snow falling"], ["mist", "Mist", "drifting mist"], ["wind", "Wind", "strong wind whipping hair and clothes"], ["storm", "Storm", "a storm with lightning in the clouds"], ["sakura", "Sakura", "cherry blossom petals drifting"]],
  moods: [["serene", "Serene", "calm and serene"], ["epic", "Epic", "epic and heroic"], ["tender", "Tender", "tender and quiet"], ["tense", "Tense", "tense and dangerous"], ["playful", "Playful", "light and playful"], ["eerie", "Eerie", "eerie and unsettling"]],
  angles: [
    ["low", "Low angle", "low angle looking up at the subject, making them feel powerful"],
    ["eye", "Eye level", "eye-level framing"],
    ["high", "High angle", "high angle looking down on the subject"],
    ["bird", "Bird's eye", "top-down bird's eye view"],
    ["dutch", "Dutch tilt", "dutch angle with the horizon tilted for tension"],
    ["ots", "Over shoulder", "over-the-shoulder framing"],
    ["closeup", "Close-up", "tight close-up on the face and eyes"],
    ["wide", "Wide", "extreme wide establishing shot, subject small in the frame"],
  ],
  moves: [
    ["static", "Static", "the camera holds still, a locked-off shot"],
    ["dolly_in", "Dolly in", "a slow dolly push-in toward the subject"],
    ["dolly_out", "Dolly out", "a slow dolly pull-back revealing the surroundings"],
    ["crane_up", "Crane up", "a crane shot rising smoothly upward to reveal the wider scene"],
    ["orbit", "Orbit", "the camera orbits smoothly around the subject"],
    ["tracking", "Tracking", "a tracking shot moving alongside the subject as they move"],
    ["crash_zoom", "Crash zoom", "a sudden fast crash zoom into the subject with an impact frame"],
    ["dolly_zoom", "Dolly zoom", "a dolly zoom vertigo effect: the background stretches while the subject stays the same size"],
    ["bullet_time", "Bullet time", "bullet time: the action freezes mid-moment while the camera sweeps around it, then snaps back to speed"],
    ["fpv", "FPV drone", "a fast FPV drone shot diving and weaving through the environment"],
    ["whip_pan", "Whip pan", "a whip pan with motion blur snapping to the subject"],
    ["handheld", "Handheld", "handheld camera with subtle shake, raw and close"],
  ],
  lenses: [["14", "14mm", "ultra-wide 14mm lens with strong perspective"], ["24", "24mm", "wide 24mm lens"], ["35", "35mm", "35mm lens"], ["50", "50mm", "50mm lens, natural perspective"], ["85", "85mm", "85mm portrait lens, shallow depth of field and soft bokeh"], ["135", "135mm", "135mm telephoto lens, compressed background"]],
  intensity: [["gentle", "Gentle", "gentle, smooth animation"], ["dynamic", "Dynamic", "dynamic, energetic animation"], ["sakuga", "Sakuga", "sakuga: fluid high-frame animation, impact frames, speed lines, debris"]],
  speeds: [["normal", "1×", ""], ["slow", "Slow-mo", "in slow motion"], ["ramp", "Speed ramp", "with a speed ramp from slow motion back to full speed"]],
  styles: [
    ["cel", "Cel anime", "high-budget modern TV anime, clean line art, cel shading"],
    ["film", "Anime film", "theatrical anime film look, painterly backgrounds, cinematic lighting"],
    ["retro", "Retro 90s", "1990s cel anime look, soft film grain, muted colours, slight halation"],
    ["chibi", "Chibi", "cute chibi anime style, super-deformed proportions, bouncy animation"],
    ["manga", "Ink manga", "black and white manga ink style brought to life, screentone shading, bold inks"],
    ["watercolour", "Watercolour", "soft watercolour anime look, washed colours, paper texture"],
  ],
  // Atmosphere and finish, layered over the set.
  fog: [["none", "None", ""], ["haze", "Haze", "light atmospheric haze"], ["fog", "Fog", "fog rolling through the scene, layered depth"], ["dense", "Dense", "dense fog, shapes fading into silhouette"]],
  haze: [["neutral", "Neutral", ""], ["warm", "Warm", "warm amber haze"], ["cool", "Cool", "cool blue haze"], ["violet", "Violet", "violet haze"], ["toxic", "Toxic", "sickly green haze"]],
  volumetrics: [["off", "Off", ""], ["rays", "God rays", "volumetric god rays cutting through the air"], ["beams", "Light beams", "hard light beams with dust in the air"], ["glow", "Bloom", "soft bloom and glow around every light"]],
  lighting: [
    ["natural", "Natural", ""],
    ["rim", "Rim light", "strong rim light outlining the characters"],
    ["neon", "Neon", "pink and cyan neon light spilling across faces"],
    ["candle", "Candlelight", "flickering warm candlelight, deep shadows"],
    ["moon", "Moonlight", "cold moonlight, silver highlights"],
    ["golden", "Golden hour", "low golden-hour sun, long shadows"],
    ["silhouette", "Silhouette", "backlit silhouette against a bright sky"],
  ],
  textures: [
    ["clean", "Clean", ""],
    ["grain", "Film grain", "fine film grain"],
    ["paper", "Paper", "visible paper texture, hand-painted feel"],
    ["halftone", "Halftone", "halftone dots and screentone shading"],
    ["vhs", "VHS", "VHS tape look, chromatic fringing and scanlines"],
    ["ink", "Ink wash", "sumi ink wash textures in the shadows"],
  ],
  particles: [["none", "None", ""], ["dust", "Dust", "floating dust motes"], ["embers", "Embers", "drifting embers"], ["petals", "Petals", "drifting petals"], ["sparks", "Sparks", "flying sparks"], ["snow", "Snow", "falling snow"]],
  emotions: [["calm", "Calm"], ["tender", "Tender"], ["cold", "Cold"], ["angry", "Angry"], ["sad", "Sad"], ["playful", "Playful"], ["whisper", "Whisper"]],
  durations: [4, 5, 8, 10],
  resolutions: ["480p", "720p", "1080p"],
  aspects: ["16:9", "9:16", "1:1"],
  transitions: [["cut", "Cut"], ["smash", "Smash cut"], ["match", "Match cut"], ["fade", "Fade"], ["whip", "Whip pan"], ["flash", "Flash"], ["dissolve", "Dissolve"], ["wipe", "Wipe"]],
  // Shot size, separate from the camera angle.
  framing: [
    ["auto", "Auto", ""],
    ["ews", "Extreme wide", "extreme wide shot, the subject tiny in a vast space"],
    ["ws", "Wide", "wide shot, full figures with plenty of setting"],
    ["fs", "Full", "full shot, head to toe"],
    ["ms", "Medium", "medium shot, waist up"],
    ["mcu", "Medium close-up", "medium close-up, chest up"],
    ["cu", "Close-up", "close-up on the face"],
    ["ecu", "Extreme close-up", "extreme close-up on the eyes or one detail"],
    ["insert", "Insert", "macro insert shot of a single object or a hand"],
    ["two", "Two-shot", "two-shot framing both characters"],
    ["pov", "POV", "point-of-view shot through the character's eyes"],
  ],
  // Voice-over, separate from on-screen dialogue.
  narrators: [
    ["none", "No narrator", ""],
    ["storyteller", "Old storyteller", "an old storyteller with a warm, gravelly Japanese voice"],
    ["deep", "Deep male", "a deep, calm Japanese male narrator"],
    ["soft", "Soft female", "a soft, clear Japanese female narrator"],
    ["hero", "The hero, inner voice", "the main character's own inner voice, quiet and close"],
    ["announcer", "Announcer", "an energetic anime episode announcer"],
    ["child", "Child", "a young child's gentle voice"],
    ["english", "English narrator", "a cinematic English trailer narrator"],
  ],
};
const pick = (list, id) => list.find((x) => x[0] === id);

/** What each part of a shot costs us to make, in USD. Overridable, used as the floor for prices. */
export function costs(env = process.env) {
  const n = (k, d) => (Number.isFinite(Number(env[k])) && Number(env[k]) >= 0 ? Number(env[k]) : d);
  return { perSecond: { "480p": n("STUDIO_COST_480P", 0.05), "720p": n("STUDIO_COST_720P", 0.1), "1080p": n("STUDIO_COST_1080P", 0.2) }, frame: n("STUDIO_COST_FRAME", 0.08), voice: n("STUDIO_COST_VOICE", 0.08) };
}

/**
 * Price list from the environment. Everything is in USD (paid in USDC). Every price is held at no less
 * than STUDIO_MIN_MULTIPLE (default 4, a 300% markup) times what that part costs us, whatever is configured.
 */
export function pricing(env = process.env) {
  const n = (k, d) => (Number.isFinite(Number(env[k])) && Number(env[k]) >= 0 ? Number(env[k]) : d);
  const c = costs(env), m = Math.max(1, n("STUDIO_MIN_MULTIPLE", 4));
  const perSecond = Math.max(n("STUDIO_USD_PER_SECOND", 0.4), c.perSecond["720p"] * m); // at 720p
  const mult = (r, d) => Math.max(n(`STUDIO_${r.toUpperCase()}_MULT`, d), (c.perSecond[r] * m) / perSecond);
  return {
    perSecond,
    resolution: { "480p": mult("480p", 0.5), "720p": 1, "1080p": mult("1080p", 2) },
    frame: Math.max(n("STUDIO_FRAME_USD", 0.35), c.frame * m),
    voice: Math.max(n("STUDIO_VOICE_USD", 0.35), c.voice * m),
    minMultiple: m,
    minDeposit: n("STUDIO_MIN_DEPOSIT_USD", 5),
    maxDeposit: n("STUDIO_MAX_DEPOSIT_USD", 500),
  };
}

/** Validate and normalise a shot from the client. Throws StudioError before anything is charged. */
export function normaliseShot(input = {}) {
  const s = typeof input === "object" && input ? input : {};
  const str = (v, max) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");
  const one = (list, v, d) => (pick(list, v) ? v : d);
  const prompt = str(s.prompt, 600);
  const out = {
    prompt,
    location: one(OPTIONS.locations, s.location, "custom"),
    time: one(OPTIONS.times, s.time, "day"),
    weather: one(OPTIONS.weather, s.weather, "clear"),
    mood: one(OPTIONS.moods, s.mood, "epic"),
    angle: one(OPTIONS.angles, s.angle, "eye"),
    move: one(OPTIONS.moves, s.move, "dolly_in"),
    lens: one(OPTIONS.lenses, String(s.lens ?? ""), "35"),
    intensity: one(OPTIONS.intensity, s.intensity, "dynamic"),
    speed: one(OPTIONS.speeds, s.speed, "normal"),
    style: one(OPTIONS.styles, s.style, "cel"),
    fog: one(OPTIONS.fog, s.fog, "none"),
    haze: one(OPTIONS.haze, s.haze, "neutral"),
    volumetrics: one(OPTIONS.volumetrics, s.volumetrics, "off"),
    lighting: one(OPTIONS.lighting, s.lighting, "natural"),
    texture: one(OPTIONS.textures, s.texture, "clean"),
    particles: one(OPTIONS.particles, s.particles, "none"),
    duration: OPTIONS.durations.includes(Number(s.duration)) ? Number(s.duration) : 5,
    resolution: OPTIONS.resolutions.includes(s.resolution) ? s.resolution : "720p",
    aspect: OPTIONS.aspects.includes(s.aspect) ? s.aspect : "16:9",
    cast: Array.isArray(s.cast) ? [...new Set(s.cast.filter((c) => typeof c === "string" && /^[a-z0-9]{1,24}$/.test(c)))].slice(0, 3) : [],
    lines: Array.isArray(s.lines)
      ? s.lines.slice(0, 4).map((l) => ({ speaker: str(l?.speaker, 24), jp: str(l?.jp, 60), en: str(l?.en, 100), emotion: one(OPTIONS.emotions, l?.emotion, "calm") })).filter((l) => l.jp)
      : [],
    lipSync: s.lipSync !== false,
    framing: one(OPTIONS.framing, s.framing, "auto"),
    narrator: s.narrator && typeof s.narrator === "object" && pick(OPTIONS.narrators, s.narrator.voice) && s.narrator.voice !== "none" && str(s.narrator.text, 140)
      ? { voice: s.narrator.voice, text: str(s.narrator.text, 140) }
      : null,
    refs: Array.isArray(s.refs) ? [...new Set(s.refs.filter((r) => typeof r === "string" && r.length < 400))].slice(0, 4) : [],
  };
  if (prompt.length < 8) throw new StudioError("prompt_too_short", 400, "describe the shot in at least a few words");
  for (const l of out.lines) if (l.speaker && !out.cast.includes(l.speaker)) throw new StudioError("bad_speaker", 400, `${l.speaker} is not in this shot`);
  return out;
}

/** Price of one shot, in micro-USDC. */
export function quote(shot, price = pricing()) {
  const video = price.perSecond * shot.duration * (price.resolution[shot.resolution] ?? 1);
  const usd = video + price.frame + (shot.lines.length || shot.narrator ? price.voice : 0);
  return Math.round(usd * 100) * 10_000; // round to whole cents
}

const framing = (shot) => { const f = pick(OPTIONS.framing, shot.framing ?? "auto"); return f && f[2] ? `${f[2]}, ` : ""; };

/** Who is in the shot: the example cast and launched characters, resolved to name, look and key art. */
const castLine = (people) => people.map((p, i) => `${p.name} (@Image${i + 2}): ${p.look}`).join(" ");

/** Set renders exist for these angles; the others borrow the closest one. */
const RENDER_ANGLE = { low: "low", eye: "eye", high: "high", bird: "bird", dutch: "dutch", wide: "wide", ots: "eye", closeup: "eye" };
/** The preset set's previz render for this shot, or null for prompt-only shots. Night and dusk use the night lighting. */
export function setRender(shot, siteUrl) {
  if (!siteUrl || shot.location === "custom") return null;
  const light = shot.time === "night" || shot.time === "dusk" ? "night" : "day";
  return `${siteUrl.replace(/\/$/, "")}/studio/sets/${shot.location}-${light}-${RENDER_ANGLE[shot.angle] ?? "eye"}.jpg`;
}
/** Fog, haze, volumetrics, lighting rig, particles and surface texture, as one phrase. */
export function atmosphere(shot) {
  const fog = pick(OPTIONS.fog, shot.fog)[2];
  const haze = pick(OPTIONS.haze, shot.haze)[2];
  return [fog && haze ? `${fog}, ${haze}` : fog || haze, pick(OPTIONS.volumetrics, shot.volumetrics)[2], pick(OPTIONS.lighting, shot.lighting)[2], pick(OPTIONS.particles, shot.particles)[2], pick(OPTIONS.textures, shot.texture)[2]].filter(Boolean).join(", ");
}

/** The storyboard frame: composition, angle, lens and world, as one still. */
export function framePrompt(shot, people, layout = false) {
  const loc = pick(OPTIONS.locations, shot.location)[3];
  const air = atmosphere(shot);
  return [
    `${pick(OPTIONS.styles, shot.style)[2]}, single film frame, the opening frame of a shot.`,
    layout ? "The first reference image is a grey 3D previz render of the set from this exact camera: keep its layout, perspective, horizon and the placement of every structure, and repaint it fully as finished anime background art. Do not copy its flat grey look." : "",
    people.length ? `Characters exactly on model from the reference images: ${people.map((p) => `${p.name}: ${p.look}`).join(" ")}` : "Original characters only.",
    shot.prompt,
    loc && `Setting: ${loc}, ${pick(OPTIONS.times, shot.time)[2]}${pick(OPTIONS.weather, shot.weather)[2] ? `, ${pick(OPTIONS.weather, shot.weather)[2]}` : ""}.`,
    `Camera: ${framing(shot)}${pick(OPTIONS.angles, shot.angle)[2]}, ${pick(OPTIONS.lenses, shot.lens)[2]}. Mood: ${pick(OPTIONS.moods, shot.mood)[2]}.`,
    air && `Atmosphere: ${air}.`,
    shot.refs?.length ? "Use the extra reference images for the look of the place, props and costume; do not copy them as a layout." : "",
    "An original design that does not resemble any existing character. No text, no logos, no watermark, no subtitles.",
  ].filter(Boolean).join(" ");
}

/** The anime shot, animated from the storyboard frame. */
export function shotPrompt(shot, people) {
  const loc = pick(OPTIONS.locations, shot.location)[3];
  const speed = pick(OPTIONS.speeds, shot.speed)[2];
  const lines = shot.lines.map((l) => {
    const who = people.find((p) => p.id === l.speaker)?.name ?? (people[0]?.name || "the character");
    return `${who} says in Japanese, ${l.emotion === "whisper" ? "in a whisper" : `in a ${l.emotion} voice`}, mouth moving in sync with the words: 「${l.jp}」`;
  });
  return [
    `Animate @Image1 as the first frame of a single continuous anime shot. ${pick(OPTIONS.styles, shot.style)[2]}.`,
    people.length ? `Keep every character exactly on model: ${castLine(people)}` : "",
    `Action: ${shot.prompt}`,
    loc && `Setting: ${loc}, ${pick(OPTIONS.times, shot.time)[2]}${pick(OPTIONS.weather, shot.weather)[2] ? `, ${pick(OPTIONS.weather, shot.weather)[2]}` : ""}.`,
    `Camera: ${framing(shot)}${pick(OPTIONS.angles, shot.angle)[2]}, ${pick(OPTIONS.lenses, shot.lens)[2]}; ${pick(OPTIONS.moves, shot.move)[2]}${speed ? `, ${speed}` : ""}.`,
    `Animation: ${pick(OPTIONS.intensity, shot.intensity)[2]}. Mood: ${pick(OPTIONS.moods, shot.mood)[2]}.`,
    atmosphere(shot) && `Atmosphere, kept consistent through the shot: ${atmosphere(shot)}.`,
    lines.length ? `Dialogue: ${lines.join(" Then ")}${shot.lipSync ? " Lip sync must match every line." : ""}` : "",
    shot.narrator ? `Narration: voice-over by ${pick(OPTIONS.narrators, shot.narrator.voice)[2]}, not spoken by anyone on screen: 「${shot.narrator.text}」` : "",
    `Sound: scene-appropriate effects and score${lines.length ? ", every spoken line clear and in Japanese" : ""}${shot.narrator ? ", the narration clear over the music" : ""}.`,
    "No on-screen text, no subtitles, no logos, no watermark. Original characters only.",
  ].filter(Boolean).join(" ");
}

// ── Wallet sign-in ─────────────────────────────────────────────────────────
const ED25519_DER = Buffer.from("302a300506032b6570032100", "hex");
export function verifySignature(wallet, message, signatureB58) {
  try {
    const key = createPublicKey({ key: Buffer.concat([ED25519_DER, Buffer.from(bs58.decode(wallet))]), format: "der", type: "spki" });
    return edVerify(null, Buffer.from(message, "utf8"), key, Buffer.from(bs58.decode(signatureB58)));
  } catch {
    return false;
  }
}

// ── Why a shot failed, in words a user can act on ─────────────────
/** Turn the art service's raw error into a short reason and a next step. */
export function failReason(raw = "") {
  const e = String(raw).toLowerCase();
  const r = (code, title, tip) => ({ code, title, tip });
  if (/nsfw|moderat|safety|policy|content|prohibit|celebrit|copyright|trademark|likeness/.test(e))
    return r("content", "Blocked by the content filter", "The prompt or a reference looked like copyrighted characters, a real person or unsafe content. Use an original character and describe the scene in your own words.");
  if (/timed out|no answer|timeout/.test(e))
    return r("timeout", "The render took too long", "The art service didn't finish in time. Try again; shorter shots and 720p finish faster.");
  if (/credit balance is too low|top up your balance|insufficient (credits|funds)/.test(e))
    return r("paused", "Rendering is paused", "The studio's render account needs topping up. This is on our side, not your shot. Your credit was refunded; try again later.");
  if (/credit|balance|quota|limit|429|402|rate|busy|capacity|grace/.test(e))
    return r("capacity", "The render service is busy", "It's at capacity right now, nothing was wrong with your shot. Try again in a few minutes.");
  if (/image|url|reference|download|fetch|decode|format|resolution|size/.test(e))
    return r("reference", "A reference image couldn't be used", "One of the images couldn't be read. Try a different reference (JPEG or PNG, under 10 MB).");
  if (/canceled|cancelled/.test(e))
    return r("canceled", "The render was cancelled", "The art service cancelled the job. Try again.");
  if (/422|invalid|validation|prompt/.test(e))
    return r("prompt", "The shot settings were rejected", "Try a simpler description or different camera settings.");
  return r("service", "The render service had an error", "Something went wrong on the art service's side. Try again; if it keeps failing, tell us.");
}

// ── Storage ────────────────────────────────────────────────────────────────
/** Studio data in its own row, so it never bloats the launchpad state. */
export async function createStudioStore(env = process.env, pool = null) {
  const data = { accounts: {}, sessions: {}, nonces: {}, shots: {}, scenes: {}, deposits: {}, refs: {} };
  let write = async () => {};
  // STUDIO_DATABASE_URL lets the studio keep its data in Postgres while the rest of the service stays in memory (the private preview).
  const url = env.STUDIO_DATABASE_URL || env.DATABASE_URL;
  if (url) {
    const { default: pg } = await import("pg");
    const external = /\.render\.com/.test(url);
    const db = pool ?? new pg.Pool({ connectionString: url, max: 2, ssl: external ? { rejectUnauthorized: false } : undefined });
    await db.query("CREATE TABLE IF NOT EXISTS yumori_state (key text PRIMARY KEY, value jsonb NOT NULL)");
    // STUDIO_STATE_KEY keeps a preview's data apart when it shares the live database.
    const key = env.STUDIO_STATE_KEY || "studio";
    const saved = (await db.query("SELECT value FROM yumori_state WHERE key = $1", [key])).rows[0]?.value;
    if (saved) Object.assign(data, saved);
    write = (json) => db.query("INSERT INTO yumori_state (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = $2", [key, json]);
  }
  let queue = Promise.resolve();
  const save = () => (queue = queue.then(() => write(JSON.stringify(data))).catch((e) => console.error("studio_save_failed", e instanceof Error ? e.message : e)));
  return { data, save, durable: Boolean(url) };
}

// ── Chain: USDC deposits to the treasury ───────────────────────────────────
/** Build an unsigned USDC transfer from the user to the treasury (the treasury's token account is created if needed). */
export async function buildDeposit({ conn, wallet, treasury, micro, mint = USDC_MINT }) {
  const { PublicKey, Transaction, ComputeBudgetProgram } = await import("@solana/web3.js");
  const spl = await import("@solana/spl-token");
  const owner = new PublicKey(wallet), to = new PublicKey(treasury), m = new PublicKey(mint);
  const fromAta = spl.getAssociatedTokenAddressSync(m, owner);
  const toAta = spl.getAssociatedTokenAddressSync(m, to, true);
  const tx = new Transaction();
  tx.add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 50_000 }));
  tx.add(spl.createAssociatedTokenAccountIdempotentInstruction(owner, toAta, to, m));
  tx.add(spl.createTransferCheckedInstruction(fromAta, m, toAta, owner, BigInt(micro), 6));
  const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash("confirmed");
  tx.recentBlockhash = blockhash;
  tx.lastValidBlockHeight = lastValidBlockHeight;
  tx.feePayer = owner;
  return tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString("base64");
}

/**
 * How much USDC a confirmed transaction moved from `wallet` to `treasury`, in micro-USDC.
 * Read from the token balance changes the chain recorded, so the client cannot claim more than it sent.
 */
export function depositAmount(tx, { wallet, treasury, mint = USDC_MINT }) {
  if (!tx || tx.meta?.err) return 0;
  const bal = (list, owner) => (list ?? []).filter((b) => b.mint === mint && b.owner === owner).reduce((s, b) => s + BigInt(b.uiTokenAmount?.amount ?? "0"), 0n);
  const received = bal(tx.meta.postTokenBalances, treasury) - bal(tx.meta.preTokenBalances, treasury);
  const sent = bal(tx.meta.preTokenBalances, wallet) - bal(tx.meta.postTokenBalances, wallet);
  const moved = received < sent ? received : sent; // both sides must agree
  return moved > 0n ? Number(moved) : 0;
}

// ── ffmpeg export ──────────────────────────────────────────────────────────
function run(bin, args) {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    p.stderr.on("data", (d) => { err = (err + d).slice(-20000); });
    p.on("error", reject);
    p.on("close", (code) => (code === 0 ? resolve(err) : reject(Object.assign(new Error(`ffmpeg exited ${code}: ${err.slice(-400)}`), { stderr: err }))));
  });
}
const XFADE = { fade: "fade", dissolve: "dissolve", whip: "slideleft", flash: "fadewhite", match: "dissolve", wipe: "wiperight" };

/**
 * Cut the shots of a scene into one MP4. Each clip is first brought to the same size,
 * frame rate and audio format, then joined with the chosen transitions.
 */
export async function exportScene({ files, transitions, out, ffmpeg, aspect = "16:9" }) {
  const [W, H] = aspect === "9:16" ? [720, 1280] : aspect === "1:1" ? [960, 960] : [1280, 720];
  const dir = join(tmpdir(), `yumori-norm-${randomUUID()}`);
  await mkdir(dir, { recursive: true });
  try {
    const clips = [];
    for (const [i, f] of files.entries()) {
      const info = await run(ffmpeg, ["-hide_banner", "-i", f]).catch((e) => e.stderr ?? e.message);
      const d = /Duration: (\d+):(\d+):([\d.]+)/.exec(info);
      const dur = d ? Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3]) : 5;
      const audio = /Stream #\d+:\d+.*Audio/.test(info);
      const norm = join(dir, `c${i}.mp4`);
      const v = `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24,format=yuv420p`;
      const args = audio
        ? ["-y", "-i", f, "-vf", v, "-af", "aresample=48000,aformat=channel_layouts=stereo", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", "-b:a", "160k", norm]
        : ["-y", "-i", f, "-f", "lavfi", "-t", String(dur), "-i", "anullsrc=r=48000:cl=stereo", "-vf", v, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", "-b:a", "160k", "-shortest", norm];
      await run(ffmpeg, args);
      clips.push({ file: norm, dur });
    }
    if (clips.length === 1) {
      await run(ffmpeg, ["-y", "-i", clips[0].file, "-c", "copy", "-movflags", "+faststart", out]);
      return;
    }
    const T = 0.4, CUT = 0.04;
    let vf = "", af = "", vPrev = "[0:v]", aPrev = "[0:a]", offset = 0;
    for (let i = 1; i < clips.length; i++) {
      const tr = transitions[i - 1] ?? "cut", d = tr === "cut" || tr === "smash" ? CUT : tr === "match" ? 0.15 : T;
      offset += clips[i - 1].dur - d;
      const vo = i === clips.length - 1 ? "[v]" : `[v${i}]`, ao = i === clips.length - 1 ? "[a]" : `[a${i}]`;
      vf += `${vPrev}[${i}:v]xfade=transition=${XFADE[tr] ?? "fade"}:duration=${d}:offset=${offset.toFixed(3)}${vo};`;
      af += `${aPrev}[${i}:a]acrossfade=d=${d}${ao};`;
      vPrev = vo; aPrev = ao;
    }
    const inputs = clips.flatMap((c) => ["-i", c.file]);
    await run(ffmpeg, ["-y", ...inputs, "-filter_complex", (vf + af).replace(/;$/, ""), "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", out]);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

// ── The studio service ─────────────────────────────────────────────────────
export function createStudio({ env = process.env, db, fetcher = fetch, now = () => new Date(), castLookup, chain = null, ffmpeg = null, download = null, holderMints = () => [] } = {}) {
  const d = db.data;
  const price = () => pricing(env);
  const imageModel = env.HF_IMAGE_MODEL || "marketing-studio/image";
  const siteUrl = env.PUBLIC_SITE_URL || "";
  const opts = { fetcher, env };
  const treasury = env.STUDIO_TREASURY || env.TREASURY_WALLET || "";
  const configured = Boolean(env.HF_API_KEY_ID && env.HF_API_KEY_SECRET);
  const maxActive = Math.max(1, Number(env.STUDIO_MAX_ACTIVE ?? 3));
  const exportDir = join(tmpdir(), "yumori-exports");
  const exports = new Map(); // scene id -> { state, file, error, key }

  const account = (wallet) => (d.accounts[wallet] ??= { wallet, micro: 0, createdAt: now().toISOString(), ledger: [] });
  function book(wallet, micro, why, ref) {
    const a = account(wallet);
    if (a.micro + micro < 0) throw new StudioError("insufficient_balance", 402, "top up your balance to make this shot");
    a.micro += micro;
    a.ledger.unshift({ at: now().toISOString(), micro, why, ref });
    a.ledger.length = Math.min(a.ledger.length, 200);
    return a.micro;
  }
  const usd = (micro) => Math.round(micro / 10_000) / 100;

  // Sessions: a signed one-time message proves the wallet, then a bearer token is used.
  function nonce(wallet) {
    if (!BASE58.test(String(wallet))) throw new StudioError("bad_wallet");
    const n = randomBytes(12).toString("hex");
    const message = `Sign in to Yumori Studio\n\nWallet: ${wallet}\nNonce: ${n}\nIssued: ${now().toISOString()}\n\nThis request will not trigger a transaction or cost anything.`;
    d.nonces[wallet] = { message, exp: now().getTime() + 10 * 60_000 };
    return { message };
  }
  async function session(wallet, message, signature) {
    const want = d.nonces[wallet];
    if (!want || want.exp < now().getTime() || want.message !== message) throw new StudioError("nonce_expired", 401, "ask for a new sign-in message");
    if (!verifySignature(wallet, message, String(signature))) throw new StudioError("bad_signature", 401);
    delete d.nonces[wallet];
    const token = randomBytes(24).toString("base64url");
    d.sessions[createHash("sha256").update(token).digest("hex")] = { wallet, exp: now().getTime() + 7 * 86_400_000 };
    const fresh = !d.accounts[wallet];
    account(wallet);
    // Test credit for a private preview: STUDIO_WELCOME_CREDIT_USD gives each new wallet that much, once. Never set on live.
    const welcome = Number(env.STUDIO_WELCOME_CREDIT_USD || 0);
    if (fresh && welcome > 0 && welcome <= 100) book(wallet, Math.round(welcome * 100) * 10_000, "welcome", "preview");
    await db.save();
    return { token, wallet };
  }
  function auth(token) {
    const s = token && d.sessions[createHash("sha256").update(String(token)).digest("hex")];
    if (!s || s.exp < now().getTime()) throw new StudioError("signed_out", 401, "sign in again");
    return s.wallet;
  }

  const people = (ids) => ids.map((id) => castLookup(id)).filter(Boolean);

  // Reference images: a wallet's own uploads (small JPEGs kept with the studio data), or images already on our hosts.
  d.refs ??= {};
  const apiUrl = (env.PUBLIC_API_URL || env.RENDER_EXTERNAL_URL || "").replace(/\/$/, "");
  const refHosts = (env.STUDIO_REF_HOSTS || "d3u0tzju9qaucj.cloudfront.net,d8j0ntlcm91z4.cloudfront.net").split(",").map((h) => h.trim()).filter(Boolean)
    .concat([siteUrl, apiUrl].filter(Boolean).map((u) => new URL(u).host));
  function refUrls(wallet, refs = []) {
    return refs.map((r) => {
      const m = /^ref:([a-f0-9-]{36})$/.exec(r);
      if (m) return d.refs[m[1]]?.wallet === wallet && apiUrl ? `${apiUrl}/v1/studio/refs/${m[1]}.jpg` : null;
      try { const u = new URL(r); return u.protocol === "https:" && refHosts.includes(u.host) ? u.href : null; } catch { return null; }
    }).filter(Boolean);
  }
  async function uploadRef(wallet, dataUrl) {
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl ?? ""));
    if (!m) throw new StudioError("bad_image", 400, "send a JPEG");
    const bytes = Buffer.from(m[1], "base64");
    if (bytes.length > 400_000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new StudioError("bad_image", 400, "image too large or not a JPEG");
    const mine = Object.entries(d.refs).filter(([, r]) => r.wallet === wallet).sort((a, b) => a[1].createdAt.localeCompare(b[1].createdAt));
    while (mine.length >= 24) delete d.refs[mine.shift()[0]];
    const id = randomUUID();
    d.refs[id] = { wallet, data: m[1], createdAt: now().toISOString() };
    await db.save();
    return { id, ref: `ref:${id}`, url: apiUrl ? `${apiUrl}/v1/studio/refs/${id}.jpg` : null };
  }
  const refImage = (id) => { const r = d.refs[id]; return r ? Buffer.from(r.data, "base64") : null; };
  const viewShot = ({ id, settings, state, frameUrl, videoUrl, micro, error, reason, createdAt, refunded, stageAt }) => ({ id, settings, state, frameUrl, videoUrl, usd: usd(micro), error, reason: reason ?? (state === "failed" ? failReason(error) : undefined), createdAt, stageAt, refunded: Boolean(refunded) });

  function me(wallet) {
    const a = account(wallet);
    const shots = Object.values(d.shots).filter((s) => s.wallet === wallet).sort((x, y) => y.createdAt.localeCompare(x.createdAt)).slice(0, 300).map(viewShot);
    const scenes = Object.values(d.scenes).filter((s) => s.wallet === wallet).sort((x, y) => y.updatedAt.localeCompare(x.updatedAt)).map(viewScene);
    return { wallet, usd: usd(a.micro), ledger: a.ledger.slice(0, 30).map((l) => ({ ...l, usd: usd(l.micro) })), shots, scenes, holder: holderStatus(wallet) };
  }

  // Shots
  async function order(wallet, input) {
    if (!configured) throw new StudioError("studio_offline", 503, "the art service is not configured");
    const shot = normaliseShot(input);
    const cast = people(shot.cast);
    if (cast.length !== shot.cast.length) throw new StudioError("bad_cast", 400, "unknown character");
    // Every shot needs a character or a reference image, or the result is off model and the money is wasted.
    const gone = (shot.refs ?? []).filter((r) => { const m = /^ref:([a-f0-9-]{36})$/.exec(r); return m && d.refs[m[1]]?.wallet !== wallet; });
    if (gone.length) throw Object.assign(new StudioError("ref_expired", 400, "a reference image is no longer on the server; add it again"), { refs: gone });
    if (!cast.length && !refUrls(wallet, shot.refs).length) throw new StudioError("needs_reference", 400, "add a character or a reference image to this shot first");
    const active = Object.values(d.shots).filter((s) => s.wallet === wallet && (s.state === "frame" || s.state === "video")).length;
    if (active >= maxActive) throw new StudioError("too_many_active", 429, `wait for one of your ${active} shots to finish`);
    const micro = quote(shot, price());
    const id = randomUUID();
    book(wallet, -micro, "shot", id);
    const s = { id, wallet, settings: shot, state: "frame", micro, createdAt: now().toISOString() };
    d.shots[id] = s;
    try {
      const layout = setRender(shot, siteUrl);
      const refs = [layout, ...cast.map((p) => p.keyArtUrl), ...refUrls(wallet, shot.refs)].filter(Boolean).slice(0, 8);
      s.job = await hfSubmit(imageModel, { prompt: framePrompt(shot, cast, Boolean(layout)), quality: "high", resolution: "2k", aspect_ratio: shot.aspect, enhance_prompt: false, moderation: "auto", ...(refs.length ? { image_urls: refs } : {}) }, `${id}-frame`, opts);
    } catch (e) {
      fail(s, e instanceof Error ? e.message : String(e));
    }
    await db.save();
    return viewShot(s);
  }
  function fail(s, why) {
    const stage = s.state;
    s.state = "failed";
    s.error = String(why).slice(0, 200);
    s.reason = failReason(s.error);
    console.log(JSON.stringify({ event: "studio_shot_failed", id: s.id, stage, reason: s.reason.code, error: s.error }));
    if (!s.refunded) { s.refunded = true; book(s.wallet, s.micro, "refund", s.id); }
  }
  async function advance(id) {
    const s = d.shots[id];
    if (!s || (s.state !== "frame" && s.state !== "video")) return s;
    let r;
    try { r = await hfStatus(s.job, opts); } catch (e) {
      if (now().getTime() - Date.parse(s.createdAt) > 60 * 60_000) { fail(s, "no answer from the art service"); await db.save(); }
      return s;
    }
    if (r.status === "queued" || r.status === "in_progress") {
      if (now().getTime() - Date.parse(s.createdAt) > 60 * 60_000) { fail(s, "timed out"); await db.save(); }
      return s;
    }
    if (r.status !== "completed" || !r.url) { fail(s, `${s.state} ${r.status}${r.error ? `: ${r.error}` : ""}`); await db.save(); return s; }
    if (s.state === "frame") {
      s.frameUrl = r.url;
      const cast = people(s.settings.cast);
      try {
        s.job = await hfSubmit(SCENE_MODEL, {
          mode: "omni_reference",
          prompt: shotPrompt(s.settings, cast),
          image_urls: [r.url, ...cast.map((p) => p.keyArtUrl).filter(Boolean)],
          resolution: s.settings.resolution, aspect_ratio: s.settings.aspect, duration: s.settings.duration, generate_audio: true,
        }, `${s.id}-video`, opts);
        s.state = "video";
        s.stageAt = now().toISOString();
      } catch (e) { fail(s, e instanceof Error ? e.message : String(e)); }
    } else {
      s.videoUrl = r.url;
      s.state = "done";
    }
    await db.save();
    return s;
  }
  async function advanceAll() {
    for (const s of Object.values(d.shots)) if (s.state === "frame" || s.state === "video") await advance(s.id).catch((e) => console.error("studio_advance_failed", s.id, e instanceof Error ? e.message : e));
  }
  async function getShot(wallet, id) {
    const s = d.shots[id];
    if (!s || s.wallet !== wallet) throw new StudioError("not_found", 404);
    return viewShot(await advance(id));
  }

  // Scenes (multishot)
  const viewScene = ({ id, title, shots, updatedAt, aspect }) => ({ id, title, aspect, updatedAt, shots, export: exports.get(id) ? { state: exports.get(id).state, error: exports.get(id).error } : { state: "none" } });
  async function saveScene(wallet, input = {}) {
    const id = typeof input.id === "string" && d.scenes[input.id]?.wallet === wallet ? input.id : randomUUID();
    const list = Array.isArray(input.shots) ? input.shots.slice(0, 24) : [];
    const shots = list.map((x) => ({ id: String(x?.id ?? ""), transition: pick(OPTIONS.transitions, x?.transition) ? x.transition : "cut" }));
    for (const x of shots) if (d.shots[x.id]?.wallet !== wallet) throw new StudioError("bad_shot", 400, "a shot in this scene is not yours");
    const title = typeof input.title === "string" && input.title.trim() ? input.title.trim().slice(0, 80) : "Untitled scene";
    d.scenes[id] = { id, wallet, title, shots, aspect: OPTIONS.aspects.includes(input.aspect) ? input.aspect : "16:9", updatedAt: now().toISOString() };
    exports.delete(id);
    await db.save();
    return viewScene(d.scenes[id]);
  }
  async function startExport(wallet, id) {
    const sc = d.scenes[id];
    if (!sc || sc.wallet !== wallet) throw new StudioError("not_found", 404);
    const shots = sc.shots.map((x) => d.shots[x.id]);
    if (!shots.length || shots.some((s) => s?.state !== "done")) throw new StudioError("not_ready", 409, "every shot must be finished first");
    if (!ffmpeg) throw new StudioError("export_offline", 503);
    const key = createHash("sha256").update(JSON.stringify(sc.shots) + sc.aspect).digest("hex").slice(0, 16);
    const cur = exports.get(id);
    if (cur && cur.key === key && (cur.state === "rendering" || (cur.state === "done" && existsSync(cur.file)))) return viewScene(sc);
    const job = { state: "rendering", key, file: join(exportDir, `${id}-${key}.mp4`) };
    exports.set(id, job);
    (async () => {
      const work = join(tmpdir(), `yumori-src-${randomUUID()}`);
      await mkdir(work, { recursive: true });
      await mkdir(exportDir, { recursive: true });
      try {
        const files = [];
        for (const [i, s] of shots.entries()) {
          const f = join(work, `s${i}.mp4`);
          if (download) await download(s.videoUrl, f);
          else {
            const res = await fetcher(s.videoUrl, { signal: AbortSignal.timeout(120_000) });
            if (!res.ok) throw new Error(`download ${res.status}`);
            await writeFile(f, Buffer.from(await res.arrayBuffer()));
          }
          files.push(f);
        }
        await exportScene({ files, transitions: sc.shots.slice(1).map((x) => x.transition), out: job.file, ffmpeg, aspect: sc.aspect });
        job.state = "done";
      } catch (e) {
        job.state = "failed"; job.error = String(e instanceof Error ? e.message : e).slice(0, 200);
        console.error("studio_export_failed", id, job.error);
      } finally {
        await rm(work, { recursive: true, force: true });
      }
    })();
    return viewScene(sc);
  }
  async function exportFile(wallet, id) {
    const sc = d.scenes[id];
    if (!sc || sc.wallet !== wallet) throw new StudioError("not_found", 404);
    const job = exports.get(id);
    if (!job || job.state !== "done" || !existsSync(job.file)) throw new StudioError("not_ready", 409);
    return { path: job.file, size: (await stat(job.file)).size, name: `${sc.title.replace(/[^A-Za-z0-9 _-]/g, "").trim().replace(/\s+/g, "-") || "scene"}.mp4` };
  }

  // Deposits
  async function prepareDeposit(wallet, usdIn) {
    const p = price(), amount = Number(usdIn);
    if (!chain || !BASE58.test(treasury)) throw new StudioError("deposits_offline", 503);
    if (!Number.isFinite(amount) || amount < p.minDeposit || amount > p.maxDeposit) throw new StudioError("bad_amount", 400, `deposit between $${p.minDeposit} and $${p.maxDeposit}`);
    return { transaction: await buildDeposit({ conn: chain, wallet, treasury, micro: Math.round(amount * 100) * 10_000 }) };
  }
  async function confirmDeposit(wallet, signature) {
    if (!chain) throw new StudioError("deposits_offline", 503);
    if (!/^[1-9A-HJ-NP-Za-km-z]{64,90}$/.test(String(signature))) throw new StudioError("bad_signature");
    if (d.deposits[signature]) {
      if (d.deposits[signature].wallet !== wallet) throw new StudioError("not_yours", 403);
      return { usd: usd(account(wallet).micro), credited: 0, already: true };
    }
    let tx = null;
    for (let i = 0; i < 8 && !tx; i++) {
      tx = await chain.getTransaction(signature, { commitment: "confirmed", maxSupportedTransactionVersion: 0 }).catch(() => null);
      if (!tx) await new Promise((r) => setTimeout(r, 1500));
    }
    if (!tx) throw new StudioError("not_confirmed", 409, "the transfer is not confirmed yet, try again in a moment");
    const micro = depositAmount(tx, { wallet, treasury });
    if (micro <= 0) throw new StudioError("no_deposit", 400, "that transaction did not send USDC from your wallet to the treasury");
    d.deposits[signature] = { wallet, micro, at: now().toISOString() };
    const bal = book(wallet, micro, "deposit", signature);
    await db.save();
    return { usd: usd(bal), credited: usd(micro) };
  }
  async function grant(wallet, usdIn) {
    if (!BASE58.test(String(wallet))) throw new StudioError("bad_wallet");
    const micro = Math.round(Number(usdIn) * 100) * 10_000;
    if (!Number.isFinite(micro) || micro === 0 || Math.abs(micro) > 1000 * MICRO) throw new StudioError("bad_amount");
    const bal = book(wallet, micro, "grant", "admin");
    await db.save();
    return { wallet, usd: usd(bal) };
  }

  // Holder credit: wallets that held a qualifying coin at the snapshot get free studio credit, once.
  // Who qualifies is fixed by a snapshot of every holder, taken once per STUDIO_HOLDER_SNAPSHOT label, so moving
  // the same tokens to new wallets afterwards cannot claim it again. The wallet must still hold the minimum to claim.
  d.holder ??= { snap: null, claims: {} };
  const TOKEN_PROGRAMS = ["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"];
  function holderCfg() {
    // STUDIO_HOLDER_MINTS is the $YUMORI platform coin's CA (comma-separate to add more). Unset, holder credit is off.
    const mints = (env.STUDIO_HOLDER_MINTS ? env.STUDIO_HOLDER_MINTS.split(",") : holderMints()).map((m) => String(m).trim()).filter((m) => BASE58.test(m));
    const n = (k, def) => (Number.isFinite(Number(env[k])) && env[k] !== "" && env[k] != null ? Number(env[k]) : def);
    return {
      on: mints.length > 0 && env.STUDIO_HOLDER_CREDIT !== "off",
      mints, min: n("STUDIO_HOLDER_MIN", 1_000_000), credit: n("STUDIO_HOLDER_CREDIT_USD", 5),
      budget: n("STUDIO_HOLDER_BUDGET_USD", 500), label: env.STUDIO_HOLDER_SNAPSHOT || "launch",
    };
  }
  /** Every wallet holding at least `min` (UI amount) of any of the mints, from the chain. */
  async function takeSnapshot(h) {
    const { PublicKey } = await import("@solana/web3.js");
    const wallets = {};
    for (const mint of h.mints) {
      for (const prog of TOKEN_PROGRAMS) {
        const accs = await chain.getParsedProgramAccounts(new PublicKey(prog), { filters: [{ memcmp: { offset: 0, bytes: mint } }] }).catch(() => []);
        for (const { account } of accs) {
          const info = account.data?.parsed?.info;
          const amt = Number(info?.tokenAmount?.uiAmount ?? 0);
          if (info?.owner && amt >= h.min) wallets[info.owner] = Math.max(wallets[info.owner] ?? 0, amt);
        }
      }
    }
    return { label: h.label, at: now().toISOString(), mints: h.mints, min: h.min, wallets };
  }
  let snapping = null;
  async function snapshot(h) {
    if (d.holder.snap?.label === h.label) return d.holder.snap;
    snapping ??= takeSnapshot(h).then(async (snap) => {
      d.holder.snap = snap; await db.save();
      console.log(JSON.stringify({ event: "holder_snapshot", label: snap.label, holders: Object.keys(snap.wallets).length }));
      return snap;
    }).finally(() => { snapping = null; });
    return snapping;
  }
  async function heldNow(wallet, h) {
    const { PublicKey } = await import("@solana/web3.js");
    let best = 0;
    for (const mint of h.mints) {
      const r = await chain.getParsedTokenAccountsByOwner(new PublicKey(wallet), { mint: new PublicKey(mint) }).catch(() => ({ value: [] }));
      for (const { account } of r.value) best = Math.max(best, Number(account.data?.parsed?.info?.tokenAmount?.uiAmount ?? 0));
    }
    return best;
  }
  const spent = () => Object.values(d.holder.claims).reduce((t, c) => t + c.micro, 0);
  function holderStatus(wallet) {
    const h = holderCfg();
    if (!h.on) return { on: false };
    const c = d.holder.claims[wallet];
    const left = h.budget * MICRO - spent();
    return {
      on: true, credit: h.credit, min: h.min, mints: h.mints, claimed: Boolean(c), claimedUsd: c ? usd(c.micro) : 0,
      snapshot: d.holder.snap?.label === h.label ? d.holder.snap.at : null,
      inSnapshot: d.holder.snap?.label === h.label ? Boolean(d.holder.snap.wallets[wallet]) : null,
      open: left >= h.credit * MICRO,
    };
  }
  async function claimHolder(wallet) {
    const h = holderCfg();
    if (!h.on) throw new StudioError("holder_off", 404, "holder credit is not running");
    if (!chain) throw new StudioError("chain_offline", 503, "can't check holdings right now, try again soon");
    if (d.holder.claims[wallet]) throw new StudioError("already_claimed", 409, "this wallet already claimed its holder credit");
    const micro = Math.round(h.credit * 100) * 10_000;
    if (spent() + micro > h.budget * MICRO) throw new StudioError("holder_budget_done", 410, "all holder credit has been claimed");
    const snap = await snapshot(h);
    if (!snap.wallets[wallet]) throw new StudioError("not_holder", 403, `this wallet wasn't holding ${h.min.toLocaleString("en-US")}+ $YUMORI at the snapshot`);
    const now_ = await heldNow(wallet, h);
    if (now_ < h.min) throw new StudioError("not_holding", 403, `hold at least ${h.min.toLocaleString("en-US")} $YUMORI to claim`);
    d.holder.claims[wallet] = { micro, at: now().toISOString(), held: now_ };
    const bal = book(wallet, micro, "holder", h.label);
    await db.save();
    return { usd: usd(bal), credited: usd(micro) };
  }

  function config(castList) {
    const p = price();
    return {
      live: configured, deposits: Boolean(chain && BASE58.test(treasury)), exports: Boolean(ffmpeg),
      treasury, usdcMint: USDC_MINT, pricing: p,
      holder: (({ on, mints, min, credit }) => ({ on, mints, min, credit }))(holderCfg()),
      options: OPTIONS, cast: castList,
    };
  }

  return { nonce, session, auth, me, order, getShot, advanceAll, saveScene, startExport, exportFile, prepareDeposit, confirmDeposit, grant, claimHolder, holderStatus, config, uploadRef, refImage, quote: (input) => ({ usd: usd(quote(normaliseShot(input), price())) }) };
}

export const streamFile = (path) => createReadStream(path);
