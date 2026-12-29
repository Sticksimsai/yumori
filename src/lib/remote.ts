import { useSyncExternalStore } from "react";
import { api, mergeRemote, type RemoteState } from "./data";

/** Base URL of the Yume service. Unset means the site runs on the example cast alone. */
export const API = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

/** `fresh`: the service has answered in this visit, so what is shown is not just what was kept from the last one. */
type Snapshot = { loaded: boolean; fresh: boolean; version: number; config: RemoteState["config"] | null };
let snap: Snapshot = { loaded: !API, fresh: !API, version: 0, config: null };
// The last answer is kept, so a returning visitor sees the real cast at once instead of the samples.
const KEPT = "yume.state.2";
try { localStorage.removeItem("yumori.state.1"); } catch { /* storage off */ } // the cast from before the rename
let last = "";
try {
  const text = API ? localStorage.getItem(KEPT) : null;
  if (text) { const s = JSON.parse(text) as RemoteState; mergeRemote(s); last = text; snap = { loaded: true, fresh: false, version: 0, config: s.config }; }
} catch { /* unreadable or storage off: wait for the service */ }
const listeners = new Set<() => void>();
const emit = (next: Partial<Snapshot>) => { snap = { ...snap, ...next }; listeners.forEach((l) => l()); };

/** `fresh` skips the browser's short cache, for right after something changed (a launch). */
export async function refreshRemote(fresh = false) {
  if (!API) return;
  try {
    const res = await fetch(`${API}/v1/state`, fresh ? { cache: "no-store" } : undefined);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text(), state = JSON.parse(text) as RemoteState, same = text === last;
    mergeRemote(state);
    if (!same) { last = text; try { localStorage.setItem(KEPT, text); } catch { /* full or off */ } }
    // Nothing new since last time: leave the page as it is rather than drawing it again.
    emit({ loaded: true, fresh: true, version: same ? snap.version : snap.version + 1, config: state.config });
  } catch {
    emit({ loaded: true, fresh: true }); // the example cast still works without the service
  }
}

/** Looks for posts newer than the ones on the page, without touching the page. Returns how many there are. */
let waiting = "";
export async function newerPosts(): Promise<number> {
  if (!API || !snap.fresh) return 0;
  try {
    const res = await fetch(`${API}/v1/state`);
    if (!res.ok) return 0;
    const text = await res.text();
    if (text === last) return 0;
    const have = new Set(api.posts().map((p) => p.id)), n = (JSON.parse(text) as RemoteState).posts.filter((p) => !have.has(p.id)).length;
    waiting = n ? text : "";
    return n;
  } catch { return 0; }
}
/** Puts what `newerPosts` found on the page. */
export function showNewer() {
  if (!waiting) return;
  const state = JSON.parse(waiting) as RemoteState;
  mergeRemote(state); last = waiting; waiting = "";
  try { localStorage.setItem(KEPT, last); } catch { /* full or off */ }
  emit({ version: snap.version + 1, config: state.config });
}

export function useRemote() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => snap);
}

export class ApiError extends Error {
  constructor(public code: string, public detail?: string) { super(detail ?? code); }
}

export async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(json.error ?? `http_${res.status}`, json.detail);
  return json as T;
}

export async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(json.error ?? `http_${res.status}`, json.detail);
  return json as T;
}
