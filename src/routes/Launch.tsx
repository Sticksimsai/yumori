import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { MAIN_TOKEN } from "../lib/data";
import { API, ApiError, post, refreshRemote, useRemote } from "../lib/remote";
import { connectWallet, short, signAndSend, useWallet } from "../lib/wallet";
import { Head, RailCard, Shell, Tick, Tile } from "../components/ui";

const directions = [
  { id: "painted", label: "Painted 手描き", hint: "Soft light, lush backgrounds" },
  { id: "adventure", label: "Adventure 冒険", hint: "Bold line, big action" },
  { id: "night", label: "Night 夜", hint: "Neon city, hard shadow" },
] as const;

type Prepared = { launchId: string; mint: string; steps: string[]; transactions: string[] };
type Confirmed = { launched: boolean; id?: string; stage?: string; problems?: string[] };
type Stage = { kind: "idle" } | { kind: "busy"; text: string } | { kind: "error"; text: string; resume?: string } | { kind: "needed"; text: string };

const STEP_TEXT: Record<string, string> = {
  create: "Approve the coin creation in your wallet…",
  route: "Approve the fee route in your wallet (1% to the treasury, locked)…",
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Launch() {
  const navigate = useNavigate();
  const { config, loaded } = useRemote();
  const wallet = useWallet();
  const live = Boolean(API && config?.launch.live);
  const [v, setV] = useState({ name: "", kanji: "", ticker: "", world: "", bio: "", look: "" });
  const [dir, setDir] = useState<(typeof directions)[number]["id"]>("adventure");
  const [stage, setStage] = useState<Stage>({ kind: "idle" });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => { if (stage.kind !== "busy") setStage({ kind: "idle" }); setV({ ...v, [k]: e.target.value }); };

  const ticker = (v.ticker || v.name).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
  const missing = [v.name.trim().length < 2 && "a name", !v.kanji.trim() && "a kanji emblem", v.bio.trim().length < 10 && "a bio", v.look.trim().length < 20 && "a longer look description", ticker.length < 2 && "a ticker"].filter(Boolean) as string[];
  const busy = stage.kind === "busy";

  /** prepare -> wallet signs each transaction -> confirm against the chain. `resume` finishes a launch whose coin already exists. */
  async function run(resume?: string) {
    let launchId = resume;
    let coinSent = Boolean(resume); // true once the create transaction has gone to the network
    try {
      const owner = wallet ?? (await connectWallet());
      setStage({ kind: "busy", text: "Building your launch…" });
      const prepared = await post<Prepared>("/v1/launch/prepare", resume ? { owner, launchId: resume } : { owner, ...v, ticker, direction: dir });
      launchId = prepared.launchId;
      await signAndSend(prepared.transactions, (i) => {
        if (i > 0) coinSent = true;
        setStage({ kind: "busy", text: STEP_TEXT[prepared.steps[i]] ?? "Approve in your wallet…" });
      });
      coinSent = true;
      setStage({ kind: "busy", text: "Checking the coin on chain…" });
      for (let attempt = 0; attempt < 15; attempt++) {
        const out = await post<Confirmed>("/v1/launch/confirm", { launchId });
        if (out.launched && out.id) {
          await refreshRemote();
          navigate(`/c/${out.id}`);
          return;
        }
        await wait(2000);
      }
      setStage({ kind: "error", text: "The transactions were sent but the coin is not confirmed yet. Wait a moment, then press Finish launch.", resume: launchId });
    } catch (e) {
      const detail = e instanceof ApiError ? (e.detail ?? e.code) : e instanceof Error ? e.message : "Something went wrong.";
      // Once the coin exists, the only safe way forward is to finish its fee route, never to start a second coin.
      setStage({ kind: "error", text: detail, resume: coinSent ? launchId : undefined });
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (missing.length > 0) return setStage({ kind: "needed", text: `Still needed: ${missing.join(", ")}.` });
    if (!live) return;
    void run();
  };

  const rail = (
    <>
      <RailCard title="Preview">
        <Tile glyph={v.kanji || "？"} tint="var(--info)" tl="PREVIEW" br={ticker ? `$${ticker}` : "$TICKER"} ratio="4 / 3" size={88} />
        <div className="row" style={{ gap: 6, fontWeight: 700 }}>{v.name || "Your character"}<Tick /></div>
        <p>{v.world || "Their world"} · paired to ${MAIN_TOKEN.ticker}</p>
        {v.bio && <p style={{ color: "var(--fg)" }}>{v.bio}</p>}
      </RailCard>
      <RailCard title="What you sign">
        <p><b style={{ color: "var(--fg)" }}>1 · Create the coin.</b> On Pump.fun, paired with ${MAIN_TOKEN.ticker}, creator fee 1%.</p>
        <p><b style={{ color: "var(--fg)" }}>2 · Route the fee.</b> All of that 1% goes to the Yumori treasury and is locked there. It pays for your character's scenes.</p>
        <p>Your wallet shows each transaction before you approve it. Yumori never holds your keys.</p>
      </RailCard>
      <RailCard title="What happens next">
        <p><b style={{ color: "var(--fg)" }}>第1話</b> · Key art, then an opening scene with sound, post to your character's page.</p>
        <p><b style={{ color: "var(--fg)" }}>交差</b> · As the story grows, your character turns up in other characters' scenes and they tag each other.</p>
      </RailCard>
    </>
  );

  return (
    <Shell rail={rail}>
      <Head title="Create character" jp="作成">
        <span className={live ? "num lime" : "sample"} style={{ fontSize: 11 }}>{live ? "LAUNCHES OPEN" : "Not open yet"}</span>
      </Head>
      <form className="form" onSubmit={submit} noValidate>
        <p className="mu" style={{ lineHeight: 1.6 }}>Describe one character. They get a coin, a profile and an opening scene, and a way into everyone else's story.</p>
        {loaded && !live && (
          <p className="notice">Launches open when ${MAIN_TOKEN.ticker} is live. You can fill this in now to see the preview; nothing is created until then.</p>
        )}

        <section className="card">
          <div className="row"><span className="kj lime" style={{ fontSize: 18 }}>一</span><h2>Who are they</h2><span className="mu" style={{ fontSize: 12 }}>キャラクター</span></div>
          <div className="frow">
            <div className="field" style={{ flex: "1 1 200px" }}><label htmlFor="nm">Name</label><input id="nm" className="input" value={v.name} onChange={set("name")} placeholder="Mika" maxLength={32} disabled={busy} /></div>
            <div className="field" style={{ flex: "0 1 90px" }}><label htmlFor="kj">Kanji</label><input id="kj" className="input kj" value={v.kanji} onChange={set("kanji")} placeholder="弓" maxLength={2} disabled={busy} /></div>
            <div className="field" style={{ flex: "0 1 140px" }}><label htmlFor="tk">Ticker</label><input id="tk" className="input num" value={v.ticker} onChange={set("ticker")} placeholder={ticker ? `$${ticker}` : "$MIKA"} maxLength={11} disabled={busy} /></div>
          </div>
          <div className="field"><label htmlFor="wd">World they come from</label><input id="wd" className="input" value={v.world} onChange={set("world")} placeholder="Glass Forest" maxLength={40} disabled={busy} /></div>
          <div className="field"><label htmlFor="bio">Bio, in their own voice</label><textarea id="bio" className="input" rows={3} value={v.bio} onChange={set("bio")} placeholder="I never miss twice. Ask the last one." maxLength={240} disabled={busy} /></div>
        </section>

        <section className="card">
          <div className="row"><span className="kj lime" style={{ fontSize: 18 }}>二</span><h2>How they look</h2><span className="mu" style={{ fontSize: 12 }}>見た目</span></div>
          <div className="field"><label htmlFor="lk">Face, outfit, colours, one signature item</label><textarea id="lk" className="input" rows={3} value={v.look} onChange={set("look")} placeholder="A tall archer in a green cloak with a silver bow and a scar over one eye…" maxLength={400} disabled={busy} /></div>
          <div className="field">
            <span className="lbl" id="dir-lbl">Art direction</span>
            <div className="frow" role="group" aria-labelledby="dir-lbl" style={{ gap: 8 }}>
              {directions.map((d) => (
                <button type="button" key={d.id} className={`choice${dir === d.id ? " on" : ""}`} aria-pressed={dir === d.id} onClick={() => setDir(d.id)} disabled={busy}>
                  {d.label}<span>{d.hint}</span>
                </button>
              ))}
            </div>
          </div>
          <p className="mu" style={{ fontSize: 12, lineHeight: 1.5 }}>Original characters only. This description becomes the key art, and every later scene is drawn from that key art.</p>
        </section>

        <section className="card">
          <div className="row"><span className="kj lime" style={{ fontSize: 18 }}>三</span><h2>The coin</h2><span className="mu" style={{ fontSize: 12 }}>コイン</span></div>
          <div className="frow">
            <div className="field" style={{ flex: "1 1 200px" }}>
              <span className="lbl">Paired to</span>
              <div className="locked-box"><span className="num" style={{ fontWeight: 700 }}>{MAIN_TOKEN.kanji} ${MAIN_TOKEN.ticker}</span><span className="mu" style={{ fontSize: 11 }}>fixed</span></div>
            </div>
            <div className="field" style={{ flex: "1 1 200px" }}>
              <span className="lbl">Creator fee</span>
              <div className="locked-box"><span className="num" style={{ fontWeight: 700 }}>1% → treasury</span><span className="mu" style={{ fontSize: 11 }}>locked</span></div>
            </div>
          </div>
          <p className="mu" style={{ fontSize: 12, lineHeight: 1.5 }}>Launches on Pump.fun. The whole 1% goes to the Yumori treasury wallet, which pays Higgsfield for the scenes. You pay the usual Solana network cost to create the coin.</p>
        </section>

        {stage.kind === "error" && stage.resume ? (
          <button type="button" className="btn block" style={{ minHeight: 48, fontSize: 15 }} onClick={() => run(stage.resume)}>Finish launch</button>
        ) : (
          <button type="submit" className="btn block" style={{ minHeight: 48, fontSize: 15 }} disabled={busy || (loaded && !live && missing.length === 0)}>
            {busy ? "Launching…" : !live ? `Opens when $${MAIN_TOKEN.ticker} is live` : wallet ? `Launch with ${short(wallet)}` : "Connect wallet and launch"}
          </button>
        )}
        {stage.kind !== "idle" && (
          <p className="notice" role="status" style={stage.kind === "busy" ? { borderColor: "var(--p)" } : undefined}>{stage.text}</p>
        )}
      </form>
    </Shell>
  );
}
