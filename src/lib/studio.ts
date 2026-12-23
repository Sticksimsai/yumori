// Client for Yumori Studio. Sign-in is a signed message; the API returns a
// bearer token kept in localStorage for that wallet.
import { API, get, post } from "./remote";
import { connectedWallet, connectWallet, signAndSend, signMessage } from "./wallet";

export type Opt = [string, string, ...string[]];
export type StudioConfig = {
  live: boolean; open?: boolean; paused?: boolean; deposits: boolean; exports: boolean; treasury: string; usdcMint: string;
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
export type Shot = { id: string; settings: ShotSettings; state: "frame" | "video" | "done" | "failed"; frameUrl?: string; videoUrl?: string; usd: number; error?: string; reason?: { code: string; title: string; tip: string }; createdAt: string; startedAt?: string; stageAt?: string; queued?: boolean; refunded: boolean };
export type SceneShot = { id: string; transition: string };
export type Scene = { id: string; title: string; aspect: string; updatedAt: string; shots: SceneShot[]; export: { state: string; error?: string } };
export type HolderStatus = { on: boolean; credit?: number; min?: number; mints?: string[]; claimed?: boolean; claimedUsd?: number; snapshot?: string | null; inSnapshot?: boolean | null; open?: boolean };
export type Me = { wallet: string; usd: number; ledger: { at: string; usd: number; why: string; ref: string }[]; shots: Shot[]; scenes: Scene[]; holder?: HolderStatus };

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

/** Sign a fresh login message with the connected wallet and keep the session token for that wallet. */
let signing: Promise<void> | null = null;
function freshSession(wallet: string) {
  return (signing ??= (async () => {
    try {
      const { message } = await post<{ message: string }>("/v1/studio/nonce", { wallet });
      const signature = await signMessage(message);
      const out = await post<{ token: string }>("/v1/studio/session", { wallet, message, signature });
      try { localStorage.setItem(KEY + wallet, out.token); } catch { /* private mode */ }
    } finally { signing = null; }
  })());
}
export const forgetSession = (wallet?: string | null) => { const w = wallet ?? connectedWallet()?.address; try { if (w) localStorage.removeItem(KEY + w); } catch { /* private mode */ } };

// Only actions the user takes (POSTs) may ask the wallet to sign; background reads never pop anything up.
async function authed<T>(path: string, body?: unknown, retry = body !== undefined): Promise<T> {
  const t = token();
  const wallet = connectedWallet()?.address;
  // No session yet, or the server forgot it (expired, or the service restarted): ask the wallet to sign once and carry on.
  if (!t && wallet && retry) { await freshSession(wallet); return authed<T>(path, body, false); }
  const res = await fetch(`${API}${path}`, body === undefined
    ? { headers: { authorization: `Bearer ${t}` } }
    : { method: "POST", headers: { authorization: `Bearer ${t}`, "content-type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (res.status === 401) { forgetSession(wallet); window.dispatchEvent(new Event("yumori:signed-out")); }
  if (res.status === 401 && wallet && retry) {
    await freshSession(wallet);
    return authed<T>(path, body, false);
  }
  if (!res.ok) throw Object.assign(new Error(json.detail ?? json.error ?? `HTTP ${res.status}`), { code: json.error });
  return json as T;
}

// A sent transfer is remembered until it is credited, so closing the page can't lose it. The server also looks for it by itself.
const PENDING = "yumori.studio.deposit.";
const pendingDeposit = () => { const w = connectedWallet()?.address; try { return w ? localStorage.getItem(PENDING + w) : null; } catch { return null; } };
const keepPending = (sig: string | null) => { const w = connectedWallet()?.address; try { if (w) { if (sig) localStorage.setItem(PENDING + w, sig); else localStorage.removeItem(PENDING + w); } } catch { /* storage can be off */ } };
async function confirmDeposit(signature: string, tries = 6): Promise<{ usd: number; credited: number }> {
  for (let i = 1; ; i++) {
    try {
      const r = await authed<{ usd: number; credited: number }>("/v1/studio/deposit/confirm", { signature });
      keepPending(null);
      return r;
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === "no_deposit" || code === "not_yours" || code === "bad_signature") { keepPending(null); throw e; }
      if (i >= tries) throw new Error("Your USDC was sent. It's taking longer than usual to confirm, and it will be added to your credit by itself within a few minutes.");
      await new Promise((ok) => setTimeout(ok, 5000));
    }
  }
}

export const studioApi = {
  config: () => get<StudioConfig>("/v1/studio/config"),
  /** Connect if needed, then sign in with a signed message (once per wallet, per week). */
  async signIn() {
    const wallet = connectedWallet()?.address ?? (await connectWallet("Connect a wallet to use Yumori Studio."));
    if (!token()) await freshSession(wallet);
    return authed<Me>("/v1/studio/me");
  },
  /** Sign out of the studio on this browser (the wallet stays connected unless you also disconnect it). */
  signOut: () => forgetSession(),
  /** Only reads the account if a session already exists; never asks the wallet to sign. */
  async quietMe() { return token() ? authed<Me>("/v1/studio/me", undefined, false) : null; },
  me: () => authed<Me>("/v1/studio/me"),
  order: (shot: ShotSettings) => authed<Shot>("/v1/studio/shots", { shot }),
  /** Upload a reference image (already a small JPEG data URL) for this wallet's shots. */
  uploadRef: (image: string) => authed<{ id: string; ref: string; url: string | null }>("/v1/studio/refs", { image }),
  shot: (id: string) => authed<Shot>(`/v1/studio/shots/${id}`),
  saveScene: (scene: { id?: string; title: string; aspect: string; shots: SceneShot[] }) => authed<Scene>("/v1/studio/scenes", scene),
  exportScene: (id: string) => authed<Scene>(`/v1/studio/scenes/${id}/export`, {}),
  /** Take a shot that hasn't started out of the line; its price comes back. */
  cancel: (id: string) => authed<Shot>(`/v1/studio/shots/${id}/cancel`, {}),
  shotUrl: (id: string) => `${API}/v1/studio/shots/${id}/file.mp4?token=${encodeURIComponent(token() ?? "")}`,
  exportUrl: (id: string) => `${API}/v1/studio/scenes/${id}/export.mp4?token=${encodeURIComponent(token() ?? "")}`,
  /** Holder credit: free studio balance for wallets that held a Yumori coin at the snapshot. Once per wallet. */
  claimHolder: () => authed<{ usd: number; credited: number }>("/v1/studio/holder/claim", {}),
  async deposit(usd: number) {
    const { transaction } = await authed<{ transaction: string }>("/v1/studio/deposit/prepare", { usd });
    const [signature] = await signAndSend([transaction]);
    keepPending(signature);
    return confirmDeposit(signature);
  },
  /** A transfer that was sent but not credited yet (the page was closed, or the connection dropped): finish it. */
  async finishDeposit() { const s = pendingDeposit(); return s && token() ? confirmDeposit(s, 2) : null; },
};

/** The price shown on the Generate button, computed the same way the API does. */
/** Takes over 15 seconds are only made in 1080p. */
export const lengthFor = (duration: number, resolution: string) => Math.min(duration, resolution === "1080p" ? 30 : 15);
export function priceOf(s: ShotSettings, cfg: StudioConfig) {
  const p = cfg.pricing;
  const usd = p.perSecond * lengthFor(s.duration, s.resolution) * (p.resolution[s.resolution] ?? 1) + p.frame + (s.lines.some((l) => l.jp.trim()) || (s.narrator && s.narrator.voice !== "none" && s.narrator.text.trim()) ? p.voice : 0);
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
 * Scene presets: a ready-made, fully directed shot. Picking one writes its prompt (with the
 * chosen cast's names put in for {A} and {B}) and sets the camera, motion and atmosphere it needs. Every
 * setting stays editable afterwards. The example image for each lives at /studio/scenes/<id>.jpg.
 */
export type ScenePreset = {
  id: string; name: string; jp: string; cat: "Action" | "Camera" | "Drama" | "Atmosphere"; blurb: string; prompt: string; cast: number;
  set: Partial<ShotSettings>; size: "xl" | "wide" | "tall" | "sq"; video?: string;
};
export const SCENE_CATS = ["Action", "Camera", "Drama", "Atmosphere"] as const;
/**
 * Eight scene presets, each a fully directed shot rather than a one-liner: what happens, how the camera
 * moves through it, the effects and the feel. {A} and {B} become the cast's names. Each has a looping
 * example clip at /studio/scenes/<id>.mp4 (falling back to the still) and a tile size for the bento grid.
 */
export const SCENE_PRESETS: ScenePreset[] = [
  { id: "showdown", name: "Fight showdown", jp: "決戦", cat: "Action", cast: 2, size: "xl", blurb: "Two rivals charge and collide in a shockwave",
    prompt: "{A} and {B} stand at opposite ends of a cracked rooftop arena at sunset, then launch at each other at full speed. They collide in mid-air and a ring shockwave of {A}'s energy against {B}'s tears outward, lifting rubble, glass and embers. The camera orbits low around the impact as the frame freezes for one black-and-white impact frame, then snaps back to speed as both skid apart.",
    set: { angle: "low", move: "orbit", lens: "24", intensity: "sakuga", speed: "ramp", mood: "epic", weather: "wind", particles: "embers", time: "dusk", lighting: "rim", duration: 8, framing: "ws" } },
  { id: "clash", name: "Impact clash", jp: "激突", cat: "Action", cast: 2, size: "wide", blurb: "Fists meet, time freezes, the world breaks",
    prompt: "{A}'s fist meets {B}'s at the centre of the frame. Time slows almost to a stop: sparks hang in the air, a white shockwave ring spreads, hair and sleeves ripple in slow motion while the camera crash-zooms in on the point of contact. Then everything snaps back to full speed and both are blown backwards through a stone wall.",
    set: { angle: "eye", move: "crash_zoom", lens: "35", intensity: "sakuga", speed: "ramp", mood: "tense", particles: "sparks", lighting: "rim", duration: 5, framing: "ms" } },
  { id: "powerup", name: "Power-up", jp: "覚醒", cat: "Action", cast: 1, size: "tall", blurb: "The aura erupts and the ground gives way",
    prompt: "{A} closes their eyes and the air goes still. Then their aura erupts: a column of light rises around them, hair and coat lift upward, the ground cracks in a spreading web and rocks float into the air. Their eyes snap open, glowing, as the camera cranes up from a low angle into the storm above.",
    set: { angle: "low", move: "crane_up", lens: "24", intensity: "sakuga", speed: "normal", mood: "epic", volumetrics: "rays", weather: "storm", particles: "embers", duration: 8, framing: "fs" } },
  { id: "chase", name: "Rooftop chase", jp: "追跡", cat: "Action", cast: 1, size: "sq", blurb: "A sprint and a leap across a neon city",
    prompt: "{A} sprints across neon-lit rooftops at night, vaulting vents and water tanks, then leaps the gap between two towers. The FPV camera chases right behind and dives over the edge with them, city lights streaking far below, before they land rolling on the next roof.",
    set: { angle: "wide", move: "fpv", lens: "24", intensity: "dynamic", speed: "normal", mood: "tense", time: "night", lighting: "neon", duration: 8, framing: "ws" } },
  { id: "eyes", name: "Eye close-up", jp: "眼", cat: "Camera", cast: 1, size: "wide", blurb: "Resolve, told in one look",
    prompt: "Extreme close-up on {A}'s eyes. A flame is reflected in each iris and flickers higher as their eyes slowly narrow with resolve. Loose strands of hair drift across the frame; the camera pushes in until one eye fills the screen.",
    set: { angle: "closeup", move: "dolly_in", lens: "85", intensity: "gentle", speed: "slow", mood: "tense", lighting: "rim", duration: 5, framing: "ecu" } },
  { id: "standoff", name: "Stand-off", jp: "睨み合い", cat: "Drama", cast: 2, size: "sq", blurb: "Silence before the first move",
    prompt: "{A} and {B} stand far apart on a rooftop at sunset, facing each other in silence. A long scarf and their coats whip in the wind, dust and petals blow between them, clouds drift across the sun. Nobody moves until a single drop of sweat falls.",
    set: { angle: "wide", move: "static", lens: "135", intensity: "gentle", speed: "normal", mood: "tense", weather: "wind", particles: "petals", time: "dusk", lighting: "golden", duration: 8, framing: "ews" } },
  { id: "rain", name: "Rain confession", jp: "雨", cat: "Drama", cast: 2, size: "tall", blurb: "Under one streetlamp, the words finally come",
    prompt: "Heavy rain at night. {A} and {B} stand close under a single streetlamp, soaked, neon reflections rippling in the puddles around their feet. {A} says something quietly; {B}'s expression breaks, and they lean their foreheads together as the camera slowly dollies in.",
    set: { angle: "eye", move: "dolly_in", lens: "85", intensity: "gentle", speed: "slow", mood: "tender", weather: "rain", time: "night", lighting: "neon", duration: 8, framing: "two" } },
  { id: "reveal", name: "Crane reveal", jp: "全景", cat: "Atmosphere", cast: 1, size: "wide", blurb: "Pull back to show the whole world",
    prompt: "Start close on {A} standing on a ledge, then the camera rises and pulls back over a vast ruined city reclaimed by forest. Morning haze drifts between the towers, god rays break through the clouds and a flock of birds lifts off the rooftops, revealing how small they are in this world.",
    set: { angle: "wide", move: "crane_up", lens: "24", intensity: "gentle", speed: "normal", mood: "serene", fog: "haze", volumetrics: "rays", time: "dawn", duration: 10, framing: "ews" } },
];
/** The preset's prompt with the chosen cast's names in it ("someone" when no one is cast yet). */
export const presetPrompt = (p: ScenePreset, names: string[]) => {
  const t = p.prompt.replace(/\{A\}/g, names[0] ?? "a lone fighter").replace(/\{B\}/g, names[1] ?? "their rival");
  return t.charAt(0).toUpperCase() + t.slice(1);
};
