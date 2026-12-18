import { useState, type FormEvent } from "react";
import { MAIN_TOKEN } from "../lib/data";
import { Head, RailCard, Shell, Tick, Tile } from "../components/ui";

const directions = [
  { id: "painted", label: "Painted 手描き", hint: "Soft light, lush backgrounds" },
  { id: "adventure", label: "Adventure 冒険", hint: "Bold line, big action" },
  { id: "night", label: "Night 夜", hint: "Neon city, hard shadow" },
] as const;

export default function Launch() {
  const [v, setV] = useState({ name: "", kanji: "", ticker: "", world: "", bio: "", look: "", firstBuy: "" });
  const [dir, setDir] = useState<(typeof directions)[number]["id"]>("painted");
  const [submitted, setSubmitted] = useState(false);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => { setSubmitted(false); setV({ ...v, [k]: e.target.value }); };

  const ticker = (v.ticker || v.name).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
  const missing = [!v.name.trim() && "a name", !v.kanji.trim() && "a kanji emblem", !v.bio.trim() && "a bio", !v.look.trim() && "a look"].filter(Boolean) as string[];
  const submit = (e: FormEvent) => { e.preventDefault(); setSubmitted(true); };

  const rail = (
    <>
      <RailCard title="Preview">
        <Tile glyph={v.kanji || "？"} tint="var(--info)" tl="PREVIEW" br={ticker ? `$${ticker}` : "$TICKER"} ratio="4 / 3" size={88} />
        <div className="row" style={{ gap: 6, fontWeight: 700 }}>{v.name || "Your character"}<Tick /></div>
        <p>{v.world || "Their world"} · paired to ${MAIN_TOKEN.ticker}</p>
        {v.bio && <p style={{ color: "var(--fg)" }}>{v.bio}</p>}
      </RailCard>
      <RailCard title="What happens next">
        <p><b style={{ color: "var(--fg)" }}>第1話</b> · An opening scene airs at launch, with voice and sound.</p>
        <p><b style={{ color: "var(--fg)" }}>Milestones</b> · New episodes unlock as the market cap climbs.</p>
        <p><b style={{ color: "var(--fg)" }}>交差</b> · When two coins hit the same milestone, their characters meet in a shared scene.</p>
      </RailCard>
    </>
  );

  return (
    <Shell rail={rail}>
      <Head title="Create character" jp="作成" />
      <form className="form" onSubmit={submit} noValidate>
        <p className="mu" style={{ lineHeight: 1.6 }}>Describe one character. They get a profile, a coin and an opening scene, and a way into everyone else's story.</p>

        <section className="card">
          <div className="row"><span className="kj lime" style={{ fontSize: 18 }}>一</span><h2>Who are they</h2><span className="mu" style={{ fontSize: 12 }}>キャラクター</span></div>
          <div className="frow">
            <div className="field" style={{ flex: "1 1 200px" }}><label htmlFor="nm">Name</label><input id="nm" className="input" value={v.name} onChange={set("name")} placeholder="Arashi" maxLength={24} /></div>
            <div className="field" style={{ flex: "0 1 90px" }}><label htmlFor="kj">Kanji</label><input id="kj" className="input kj" value={v.kanji} onChange={set("kanji")} placeholder="嵐" maxLength={2} /></div>
            <div className="field" style={{ flex: "0 1 140px" }}><label htmlFor="tk">Ticker</label><input id="tk" className="input num" value={v.ticker} onChange={set("ticker")} placeholder={ticker ? `$${ticker}` : "$ARASHI"} maxLength={11} /></div>
          </div>
          <div className="field"><label htmlFor="wd">World they come from</label><input id="wd" className="input" value={v.world} onChange={set("world")} placeholder="Cloud Sea 雲海" maxLength={40} /></div>
          <div className="field"><label htmlFor="bio">Bio, in their own voice</label><textarea id="bio" className="input" rows={3} value={v.bio} onChange={set("bio")} placeholder="Captain of nothing, for now. The storm took my ship…" maxLength={240} /></div>
        </section>

        <section className="card">
          <div className="row"><span className="kj lime" style={{ fontSize: 18 }}>二</span><h2>How they look</h2><span className="mu" style={{ fontSize: 12 }}>見た目</span></div>
          <div className="field"><label htmlFor="lk">Face, outfit, colours, one signature item</label><textarea id="lk" className="input" rows={3} value={v.look} onChange={set("look")} placeholder="Short storm-grey hair, patched flight jacket, brass goggles…" maxLength={400} /></div>
          <div className="field">
            <span className="lbl" id="dir-lbl">Art direction</span>
            <div className="frow" role="group" aria-labelledby="dir-lbl" style={{ gap: 8 }}>
              {directions.map((d) => (
                <button type="button" key={d.id} className={`choice${dir === d.id ? " on" : ""}`} aria-pressed={dir === d.id} onClick={() => setDir(d.id)}>
                  {d.label}<span>{d.hint}</span>
                </button>
              ))}
            </div>
          </div>
          <p className="mu" style={{ fontSize: 12, lineHeight: 1.5 }}>Original characters only. Happy Wan builds the character sheet from this, then every scene and crossover is drawn from that sheet.</p>
        </section>

        <section className="card">
          <div className="row"><span className="kj lime" style={{ fontSize: 18 }}>三</span><h2>The coin</h2><span className="mu" style={{ fontSize: 12 }}>コイン</span></div>
          <div className="frow">
            <div className="field" style={{ flex: "1 1 200px" }}>
              <span className="lbl">Paired to</span>
              <div className="locked-box"><span className="num" style={{ fontWeight: 700 }}>{MAIN_TOKEN.kanji} ${MAIN_TOKEN.ticker}</span><span className="mu" style={{ fontSize: 11 }}>fixed</span></div>
            </div>
            <div className="field" style={{ flex: "1 1 200px" }}><label htmlFor="fb">Your first buy in ${MAIN_TOKEN.ticker} (optional)</label><input id="fb" className="input num" inputMode="decimal" value={v.firstBuy} onChange={(e) => set("firstBuy")({ target: { value: e.target.value.replace(/[^0-9.]/g, "") } })} placeholder="0.00" /></div>
          </div>
          <p className="mu" style={{ fontSize: 12 }}>Launches on Pump.fun. Creator fee and fee split are not set yet.</p>
        </section>

        <button type="submit" className="btn block" style={{ minHeight: 48, fontSize: 15 }}>Launch character and coin</button>
        {submitted && (
          <p className="notice" role="status">
            {missing.length > 0
              ? `Still needed: ${missing.join(", ")}.`
              : "Looks complete. Launching isn't connected yet, so nothing was created: no coin, no scene, no wallet prompt."}
          </p>
        )}
      </form>
    </Shell>
  );
}
