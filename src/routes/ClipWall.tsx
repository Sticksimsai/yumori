import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "../components/ui";

/** Short, small, silent loops cut from the Originals' season. `src` names the full episode a loop came from, once there is one to clip. */
type Loop = { id: string; src: string; at: number; x: number; what: string };
const loop = (id: string, what: string): Loop => ({ id, src: "", at: 0, x: 0.5, what });
const ALL: Loop[] = [
  loop("pit", "The fighting pit"), loop("steam", "Hayato walks in"), loop("eyes", "He opens his eyes"), loop("punch", "The punch lands"),
  loop("thread", "Drawing out a dream"), loop("fold", "The last fold"), loop("glow", "Nine hundred and ninety-nine"), loop("ink", "The ink wave"),
  loop("catch", "It doesn't burn"), loop("land", "Sumire lands"), loop("hold", "My sister's dream"), loop("sky", "A sky full of cranes"),
  loop("story", "Five more minutes"), loop("puff", "Another crane gone"), loop("asleep", "Asleep in his hand"),
];
const COLS = [["eyes", "fold", "steam"], ["sky", "punch", "story"], ["glow", "hold", "ink"], ["thread", "catch", "puff"], ["land", "asleep", "pit"], ["punch", "sky", "eyes"]];
const LOOPS = COLS.map((c) => c.map((id) => ALL.find((l) => l.id === id)!));
export type Moment = { id: string; at: number; x: number };
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Plays only while it's on screen, and stays a still picture for people who asked for less motion. */
export function LoopVideo({ id, hold = false }: { id: string; hold?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true; // React doesn't write the attribute, and phones only autoplay muted video
    if (hold || still()) { v.pause(); return; }
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { rootMargin: "80px" });
    io.observe(v);
    return () => io.disconnect();
  }, [hold]);
  return <video ref={ref} src={`/clips/${id}.mp4`} poster={`/clips/${id}.jpg`} muted loop playsInline preload="none" tabIndex={-1} aria-hidden="true" />;
}

/** The moving wall of clips behind the headline. Every tile opens the editor at its own moment. */
export function ClipWall({ children, onPick, has }: { children: ReactNode; onPick: (m: Moment) => void; has: (id: string) => boolean }) {
  const [paused, setPaused] = useState(false);
  return (
    <section className={`cw${paused ? " paused" : ""}`}>
      <div className="cw-grid">
        {LOOPS.map((col, i) => (
          <div key={i} className="cw-col" style={{ "--i": i } as CSSProperties}>
            {col.map((l, k) => (
              <button key={k} style={{ "--d": `${i * 70 + k * 120}ms` } as CSSProperties} disabled={!has(l.src)} onClick={() => onPick({ id: l.src, at: l.at, x: l.x })} aria-label={`Clip this moment: ${l.what}`}>
                <LoopVideo id={l.id} hold={paused} />
                <span><Icon name="cut" size={15} />Clip this moment</span>
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="cw-text">{children}</div>
      <button className="cw-pause" onClick={() => setPaused(!paused)} aria-pressed={paused} aria-label={paused ? "Play the clips" : "Pause the clips"}>
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d={paused ? "M7 4v16l13-8z" : "M6 4h4v16H6zM14 4h4v16h-4z"} fill="currentColor" /></svg>
      </button>
    </section>
  );
}
