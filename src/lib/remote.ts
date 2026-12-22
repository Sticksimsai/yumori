import { useSyncExternalStore } from "react";
import { mergeRemote, type RemoteState } from "./data";

/** Base URL of the Yumori service. Unset means the site runs on the example cast alone. */
export const API = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

type Snapshot = { loaded: boolean; version: number; config: RemoteState["config"] | null };
let snap: Snapshot = { loaded: !API, version: 0, config: null };
const listeners = new Set<() => void>();
const emit = (next: Partial<Snapshot>) => { snap = { ...snap, ...next }; listeners.forEach((l) => l()); };

/** `fresh` skips the browser's short cache, for right after something changed (a launch). */
export async function refreshRemote(fresh = false) {
  if (!API) return;
  try {
    const res = await fetch(`${API}/v1/state`, fresh ? { cache: "no-store" } : undefined);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const state = (await res.json()) as RemoteState;
    mergeRemote(state);
    emit({ loaded: true, version: snap.version + 1, config: state.config });
  } catch {
    emit({ loaded: true }); // the example cast still works without the service
  }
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
