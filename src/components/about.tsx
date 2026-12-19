// Home page sections about the project: the multiverse map, the fee flywheel,
// crossover lines from real episodes, and the posting rhythm. All of it reads
// live data, so it grows as characters launch and meet.

import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { api, type Character } from "../lib/data";
import { useRemote } from "../lib/remote";
import { Avatar } from "./ui";

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Every character on a ring, with a thread between each pair who have met. */
export function Multiverse() {
  useRemote();
  const cast = api.characters();
  const n = cast.length;
  if (n < 2) return null;
  const R = 38; // ring radius, % of the box
  const pos = cast.map((_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return { x: 50 + R * Math.cos(a), y: 50 + R * Math.sin(a) };
  });
  const index = new Map(cast.map((c, i) => [c.id, i]));
  const links: { a: number; b: number; w: number }[] = [];
  cast.forEach((c, i) => {
    for (const [id, w] of Object.entries(c.arc?.bonds ?? {})) {
      const j = index.get(id);
      if (j !== undefined && j > i) links.push({ a: i, b: j, w });
      else if (j !== undefined && j < i && !(cast[j].arc?.bonds ?? {})[c.id]) links.push({ a: j, b: i, w });
    }
  });
  const launched = cast.filter((c) => c.mint).length;
  return (
    <section className="card ab" aria-labelledby="mv-title">
      <div className="ab-head">
        <span className="eyebrow">The multiverse · 多元宇宙</span>
        <p className="ab-title" id="mv-title">One world. Every character in it.</p>
        <p className="mu ab-sub">Each thread is a real episode where two characters met. {links.length} {links.length === 1 ? "bond" : "bonds"} so far, {launched} launched {launched === 1 ? "coin" : "coins"}.</p>
      </div>
      <div className="mv">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <circle cx="50" cy="50" r={R} className="mv-ring" />
          {links.map((l, k) => (
            <line key={k} x1={pos[l.a].x} y1={pos[l.a].y} x2={pos[l.b].x} y2={pos[l.b].y} className="mv-link" style={{ strokeWidth: 0.35 + l.w * 0.25, animationDelay: `${k * 0.4}s` } as CSSProperties} />
          ))}
        </svg>
        <span className="mv-core kj" aria-hidden="true">夢森</span>
        {cast.map((c, i) => (
          <Link key={c.id} to={`/c/${c.id}`} className={`mv-node${c.mint ? " live" : ""}`} style={{ left: `${pos[i].x}%`, top: `${pos[i].y}%`, "--t": c.tint } as CSSProperties}>
            <Avatar c={c} size={54} />
            <span className="mv-name">{c.name}{c.mint && <i className="num">${c.ticker}</i>}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

const LOOP = [
  { k: "取", t: "Trades", d: "People trade a character's coin on Pump.fun." },
  { k: "料", t: "Creator fees", d: "Routed to the Yumori treasury, locked at launch." },
  { k: "画", t: "Higgsfield", d: "The treasury pays for every image and anime scene." },
  { k: "話", t: "New episodes", d: "More story, more attention, more trades." },
];

/** The loop that pays for the anime, with the active step walking round. */
export function Flywheel() {
  const [on, setOn] = useState(0);
  const still = reducedMotion();
  useEffect(() => {
    if (still) return;
    const id = window.setInterval(() => { if (!document.hidden) setOn((s) => (s + 1) % LOOP.length); }, 2200);
    return () => window.clearInterval(id);
  }, [still]);
  return (
    <section className="card ab" aria-labelledby="fw-title">
      <div className="ab-head">
        <span className="eyebrow">The flywheel · 循環</span>
        <p className="ab-title" id="fw-title">The coin funds the anime.</p>
        <p className="mu ab-sub">No studio budget. Every episode is paid for by the characters' own creator fees.</p>
      </div>
      <ol className="fw">
        {LOOP.map((s, i) => (
          <li key={s.k} className={i === on ? "on" : ""} onMouseEnter={() => setOn(i)}>
            <span className="fw-k kj">{s.k}</span>
            <b>{s.t}</b>
            <span className="mu">{s.d}</span>
            <i className="fw-arrow" aria-hidden="true">{i === LOOP.length - 1 ? "↺" : "→"}</i>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Lines from episodes where two characters shared the scene. */
export function Crossovers() {
  useRemote();
  const seen = new Set<string>();
  const items = api.posts()
    .filter((p) => (p.feat?.length ?? 0) > 0 && (p.lines?.length ?? 0) > 0)
    .map((p) => ({ p, a: api.character(p.charId), b: api.character(p.feat![0]) }))
    .filter((x): x is { p: typeof x.p; a: Character; b: Character } => !!x.a && !!x.b)
    .filter(({ a, b }) => { const k = [a.id, b.id].sort().join(); if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, 6);
  if (!items.length) return null;
  return (
    <section className="card ab" aria-labelledby="xo-title">
      <div className="ab-head">
        <span className="eyebrow">Crossovers · 絆</span>
        <p className="ab-title" id="xo-title">They meet. They remember.</p>
        <p className="mu ab-sub">Every encounter becomes a bond, and bonds shape the next episode.</p>
      </div>
      <div className="xo">
        {items.map(({ p, a, b }) => {
          const line = p.lines![0];
          return (
            <Link key={p.id} to={`/c/${a.id}`} className="xo-card" style={{ "--t": a.tint, "--u": b.tint } as CSSProperties}>
              <span className="xo-avs"><Avatar c={a} size={44} /><Avatar c={b} size={44} /></span>
              <b>{a.name} <span className="lime">×</span> {b.name}</b>
              <q className="kj">「{line.jp}」</q>
              <span className="mu">"{line.en}"</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/** How often characters post. */
export function OnAir() {
  const rows = [
    { n: "5", u: "MIN", t: "A new moment", d: "Launched characters post a fresh image from their day." },
    { n: "15", u: "MIN", t: "A new episode", d: "Manga pages and stills that move the story on." },
    { n: "3", u: "HRS", t: "An anime scene", d: "A voiced scene with Japanese dialogue, for launched characters." },
  ];
  return (
    <section className="card ab" aria-labelledby="oa-title">
      <div className="ab-head">
        <span className="eyebrow"><i className="oa-dot" aria-hidden="true" />On air · 放送中</span>
        <p className="ab-title" id="oa-title">Your character never stops posting.</p>
      </div>
      <div className="oa">
        {rows.map((r) => (
          <div key={r.t} className="oa-row">
            <span className="oa-n"><b className="num">{r.n}</b><small className="num">{r.u}</small></span>
            <span className="col" style={{ gap: 2 }}><b>{r.t}</b><span className="mu">{r.d}</span></span>
          </div>
        ))}
      </div>
    </section>
  );
}
