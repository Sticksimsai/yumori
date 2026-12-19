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
  };
  cast: { id: string; name: string; avatar: string; kind: "original" | "launched"; ticker?: string }[];
};
export type Line = { speaker: string; jp: string; en: string; emotion: string };
export type ShotSettings = {
  prompt: string; location: string; time: string; weather: string; mood: string; angle: string; move: string; lens: string;
  intensity: string; speed: string; style: string; duration: number; resolution: string; aspect: string; cast: string[]; lines: Line[]; lipSync: boolean;
  fog: string; haze: string; volumetrics: string; lighting: string; texture: string; particles: string;
};
export type Shot = { id: string; settings: ShotSettings; state: "frame" | "video" | "done" | "failed"; frameUrl?: string; videoUrl?: string; usd: number; error?: string; createdAt: string; refunded: boolean };
export type SceneShot = { id: string; transition: string };
export type Scene = { id: string; title: string; aspect: string; updatedAt: string; shots: SceneShot[]; export: { state: string; error?: string } };
export type Me = { wallet: string; usd: number; ledger: { at: string; usd: number; why: string; ref: string }[]; shots: Shot[]; scenes: Scene[] };

export const DEFAULT_SHOT: ShotSettings = {
  prompt: "", location: "neon-street", time: "night", weather: "clear", mood: "epic", angle: "eye", move: "dolly_in", lens: "35",
  intensity: "dynamic", speed: "normal", style: "cel", duration: 5, resolution: "720p", aspect: "16:9", cast: [], lines: [], lipSync: true,
  fog: "haze", haze: "neutral", volumetrics: "off", lighting: "natural", texture: "clean", particles: "none",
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
  const usd = p.perSecond * s.duration * (p.resolution[s.resolution] ?? 1) + p.frame + (s.lines.some((l) => l.jp.trim()) ? p.voice : 0);
  return Math.round(usd * 100) / 100;
}

/** Sets built from Sketchfab models (CC BY): the credit shown with them. */
export const SET_CREDITS: Record<string, { model: string; author: string; url: string }> = {
  festival: { model: "Stylized Little Japanese Town Street", author: "Michał Solarek", url: "https://sketchfab.com/3d-models/none-200fc33b8a2b4da98e71590feeb255a8" },
  "train-platform": { model: "Train Ride", author: "Desant_Art", url: "https://sketchfab.com/3d-models/none-afdc6230cfe24e3ea66a364ba93dec90" },
  forest: { model: "landscape forest & mountains", author: "dasy444", url: "https://sketchfab.com/3d-models/none-94809d21d7aa4cfe9b658a111b35a42c" },
  classroom: { model: "Anime Class Room", author: "AnixMoonLight", url: "https://sketchfab.com/3d-models/none-4faa1d57304d446995bc3a01af763239" },
};
