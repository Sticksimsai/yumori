// Client for Yume Studio. Sign-in is a signed message; the API returns a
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
  intensity: "dynamic", speed: "normal", style: "drawn", duration: 5, resolution: "720p", aspect: "16:9", cast: [], lines: [], lipSync: true,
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
    const wallet = connectedWallet()?.address ?? (await connectWallet("Connect a wallet to use Yume Studio."));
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
  /** Holder credit: free studio balance for wallets that held a Yume coin at the snapshot. Once per wallet. */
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
 * Scene presets: a ready-made, fully directed shot. Picking one writes its prompt (with the chosen cast's names
 * put in for {A} and {B}) and sets the camera, motion and atmosphere it needs; everything stays editable.
 * Each is one place, one clear action and one camera path, because that is what comes out best. Each has a
 * looping example at /studio/scenes/<id>.mp4, its still at <id>.jpg, and a tile size for the grid.
 */
export type ScenePreset = {
  id: string; name: string; jp: string; cat: "Action" | "Camera" | "Drama" | "Atmosphere"; blurb: string; prompt: string; cast: number;
  /** Who {B} is when only one character is cast. */
  other?: string; set: Partial<ShotSettings>; size: "xl" | "wide" | "tall" | "sq"; video?: string;
};
export const SCENE_CATS = ["Action", "Camera", "Drama", "Atmosphere"] as const;
export const SCENE_PRESETS: ScenePreset[] = [
  { id: "run", name: "The run-up", jp: "疾走", cat: "Action", cast: 1, size: "xl", blurb: "A walk, a sprint, one hit. The camera never leaves their side",
    prompt: "{A} walks out of deep shadow along a wet wooden floor past tall stone arches, head down, breathing hard. Their eyes lift to something ahead and they break into a full sprint, coat streaming flat, water kicking up at every step. They plant one foot and land a single punch on a colossal bronze bell. It shudders and swings away; dust and rain rush out along the floor, and lightning fills the arches behind them.",
    set: { angle: "eye", move: "tracking", lens: "35", intensity: "sakuga", speed: "normal", mood: "epic", weather: "storm", time: "night", duration: 10, framing: "fs" } },
  { id: "awake", name: "Last one awake", jp: "独り", cat: "Drama", cast: 1, size: "tall", blurb: "A whole street falls asleep around them",
    prompt: "{A} walks toward the camera through a crowded night market in the rain. A deep bell tolls far away. Behind them, wave after wave, people close their eyes and sink softly to sleep where they stand, and the lanterns go out one by one toward the camera. {A} alone stays on their feet in the dark, silent street, rain running off their hair, and walks right up to the lens.",
    set: { angle: "eye", move: "dolly_out", lens: "50", intensity: "gentle", speed: "normal", mood: "eerie", weather: "rain", time: "night", duration: 10, framing: "ms" } },
  { id: "chase", name: "Beside the train", jp: "追跡", cat: "Action", cast: 1, size: "sq", blurb: "Flat out along a moving night train",
    prompt: "{A} sprints along a narrow raised walkway beside a moving night train, lit windows streaking past behind them. The camera runs right beside them at their speed. They vault a railing without slowing, coat flying, glance back once, then pull ahead.",
    set: { angle: "eye", move: "tracking", lens: "35", intensity: "dynamic", speed: "normal", mood: "tense", weather: "rain", time: "night", duration: 5, framing: "fs" } },
  { id: "standoff", name: "Stand-off", jp: "睨み合い", cat: "Drama", cast: 2, other: "a tall rival", size: "sq", blurb: "Silence before the first move",
    prompt: "{A} stands close to the camera, seen over their shoulder, in a huge field of silver grass under towering summer clouds. {B} faces them from far across the field. Wind rolls through the grass in waves and lifts their hair and coats. {A}'s fingers shift very slightly. Neither moves.",
    set: { angle: "ots", move: "tracking", lens: "50", intensity: "gentle", speed: "normal", mood: "tense", weather: "wind", time: "day", lighting: "golden", duration: 5, framing: "ws" } },
  { id: "storm", name: "One against many", jp: "墨嵐", cat: "Action", cast: 1, size: "wide", blurb: "They close in from both sides. It doesn't go well for them",
    prompt: "{A} stands calmly on an arched bridge over a black river under a full moon as masked white figures close in from both ends. {A} closes one hand and the river rises on both sides in two huge waves of ink that curl over the bridge. {A} turns once, slowly, and the waves sweep the figures away; they burst into loose sheets of blank paper that spiral up into the night.",
    set: { angle: "low", move: "orbit", lens: "24", intensity: "sakuga", speed: "normal", mood: "epic", lighting: "moon", time: "night", duration: 10, framing: "fs" } },
  { id: "showdown", name: "Duel on the water", jp: "決戦", cat: "Action", cast: 2, other: "their rival", size: "wide", blurb: "Two rivals, one clash, a ring of water",
    prompt: "{A} and {B} dash toward each other from both sides of a flooded stone courtyard at dusk, wooden practice swords drawn back. The camera glides low between them and turns a quarter around as the swords meet with a crack. A ring of water leaps up around them and hangs in the air, both locked blade to blade, clothes blown back.",
    set: { angle: "low", move: "orbit", lens: "35", intensity: "sakuga", speed: "ramp", mood: "epic", time: "dusk", duration: 5, framing: "ws" } },
  { id: "flight", name: "It takes flight", jp: "折鶴", cat: "Atmosphere", cast: 1, size: "tall", blurb: "Something small comes alive, and the camera chases it",
    prompt: "{A} folds a sheet of white paper into a crane with quick, precise fingers, leans in close and breathes on it. The crane opens its wings and shoots off the table. The camera races after it between hanging sheets of paper that fold themselves into more cranes, out through a round window and up toward an enormous full moon.",
    set: { angle: "eye", move: "fpv", lens: "35", intensity: "dynamic", speed: "normal", mood: "serene", time: "night", lighting: "moon", duration: 10, framing: "mcu" } },
  { id: "eyes", name: "Eye close-up", jp: "眼", cat: "Camera", cast: 1, size: "sq", blurb: "Everything said in one look",
    prompt: "Close on {A}'s face in the rain, tired and still. Water runs through their hair and down their cheek. They look just past the camera, breathe out, and their eyes harden as they walk forward until one eye fills the frame.",
    set: { angle: "closeup", move: "dolly_in", lens: "85", intensity: "gentle", speed: "normal", mood: "tense", weather: "rain", time: "night", duration: 5, framing: "ecu" } },
  { id: "rain", name: "Under one umbrella", jp: "雨", cat: "Drama", cast: 2, other: "someone they had given up waiting for", size: "sq", blurb: "Late, soaked, and just in time",
    prompt: "Night, heavy rain, an empty bus stop under one streetlamp. {A} stands soaked, looking down. {B} steps into the light, out of breath, and holds an umbrella over {A} instead of themselves. {A} looks up; their expression softens and they almost laugh. The camera moves in slowly and stops on the two of them.",
    set: { angle: "eye", move: "dolly_in", lens: "85", intensity: "gentle", speed: "normal", mood: "tender", weather: "rain", time: "night", duration: 5, framing: "two" } },
  { id: "powerup", name: "Power-up", jp: "覚醒", cat: "Action", cast: 1, size: "wide", blurb: "One breath, and the ground gives way",
    prompt: "{A} stands alone on a frozen lake at night with their eyes closed and breathes out. The ice cracks outward from their boots in a spreading web. Slabs of ice and snow lift slowly into the air around them, their hair and coat rise, and their eyes open. The camera starts low at their boots and rises to their face.",
    set: { angle: "low", move: "crane_up", lens: "35", intensity: "sakuga", speed: "normal", mood: "epic", weather: "snow", time: "night", lighting: "moon", duration: 5, framing: "fs" } },
  { id: "reveal", name: "Crane reveal", jp: "全景", cat: "Camera", cast: 1, size: "wide", blurb: "Pull back to show the whole world",
    prompt: "Close on {A} at the edge of a cliff path at dawn, coat moving in the wind. The camera rises and pulls back behind them in one smooth move and reveals an enormous valley: a drowned old city with trees growing from its towers, waterfalls between the buildings, mist, and a flock of white birds lifting off.",
    set: { angle: "wide", move: "crane_up", lens: "24", intensity: "gentle", speed: "normal", mood: "serene", time: "dawn", fog: "haze", duration: 5, framing: "ews" } },
];
/** The preset's prompt with the chosen cast's names in it ("someone" when no one is cast yet). */
export const presetPrompt = (p: ScenePreset, names: string[]) => {
  const t = p.prompt.replace(/\{A\}/g, names[0] ?? "a lone fighter").replace(/\{B\}/g, names[1] ?? p.other ?? "their rival");
  return t.charAt(0).toUpperCase() + t.slice(1);
};
