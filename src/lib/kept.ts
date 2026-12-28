// What someone had open on a page: the tab, the filter, what they typed. The pages are drawn afresh when new posts arrive,
// and going back should find a page as it was left, so it's kept per visit to that page rather than in the page itself.
import { useState } from "react";
import { useLocation } from "react-router-dom";

const kept = new Map<string, unknown>();
export function useKept<T>(name: string, first: T): [T, (v: T) => void] {
  const { key, pathname } = useLocation(), at = `${key}:${pathname}:${name}`;
  const [, redraw] = useState(0);
  return [kept.has(at) ? (kept.get(at) as T) : first, (v) => { kept.set(at, v); redraw((n) => n + 1); }];
}
