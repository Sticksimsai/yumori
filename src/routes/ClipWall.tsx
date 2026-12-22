import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "../components/ui";

const K = "ep-kurayami-s4-finale", B = "ep-baek-s4-finale";
/** Short, small, silent loops cut from the two season finales. `at` is where the moment starts in the clean episode, `x` how it was framed. */
type Loop = { id: string; src: string; at: number; x: number; what: string };
const ALL: Loop[] = [
  { id: "again", src: B, at: 2, x: 0.74, what: "Back again, boy?" },
  { id: "shelter", src: K, at: 21.5, x: 0.33, what: "Darkness doesn't steal" },
  { id: "light", src: K, at: 3.75, x: 0.42, what: "Light is for sale" },
  { id: "run", src: B, at: 4.95, x: 0.52, what: "Baek Ryu runs in" },
  { id: "strike", src: B, at: 31.3, x: 0.42, what: "The one-finger strike" },
  { id: "bloom", src: K, at: 36, x: 0.5, what: "The flowers light up" },
  { id: "stare", src: K, at: 9.1, x: 0.2, what: "Kurayami's stare" },
  { id: "strength", src: B, at: 36.2, x: 0.5, what: "Strength isn't about destroying" },
  { id: "control", src: B, at: 21.6, x: 0.5, what: "Not power, control" },
  { id: "shatter", src: K, at: 32.2, x: 0.75, what: "The jars shatter" },
  { id: "here", src: K, at: 28.1, x: 0.42, what: "I'm here" },
  { id: "punch", src: B, at: 7.6, x: 0.32, what: "The punch lands" },
  { id: "fire", src: K, at: 7.5, x: 0.45, what: "The fire attack" },
  { id: "finish", src: B, at: 34.2, x: 0.5, what: "Why won't you finish me?" },
];
const COLS = [["again", "shelter", "run"], ["light", "strike", "bloom"], ["punch", "stare", "strength"], ["control", "shatter", "here"], ["fire", "finish", "light"], ["bloom", "run", "stare"]];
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
