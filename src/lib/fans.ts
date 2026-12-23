// A viewer's account: their wallet, signed in once with a plain message. It keeps who they follow, their votes and
// their alerts. Nothing here ever asks the wallet for a transaction.
import { useEffect, useSyncExternalStore } from "react";
import { API, ApiError, get, post } from "./remote";
import { mine, setMine, whenFollowing } from "./follow";
import { connectedWallet, connectWallet, reconnectLast, signMessage, useWallet } from "./wallet";

export type Ballot = { key: string; id: string; season: number; left: number; usual: string; options: { id: string; votes: number }[]; voters: number; total: number; closed?: boolean; winner?: string };
export type Votes = { min: number; cap: number; pushKey: string; ballots: Ballot[] };
type Me = { wallet: string; follows: string[]; votes: Record<string, { pick: string; weight: number }>; alerts: boolean };

const KEY = "yumori.fan.";
const token = (w?: string | null) => { try { return w ? localStorage.getItem(KEY + w) : null; } catch { return null; } };
const keep = (w: string, t: string | null) => { try { if (t) localStorage.setItem(KEY + w, t); else localStorage.removeItem(KEY + w); } catch { /* storage can be off */ } };
const hasAny = () => { try { return Object.keys(localStorage).some((k) => k.startsWith(KEY)); } catch { return false; } };

let snap: { me: Me | null; votes: Votes | null } = { me: null, votes: null };
const subs = new Set<() => void>();
const set = (next: Partial<typeof snap>) => { snap = { ...snap, ...next }; subs.forEach((f) => f()); };
const take = (me: Me) => { set({ me }); setMine("follows", me.follows); };

async function call<T>(path: string, body?: unknown): Promise<T> {
  const w = connectedWallet()?.address ?? "";
  const res = await fetch(`${API}${path}`, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", authorization: `Bearer ${token(w) ?? ""}` }, body: body ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  if (res.status === 401 && json.error === "sign_in") { keep(w, null); set({ me: null }); }
  if (!res.ok) throw new ApiError(json.error ?? `http_${res.status}`, json.detail ?? "Something went wrong. Try again.");
  return json as T;
}

export type EarlyClips = { links: { id: string; url: string; at: number }[]; left: number };
/** Links to clips posted before view counting starts, kept with the signed-in wallet. */
export const earlyClips = (body?: { url: string } | { remove: string }) => call<EarlyClips>("/v1/clips/early", body);

/** Connect the wallet and sign in if that hasn't been done yet. Follows made before join the ones already saved. */
let signing: Promise<Me> | null = null;
export function signIn(reason: string): Promise<Me> {
  return (signing ??= (async () => {
    const wallet = await connectWallet(reason);
    if (snap.me?.wallet === wallet) return snap.me;
    if (token(wallet)) try { const me = await call<Me>("/v1/fans/follow", { add: mine("follows") }); take(me); return me; } catch (e) { if (!(e instanceof ApiError) || e.code !== "sign_in") throw e; }
    const { message } = await post<{ message: string }>("/v1/fans/hello", { wallet });
    const out = await post<Me & { token: string }>("/v1/fans/session", { wallet, message, signature: await signMessage(message) });
    keep(wallet, out.token);
    const me = mine("follows").length ? await call<Me>("/v1/fans/follow", { add: mine("follows") }) : out;
    take(me);
    return me;
  })().finally(() => { signing = null; }));
}

export async function loadVotes() { if (API) try { set({ votes: await get<Votes>("/v1/votes") }); } catch { /* the card stays hidden */ } }
export async function castVote(id: string, pick: string) {
  await signIn("vote on the next grand showdown");
  const { min, cap, pushKey, ballots, ...me } = await call<Me & Votes>("/v1/fans/vote", { id, pick });
  set({ votes: { min, cap, pushKey, ballots } }); take(me);
}

// ---- alerts on this device ----
export const canAlert = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
/** iPhones only allow alerts for sites added to the Home Screen. */
export const needsHomeScreen = () => /iP(hone|ad|od)/.test(navigator.userAgent) && !window.matchMedia("(display-mode: standalone)").matches;
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
export async function alertsOnHere() {
  if (!canAlert() || Notification.permission !== "granted") return false;
  const reg = await navigator.serviceWorker.getRegistration();
  return Boolean(await reg?.pushManager.getSubscription());
}
export async function setAlerts(on: boolean) {
  if (!on) {
    const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
    if (snap.me) take(await call<Me>("/v1/fans/alerts", { on: false, sub: sub ? { endpoint: sub.endpoint } : undefined }));
    await sub?.unsubscribe();
    return;
  }
  // Asked first, while the click still counts: browsers refuse the question later on.
  if ((await Notification.requestPermission()) !== "granted") throw new Error("Alerts are blocked for this site. Allow notifications in your browser's settings, then try again.");
  await signIn("get alerts for new episodes");
  if (!snap.votes) await loadVotes();
  if (!snap.votes) throw new Error("Can't reach the studio right now. Try again soon.");
  await navigator.serviceWorker.register("/sw.js");
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(snap.votes.pushKey) }));
  take(await call<Me>("/v1/fans/alerts", { on: true, sub: sub.toJSON() }));
}

whenFollowing((id, on) => { if (snap.me) call<Me>("/v1/fans/follow", on ? { add: [id] } : { remove: [id] }).then(take).catch(() => { /* kept in the browser; joined up at the next sign-in */ }); });

export const useFans = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => snap);

/** Once, at the top of the app: pick a signed-in visitor up where they left off, without asking them anything. */
export function useFanAccount() {
  const wallet = useWallet();
  useEffect(() => { if (API && hasAny()) reconnectLast(); }, []);
  useEffect(() => {
    if (snap.me && snap.me.wallet !== wallet) set({ me: null });
    if (API && wallet && token(wallet) && snap.me?.wallet !== wallet) call<Me>("/v1/fans/me").then(take).catch(() => { /* signs in again when needed */ });
  }, [wallet]);
}
