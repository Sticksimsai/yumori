// Who this visitor follows and what they liked. Kept in their browser: there are no accounts on the site.
import { useSyncExternalStore } from "react";

type Kind = "follows" | "likes";
const KEY = "yumori.", subs = new Set<() => void>();
const read = (k: Kind): string[] => { try { const v = JSON.parse(localStorage.getItem(KEY + k) ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; } };
const data: Record<Kind, string[]> = { follows: read("follows"), likes: read("likes") };

export function toggle(kind: Kind, id: string) {
  data[kind] = data[kind].includes(id) ? data[kind].filter((x) => x !== id) : [id, ...data[kind]].slice(0, 500);
  try { localStorage.setItem(KEY + kind, JSON.stringify(data[kind])); } catch { /* storage can be off */ }
  subs.forEach((f) => f());
}
export const useMine = (kind: Kind) => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => data[kind]);
