// Client for Yumori Studio. Sign-in is a signed message; the API returns a
// bearer token kept in localStorage for that wallet.
import { API, get, post } from "./remote";
import { connectedWallet, connectWallet, signAndSend, signMessage } from "./wallet";

export type Opt = [string, string, ...string[]];
export type StudioConfig = {
  live: boolean; deposits: boolean; exports: boolean; treasury: string; usdcMint: string;
  pricing: { perSecond: number; resolution: Record<string, number>; frame: number; voice: number; minDeposit: number; maxDeposit: number };
  options: {
    locations: Opt[]; times: Opt[]; weather: Opt[]; moods: Opt[]; angles: Opt[]; moves: Opt[]; lenses: Opt[]; intensity: Opt[]; speeds: Opt[]; styles: Opt[];
    emotions: Opt[]; durations: number[]; resolutions: string[]; aspects: string[]; transitions: Opt[];
    fog: Opt[]; haze: Opt[]; volumetrics: Opt[]; lighting: Opt[]; textures: Opt[]; particles: Opt[];
    framing?: Opt[]; narrators?: Opt[];
  };
  cast: { id: string; name: string; avatar: string; kind: "original" | "launched"; ticker?: string }[];
};
export type Line = { speaker: string; jp: string; en: string; emotion: string };
export type ShotSettings = {
  prompt: string; location: string; time: string; weather: string; mood: string; angle: string; move: string; lens: string;
  intensity: string; speed: string; style: string; duration: number; resolution: string; aspect: string; cast: string[]; lines: Line[]; lipSync: boolean;
  fog: string; haze: string; volumetrics: string; lighting: string; texture: string; particles: string;
  framing?: string; narrator?: { voice: string; text: string } | null; refs?: string[];
};
export type Shot = { id: string; settings: ShotSettings; state: "frame" | "video" | "done" | "failed"; frameUrl?: string; videoUrl?: string; usd: number; error?: string; createdAt: string; refunded: boolean };
export type SceneShot = { id: string; transition: string };
export type Scene = { id: string; title: string; aspect: string; updatedAt: string; shots: SceneShot[]; export: { state: string; error?: string } };
export type Me = { wallet: string; usd: number; ledger: { at: string; usd: number; why: string; ref: string }[]; shots: Shot[]; scenes: Scene[] };

export const DEFAULT_SHOT: ShotSettings = {
  prompt: "", location: "custom", time: "night", weather: "clear", mood: "epic", angle: "eye", move: "dolly_in", lens: "35",
  intensity: "dynamic", speed: "normal", style: "cel", duration: 5, resolution: "720p", aspect: "16:9", cast: [], lines: [], lipSync: true,
  fog: "none", haze: "neutral", volumetrics: "off", lighting: "natural", texture: "clean", particles: "none",
};

/** Angles the preset sets were rendered from; the rest borrow the closest render. */
export const SET_ANGLES = ["low", "eye", "high", "bird", "dutch", "wide"] as const;
const RENDER_ANGLE: Record<string, string> = { ots: "eye", closeup: "eye" };
/** The previz render of a preset set, served with the site. */
export const setImage = (location: string, time: string, angle: string) =>
  location === "custom" ? "" : `/studio/sets/${location}-${time === "night" || time === "dusk" ? "night" : "day"}-${RENDER_ANGLE[angle] ?? angle}.jpg`;

const KEY = "yumori.studio.token.";
export const token = () => { const w = connectedWallet()?.address; try { return w ? localStorage.getItem(KEY + w) : null; } catch { return null; } };

async function authed<T>(path: string, body?: unknown): Promise<T> {
  const t = token();
  const res = await fetch(`${API}${path}`, body === undefined
    ? { headers: { authorization: `Bearer ${t}` } }
    : { method: "POST", headers: { authorization: `Bearer ${t}`, "content-type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.detail ?? json.error ?? `HTTP ${res.status}`), { code: json.error });
  return json as T;
}

export const studioApi = {
  config: () => get<StudioConfig>("/v1/studio/config"),
  /** Connect if needed, then sign in with a signed message (once per wallet, per week). */
  async signIn() {
    const wallet = connectedWallet()?.address ?? (await connectWallet("Connect a wallet to use Yumori Studio."));
    if (token()) {
      try { return await authed<Me>("/v1/studio/me"); } catch { /* expired: sign in again */ }
    }
    const { message } = await post<{ message: string }>("/v1/studio/nonce", { wallet });
    const signature = await signMessage(message);
    const out = await post<{ token: string }>("/v1/studio/session", { wallet, message, signature });
    try { localStorage.setItem(KEY + wallet, out.token); } catch { /* private mode */ }
    return authed<Me>("/v1/studio/me");
  },
  me: () => authed<Me>("/v1/studio/me"),
  order: (shot: ShotSettings) => authed<Shot>("/v1/studio/shots", { shot }),
  /** Upload a reference image (already a small JPEG data URL) for this wallet's shots. */
  uploadRef: (image: string) => authed<{ id: string; ref: string; url: string | null }>("/v1/studio/refs", { image }),
  shot: (id: string) => authed<Shot>(`/v1/studio/shots/${id}`),
  saveScene: (scene: { id?: string; title: string; aspect: string; shots: SceneShot[] }) => authed<Scene>("/v1/studio/scenes", scene),
  exportScene: (id: string) => authed<Scene>(`/v1/studio/scenes/${id}/export`, {}),
  exportUrl: (id: string) => `${API}/v1/studio/scenes/${id}/export.mp4?token=${encodeURIComponent(token() ?? "")}`,
  async deposit(usd: number) {
    const { transaction } = await authed<{ transaction: string }>("/v1/studio/deposit/prepare", { usd });
    const [signature] = await signAndSend([transaction]);
    return authed<{ usd: number; credited: number }>("/v1/studio/deposit/confirm", { signature });
  },
};

/** The price shown on the Generate button, computed the same way the API does. */
export function priceOf(s: ShotSettings, cfg: StudioConfig) {
  const p = cfg.pricing;
  const usd = p.perSecond * s.duration * (p.resolution[s.resolution] ?? 1) + p.frame + (s.lines.some((l) => l.jp.trim()) || (s.narrator && s.narrator.voice !== "none" && s.narrator.text.trim()) ? p.voice : 0);
  return Math.round(usd * 100) / 100;
}

/** Sets built from Sketchfab models (CC BY): the credit shown with them. */
export const SET_CREDITS: Record<string, { model: string; author: string; url: string }> = {
  festival: { model: "Stylized Little Japanese Town Street", author: "Michał Solarek", url: "https://sketchfab.com/3d-models/none-200fc33b8a2b4da98e71590feeb255a8" },
  "train-platform": { model: "Train Ride", author: "Desant_Art", url: "https://sketchfab.com/3d-models/none-afdc6230cfe24e3ea66a364ba93dec90" },
  forest: { model: "landscape forest & mountains", author: "dasy444", url: "https://sketchfab.com/3d-models/none-94809d21d7aa4cfe9b658a111b35a42c" },
  classroom: { model: "Anime Class Room", author: "AnixMoonLight", url: "https://sketchfab.com/3d-models/none-4faa1d57304d446995bc3a01af763239" },
};

/**
 * Scene presets: a ready-made shot like Higgsfield's preset gallery. Picking one writes its prompt (with the
 * chosen cast's names put in for {A} and {B}) and sets the camera, motion and atmosphere it needs. Every
 * setting stays editable afterwards. The example image for each lives at /studio/scenes/<id>.jpg.
 */
export type ScenePreset = { id: string; name: string; jp: string; cat: "Action" | "Camera" | "Drama" | "Atmosphere"; blurb: string; prompt: string; cast: number; set: Partial<ShotSettings> };
export const SCENE_CATS = ["Action", "Camera", "Drama", "Atmosphere"] as const;
export const SCENE_PRESETS: ScenePreset[] = [
  { id: "showdown", name: "Fight showdown", jp: "決戦", cat: "Action", cast: 2, blurb: "Two fighters charge, energies collide",
    prompt: "{A} and {B} face off across the battlefield, then charge and clash; a shockwave tears up the ground between them.",
    set: { angle: "low", move: "orbit", lens: "24", intensity: "sakuga", speed: "ramp", mood: "epic", weather: "wind", particles: "embers", time: "dusk", duration: 8 } },
  { id: "clash", name: "Impact clash", jp: "激突", cat: "Action", cast: 2, blurb: "Fists meet, the frame freezes",
    prompt: "{A} and {B} collide mid-air; the moment of impact freezes in a burst of sparks and a ring shockwave, then explodes back to speed.",
    set: { angle: "eye", move: "crash_zoom", lens: "35", intensity: "sakuga", speed: "slow", mood: "tense", particles: "sparks", duration: 5 } },
  { id: "powerup", name: "Power-up", jp: "覚醒", cat: "Action", cast: 1, blurb: "Aura flares, the ground breaks",
    prompt: "{A} powers up: an aura flares around them, hair and clothes lift, the ground cracks and rocks float upward.",
    set: { angle: "low", move: "crane_up", lens: "24", intensity: "sakuga", speed: "normal", mood: "epic", volumetrics: "rays", weather: "storm", duration: 6 } },
  { id: "chase", name: "Rooftop chase", jp: "追跡", cat: "Action", cast: 1, blurb: "A sprint and a leap across the city",
    prompt: "{A} sprints across the rooftops and leaps a wide gap, the city lights streaking past below.",
    set: { angle: "wide", move: "fpv", lens: "24", intensity: "dynamic", speed: "normal", mood: "tense", time: "night", lighting: "neon", duration: 6 } },
  { id: "finisher", name: "Finishing blow", jp: "必殺", cat: "Action", cast: 1, blurb: "Bullet time on the final hit",
    prompt: "{A} lands the finishing blow; the moment freezes in bullet time as the camera sweeps around it, then everything breaks apart.",
    set: { angle: "dutch", move: "bullet_time", lens: "35", intensity: "sakuga", speed: "ramp", mood: "epic", weather: "rain", duration: 6 } },
  { id: "standoff", name: "Stand-off", jp: "睨み合い", cat: "Action", cast: 2, blurb: "Silence before the first move",
    prompt: "{A} and {B} stand far apart, facing each other in silence; wind and dust blow between them and neither moves.",
    set: { angle: "wide", move: "static", lens: "135", intensity: "gentle", speed: "normal", mood: "tense", weather: "wind", particles: "dust", time: "dusk", lighting: "golden", duration: 5 } },
  { id: "eyes", name: "Eye close-up", jp: "眼", cat: "Camera", cast: 1, blurb: "Resolve, in one look",
    prompt: "Extreme close-up on {A}'s eyes as they narrow with resolve, light glinting in the iris.",
    set: { angle: "closeup", move: "dolly_in", lens: "85", intensity: "gentle", speed: "normal", mood: "tense", lighting: "rim", duration: 4 } },
  { id: "hero", name: "Hero shot", jp: "英雄", cat: "Camera", cast: 1, blurb: "Low and wide against the sky",
    prompt: "{A} stands on a cliff edge against a vast sky, coat billowing, looking down at the battlefield below.",
    set: { angle: "low", move: "dolly_in", lens: "14", intensity: "dynamic", speed: "normal", mood: "epic", time: "dusk", lighting: "golden", volumetrics: "rays", duration: 5 } },
  { id: "ots", name: "Over the shoulder", jp: "肩越し", cat: "Camera", cast: 2, blurb: "A conversation with weight",
    prompt: "Over {A}'s shoulder toward {B}, who speaks quietly; {A} does not turn around.",
    set: { angle: "ots", move: "static", lens: "50", intensity: "gentle", speed: "normal", mood: "tense", weather: "rain", time: "night", duration: 5 } },
  { id: "vertigo", name: "Dolly zoom", jp: "戦慄", cat: "Camera", cast: 1, blurb: "The moment they realise",
    prompt: "{A} realises the danger behind them; the world stretches away in a vertigo dolly zoom while they stay frozen.",
    set: { angle: "eye", move: "dolly_zoom", lens: "35", intensity: "gentle", speed: "normal", mood: "eerie", haze: "toxic", time: "night", duration: 5 } },
  { id: "reveal", name: "Crane reveal", jp: "全景", cat: "Camera", cast: 1, blurb: "Pull back to show the world",
    prompt: "The camera rises and pulls back from {A} to reveal the vast world around them.",
    set: { angle: "wide", move: "crane_up", lens: "24", intensity: "gentle", speed: "normal", mood: "serene", fog: "haze", volumetrics: "rays", time: "dawn", duration: 8 } },
  { id: "rain", name: "Rain confession", jp: "雨", cat: "Drama", cast: 2, blurb: "Under one streetlamp",
    prompt: "{A} and {B} stand close under a single streetlamp in heavy rain; one of them says something that changes everything.",
    set: { angle: "eye", move: "dolly_in", lens: "85", intensity: "gentle", speed: "slow", mood: "tender", weather: "rain", time: "night", lighting: "neon", duration: 6 } },
  { id: "farewell", name: "Farewell", jp: "別れ", cat: "Drama", cast: 2, blurb: "Walking away at sunset",
    prompt: "{A} walks away down a long path at sunset while {B} watches, one hand half raised.",
    set: { angle: "wide", move: "dolly_out", lens: "50", intensity: "gentle", speed: "normal", mood: "tender", weather: "sakura", lighting: "golden", time: "dusk", duration: 8 } },
  { id: "flashback", name: "Flashback", jp: "回想", cat: "Drama", cast: 1, blurb: "A faded memory",
    prompt: "A faded memory: {A} as a child, a moment that made them who they are, the light warm and overexposed.",
    set: { angle: "eye", move: "handheld", lens: "50", intensity: "gentle", speed: "slow", mood: "tender", haze: "warm", texture: "grain", style: "retro", duration: 6 } },
  { id: "training", name: "Training montage", jp: "修行", cat: "Drama", cast: 1, blurb: "Fail, get up, until it works",
    prompt: "{A} trains from dawn to dusk, failing and getting up again, until one strike finally lands.",
    set: { angle: "eye", move: "whip_pan", lens: "35", intensity: "dynamic", speed: "ramp", mood: "epic", time: "dawn", duration: 8 } },
  { id: "aftermath", name: "Aftermath", jp: "余韻", cat: "Atmosphere", cast: 1, blurb: "Dust settles, light breaks",
    prompt: "After the battle, {A} stands alone in the ruins as the dust settles and light breaks through the clouds.",
    set: { angle: "high", move: "crane_up", lens: "24", intensity: "gentle", speed: "slow", mood: "serene", particles: "dust", volumetrics: "rays", duration: 6 } },
  { id: "arrival", name: "Arrival", jp: "登場", cat: "Atmosphere", cast: 1, blurb: "Out of the fog, eyes first",
    prompt: "{A} walks out of dense fog toward the camera, a silhouette first, eyes glowing.",
    set: { angle: "low", move: "dolly_out", lens: "35", intensity: "gentle", speed: "normal", mood: "eerie", fog: "dense", time: "night", duration: 5 } },
  { id: "backtoback", name: "Back to back", jp: "背中合わせ", cat: "Atmosphere", cast: 2, blurb: "Surrounded, fighting together",
    prompt: "{A} and {B} stand back to back, surrounded by enemies, then strike out together.",
    set: { angle: "eye", move: "orbit", lens: "35", intensity: "sakuga", speed: "normal", mood: "epic", particles: "embers", lighting: "rim", duration: 6 } },
];
/** The preset's prompt with the chosen cast's names in it ("someone" when no one is cast yet). */
export const presetPrompt = (p: ScenePreset, names: string[]) => {
  const t = p.prompt.replace(/\{A\}/g, names[0] ?? "a lone fighter").replace(/\{B\}/g, names[1] ?? "their rival");
  return t.charAt(0).toUpperCase() + t.slice(1);
};
