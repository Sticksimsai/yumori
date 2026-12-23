import { API, ApiError } from "./remote";

export type Rule = { title: string; text: string };
export type Cue = { start: number; end: number; en: string; who?: string };
export type Source = { id: string; charId: string; feat: string[]; at: string; title: { jp?: string; en?: string } | null; kind: string; length?: string; start?: number; video: string; full?: string; edit?: string; strip?: string; clean?: boolean; cues?: Cue[]; poster?: string };
export type Program = {
  open: boolean; /** Open for making and posting; views are not counted yet. */ early?: boolean; earlyClips?: number; privyAppId: string | null; handle: string; rate: number; cap: number; minViews: number; holdDays: number; perWeek: number; minSeconds: number; maxSeconds: number; minAgeDays: number; minFollowers: number; feeShare: number | null;
  rules: Rule[]; week: { start: string; ends: number; pot: number };
  series: { id: string; name: string; tag: string; share: number; score: number; clips: number; views: number }[];
  paidUsd: number; sources: Source[];
};
export type ClipState = "watching" | "review" | "approved" | "rejected" | "void";
export type Clip = { id: string; url: string; text: string; series: string; seconds: number; at: number; week: string; state: ClipState; reason?: string; views: number; gained: number; verified: number; likes: number; reposts: number; replies: number; trend: number[]; checkedAt: number; finalAt: number; review: boolean; estimateUsd: number; paidUsd: number | null };
export type Payout = { id: string; week: string; usd: number; state: "due" | "sending" | "paid"; sig?: string; clips: number; at: number };
type X = { id: string; username: string; name: string; avatar: string | null };
export type Me = { id: string; x: X; wallet: string | null; admin: boolean; banned: boolean; clips: Clip[]; payouts: Payout[]; leftThisWeek: number };
export type TeamClip = Clip & { clipper: { id: string; x?: X; strikes: number; banned: boolean }; score: number; verdict: "clean" | "check" | "likely_bots"; flags: { id: string; pts: number; text: string }[]; user?: { followers: number; following: number; createdAt: number }; note?: string; twin?: string };
export type Team = {
  ready: { signIn: boolean; x: boolean; saved: boolean; payouts: boolean }; open: boolean; clips: TeamClip[];
  weeks: { week: string; pot: number; shares: Record<string, number>; clips: number; watching: number; toReview: number; approved: number; closed: { pot: number; paidUsd: number; wantedUsd: number } | null; canClose: boolean }[];
  payouts: { id: string; week: string; usd: number; state: "due" | "sending" | "paid"; sig?: string; clips: string[]; clipper?: X; wallet?: string; walletChangedAt?: number }[];
  traction: Record<string, number>; pace: Record<string, number>; xSpend: { today: number; cap: number }; clippers: number;
};

const KEY = "yumori.clipper";
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let token = read();
const keep = (t: string | null) => { token = t; try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch { /* storage can be off */ } };
export const signedIn = () => Boolean(token);

/** What the service said was wrong with each rule, when a post is turned down. */
export class RulesError extends ApiError { constructor(detail: string, public rules: { id: string; ok: boolean; text: string }[]) { super("rules", detail); } }

async function call<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}/v1/clips${path}`, { method: body === undefined ? "GET" : "POST", headers: { ...(body === undefined ? {} : { "content-type": "application/json" }), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch { throw new ApiError("offline", "Can't reach Yumori right now. Check your connection and try again."); }
  const json = await res.json().catch(() => ({}));
  if (res.status === 401 && json.error === "sign_in") keep(null);
  if (json.error === "rules") throw new RulesError(json.detail, json.rules ?? []);
  if (!res.ok) throw new ApiError(json.error ?? `http_${res.status}`, json.detail ?? "Something went wrong. Try again.");
  return json as T;
}
export const clipsApi = {
  program: () => call<Program>(""),
  me: () => call<Me>("/me"),
  wallet: (wallet: string) => call("/wallet", { wallet }),
  submit: (url: string) => call<Clip>("/submit", { url }),
  signOut: async () => { await call("/signout", {}).catch(() => {}); keep(null); },
  team: () => call<Team>("/admin"),
  review: (id: string, decision: "approve" | "reject", note?: string) => call<Team>("/admin/review", { id, decision, note }),
  ban: (id: string, banned: boolean) => call<Team>("/admin/ban", { id, banned }),
  close: (week: string) => call<Team>("/admin/close", { week }),
  pay: (id: string, payer: string, again = false) => call<{ transaction: string; usd: number; wallet: string }>("/admin/pay", { id, payer, again }),
  paid: (id: string, signature?: string) => call<Team>("/admin/paid", { id, signature }),
};

// ---- sign in with X, through Privy ----
// Privy's official React SDK is prebuilt into its own file (tools/privy-login) and only loaded when someone signs in.
type Login = { signIn: (o: { appId: string; begin: boolean; onToken: (t: string) => void; onError: (m: string) => void }) => void };
export const returningFromX = () => /[?&]privy_oauth_(code|state)=/.test(window.location.search);
export async function signInWithX(appId: string, begin: boolean): Promise<void> {
  const url = "/vendor/privy/login.js";
  const { signIn } = (await import(/* @vite-ignore */ url)) as Login;
  const t = await new Promise<string>((resolve, reject) => {
    const slow = setTimeout(() => reject(new Error("X sign-in took too long. Try again.")), 60_000);
    signIn({ appId, begin, onToken: (x) => { clearTimeout(slow); resolve(x); }, onError: (m) => { clearTimeout(slow); reject(new Error(m)); } });
  });
  keep((await call<{ token: string }>("/session", { token: t })).token);
}
