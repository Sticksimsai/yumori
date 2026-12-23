// Who this visitor follows and what they liked. Kept in their browser, and with their wallet once they save it there (lib/fans.ts).
import { useSyncExternalStore } from "react";

type Kind = "follows" | "likes";
const KEY = "yumori.", subs = new Set<() => void>();
const read = (k: Kind): string[] => { try { const v = JSON.parse(localStorage.getItem(KEY + k) ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; } };
const data: Record<Kind, string[]> = { follows: read("follows"), likes: read("likes") };

/** Put a whole list in place, for one that came back from the wallet's account. */
export function setMine(kind: Kind, list: string[]) {
  if (list.join() === data[kind].join()) return;
  data[kind] = list;
  try { localStorage.setItem(KEY + kind, JSON.stringify(list)); } catch { /* storage can be off */ }
  subs.forEach((f) => f());
}
let onFollow: ((id: string, on: boolean) => void) | null = null;
/** The wallet account listens here, so every follow is saved there too. */
export const whenFollowing = (f: typeof onFollow) => { onFollow = f; };

export function toggle(kind: Kind, id: string) {
  const on = !data[kind].includes(id);
  // Alerts start from the first follow: everything before that isn't news.
  if (kind === "follows" && on && !seenAt()) markSeen();
  setMine(kind, on ? [id, ...data[kind]].slice(0, 500) : data[kind].filter((x) => x !== id));
  if (kind === "follows") onFollow?.(id, on);
}
export const mine = (kind: Kind) => data[kind];
export const useMine = (kind: Kind) => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => data[kind]);

// ---- when the alerts were last looked at ----
const SEEN = "yumori.seen";
let seen = (() => { try { return Number(localStorage.getItem(SEEN)) || 0; } catch { return 0; } })();
export const seenAt = () => seen;
export function markSeen() {
  seen = Date.now();
  try { localStorage.setItem(SEEN, String(seen)); } catch { /* storage can be off */ }
  subs.forEach((f) => f());
}
export const useSeen = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, seenAt);
