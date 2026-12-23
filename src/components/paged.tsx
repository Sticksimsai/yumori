import { useEffect, useRef, useState, type ReactNode } from "react";

/** How far each list was opened, so going back to a page finds it as long as it was left. */
const opened = new Map<string, number>();

/** A long list, a stretch at a time: more is added just before the end comes into view. */
export function Paged<T>({ id, items, step = 12, children }: { id: string; items: T[]; step?: number; children: (item: T, i: number) => ReactNode }) {
  const [n, setN] = useState(() => opened.get(id) ?? step), end = useRef<HTMLDivElement>(null), more = n < items.length;
  useEffect(() => {
    const el = end.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setN((x) => { const next = x + step; opened.set(id, next); return next; }); }, { rootMargin: "1200px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [n, more, id, step]);
  return (
    <>
      {items.slice(0, n).map(children)}
      {more && <div ref={end} className="paged-end"><button className="more" onClick={() => setN((x) => { opened.set(id, x + step); return x + step; })}>Show more</button></div>}
    </>
  );
}
