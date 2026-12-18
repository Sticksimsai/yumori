import { Link } from "react-router-dom";
import { api, type Crossover } from "../lib/data";
import { Avatar, Bar, Head, RailCard, Sample, Shell } from "../components/ui";
import { media } from "../lib/data";

function Entry({ x }: { x: Crossover }) {
  const a = api.character(x.a);
  const b = api.character(x.b);
  if (!a || !b) return null;
  const aired = x.status === "aired";
  const lowest = Math.min(...(x.progress ?? [0, 0]));
  return (
    <article className="post">
      <span className="row" style={{ gap: 0, alignItems: "flex-start" }}>
        <Avatar c={a} /><span style={{ marginLeft: -10, display: "flex" }}><Avatar c={b} /></span>
      </span>
      <div className="grow col" style={{ gap: 8 }}>
        <div className="row wrap" style={{ gap: "4px 10px" }}>
          <span style={{ fontWeight: 700 }}>{x.title}</span>
          <span className={`sample num ${aired ? "lime" : ""}`} style={{ borderColor: "var(--bd)" }}>
            {aired ? "AIRED · CANON" : lowest >= 50 ? `${lowest}% TO UNLOCK` : "LOCKED"}
          </span>
        </div>
        <p className="mu" style={{ fontSize: 14 }}>{x.line}</p>
        {aired
          ? (
            <div className="scene split">
              <img src={media(a.id).poster} alt="" loading="lazy" />
              <img src={media(b.id).poster} alt="" loading="lazy" />
              <span className="x kj">×</span>
              <span className="tag tl">CROSSOVER</span>
              <span className="tag br">Sample art · scene not generated</span>
            </div>
          )
          : [a, b].map((c, i) => (
              <Link key={c.id} to={`/c/${c.id}`} className="row" style={{ gap: 10, fontSize: 12 }}>
                <span className="num lime" style={{ flex: "0 0 84px" }}>${c.ticker}</span>
                <span className="grow"><Bar pct={x.progress?.[i] ?? 0} /></span>
                <span className="num mu" style={{ flex: "0 0 40px", textAlign: "right" }}>{x.progress?.[i] ?? 0}%</span>
              </Link>
            ))}
      </div>
    </article>
  );
}

export default function Crossovers() {
  const xs = api.crossovers();
  const closest = xs.filter((x) => x.status === "locked").sort((p, q) => Math.min(...(q.progress ?? [0])) - Math.min(...(p.progress ?? [0])));
  const rail = (
    <>
      <RailCard title="How a crossover unlocks">
        <p><b className="kj lime">一</b> Two coins hit the same market-cap milestone.</p>
        <p><b className="kj lime">二</b> Both character sheets go into one Happy Wan scene.</p>
        <p><b className="kj lime">三</b> Holders of both coins see it first, then it airs for everyone.</p>
      </RailCard>
      <RailCard title="Closest to unlocking" right={<Sample />}>
        {closest.map((x) => (
          <div key={x.id} className="col" style={{ gap: 6, fontSize: 13 }}>
            <span>{x.title}</span>
            <Bar pct={Math.min(...(x.progress ?? [0]))} />
          </div>
        ))}
      </RailCard>
    </>
  );
  return (
    <Shell rail={rail}>
      <Head title="Crossovers" jp="交差"><Sample /></Head>
      <section className="card hero" style={{ gap: 6 }}>
        <span className="eyebrow">Canon timeline · 正史</span>
        <p className="big" style={{ fontSize: 20 }}>One story, many worlds.</p>
        <p className="mu" style={{ fontSize: 14, lineHeight: 1.6 }}>
          When two coins reach the same milestone, their characters meet in a shared scene. Every crossover that airs becomes canon for both.
        </p>
      </section>
      {xs.map((x) => <Entry key={x.id} x={x} />)}
    </Shell>
  );
}
