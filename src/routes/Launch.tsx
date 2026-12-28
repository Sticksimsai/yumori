import { Crane } from "../components/crane";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api, media, type Character } from "../lib/data";
import { API, ApiError, get, post, refreshRemote, useRemote } from "../lib/remote";
import { postTeam } from "../lib/team";
import { connectWallet, short, signAndSend, useWallet } from "../lib/wallet";
import { Avatar, Head, Shell } from "../components/ui";
import { Paged } from "../components/paged";
import { HowItWorks } from "../components/media";

const STYLES = [
  { id: "painted", label: "Painted", jp: "手描き", hint: "Soft light, lush backgrounds", example: "/cast/tsuki.jpg" },
  { id: "adventure", label: "Adventure", jp: "冒険", hint: "Bold line, big action", example: "/cast/arashi.jpg" },
  { id: "night", label: "Night", jp: "夜", hint: "Neon city, hard shadow", example: "/cast/oni.jpg" },
] as const;
type StyleId = (typeof STYLES)[number]["id"];

type Option = { style: StyleId; state: "pending" | "done" | "failed"; url?: string };
type Round = { id: string; look: string; options: Option[] };
type Prepared = { launchId: string; mint: string; steps: string[]; transactions: string[] };
type Confirmed = { launched: boolean; id?: string; stage?: string; problems?: string[] };
type Stage = { kind: "idle" } | { kind: "busy"; text: string } | { kind: "error"; text: string; resume?: string } | { kind: "needed"; text: string };

const STEP_TEXT: Record<string, string> = {
  create: "Approve the coin creation (and your dev buy, if any) in your wallet…",
  route: "Approve the fee route in your wallet (creator fees to the treasury, locked)…",
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const errText = (e: unknown) => (e instanceof ApiError ? (e.detail ?? e.code) : e instanceof Error ? e.message : "Something went wrong.");
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Drawing progress: three images take roughly half a minute ---------- */
const EXPECT = 35; // seconds, typical; the bar eases toward 95% and finishes when the images land
const STAGES = [
  { at: 0, jp: "構想", en: "Reading your description" },
  { at: 4, jp: "下書き", en: "Sketching the silhouette" },
  { at: 12, jp: "線画", en: "Inking the line art" },
  { at: 22, jp: "彩色", en: "Laying down colour" },
  { at: 32, jp: "仕上げ", en: "Lighting and final polish" },
];
const eased = (t: number) => Math.min(0.95, 1 - Math.exp(-t / (EXPECT * 0.55)));

function DrawProgress({ elapsed, done }: { elapsed: number; done: number }) {
  const stage = [...STAGES].reverse().find((s) => elapsed >= s.at) ?? STAGES[0];
  const pct = Math.round(Math.max(eased(elapsed), done / 3) * 100);
  return (
    <div className="draw" role="status" aria-live="polite">
      <div className="draw-top">
        <span className="draw-stage"><b className="kj">{stage.jp}</b>{stage.en}…</span>
        <span className="num draw-pct">{pct}%</span>
      </div>
      <div className="draw-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
      <div className="draw-foot num">
        <span>{done}/3 styles ready</span>
        <span>{Math.floor(elapsed)}s · usually ~{EXPECT}s</span>
      </div>
    </div>
  );
}

function CardLoader({ elapsed, seed }: { elapsed: number; seed: number }) {
  const pct = Math.round(eased(Math.max(0, elapsed - seed * 0.4)) * 100);
  return (
    <span className="cardload" aria-hidden="true">
      <span className="cardload-scan" />
      <span className="cardload-ring"><span className="kj">描</span></span>
      <span className="cardload-pct num">{pct}%</span>
    </span>
  );
}

/* ---------- Community wall: everything the cast has made ---------- */

type Item = { key: string; kind: "scene" | "still" | "manga"; c: Character; img: string; video?: string; feat?: Character[] };

function wall(): Item[] {
  const scenes: Item[] = [];
  const stills: Item[] = [];
  const manga: Item[] = [];
  const seen = new Set<string>();
  for (const p of api.posts()) {
    const c = api.character(p.charId);
    if (!c) continue;
    const id = p.media ?? (p.length ? c.id : undefined);
    if (id && !seen.has(id)) {
      seen.add(id);
      const m = media(id);
      const feat = (p.feat ?? []).map((f) => api.character(f)).filter(Boolean) as Character[];
      if (m.video) scenes.push({ key: `v-${id}`, kind: "scene", c, img: m.poster, video: m.video, feat });
      if (m.manga) manga.push({ key: `m-${id}`, kind: "manga", c, img: m.manga, feat });
    }
    if (p.image) stills.push({ key: `i-${p.id}`, kind: "still", c, img: p.image });
  }
  for (const c of api.characters()) {
    const m = media(c.id);
    if (m.poster && !seen.has(c.id)) stills.push({ key: `k-${c.id}`, kind: "still", c, img: m.poster });
  }
  // Deal them out so the wall mixes kinds instead of running in blocks.
  const out: Item[] = [];
  for (let i = 0; scenes.length + stills.length + manga.length > 0; i++) {
    const from = [scenes, stills, scenes, manga][i % 4];
    const next = from.shift() ?? scenes.shift() ?? stills.shift() ?? manga.shift();
    if (next) out.push(next);
  }
  return out;
}

function WallTile({ it, big }: { it: Item; big?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  // Scenes autoplay (muted, looping) while the tile is on screen, and pause when scrolled away.
  useEffect(() => {
    const v = ref.current;
    if (!v || reducedMotion() || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) v.play().then(() => setOn(true)).catch(() => {});
      else v.pause();
    }, { threshold: 0.35 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  const label = it.kind === "scene" ? "Scene" : it.kind === "manga" ? "原稿 Manga" : "Still";
  return (
    <Link to={`/c/${it.c.id}`} className={`wall-tile ${it.kind}${big ? " big" : ""}${on ? " playing" : ""}`}
      aria-label={`${label} by ${it.c.name}`}>
      <img src={it.img} alt="" loading="lazy" />
      {it.video && <video ref={ref} src={it.video} poster={it.img} muted loop playsInline preload="none" />}
      <span className="wall-kind">{it.kind === "scene" && <span aria-hidden="true">▶</span>}{label}</span>
      <span className="wall-who">
        <Avatar c={it.c} size={22} />
        {it.feat?.map((f) => <Avatar key={f.id} c={f} size={22} />)}
        <b>{it.c.name}</b>
        {it.c.sample ? <i>Yume Originals</i> : it.c.ticker ? <i className="lime">${it.c.ticker}</i> : null}
      </span>
    </Link>
  );
}

function Community() {
  const items = useMemo(wall, []);
  const [f, setF] = useState<"all" | Item["kind"]>("all");
  const shown = f === "all" ? items : items.filter((i) => i.kind === f);
  const filters = [["all", "All"], ["scene", "Scenes"], ["still", "Stills"], ["manga", "Manga pages"]] as const;
  return (
    <>
      <div className="wall-head">
        <h2>COMMUNITY <span className="kj lime">共同</span></h2>
        <p>Everything the cast has made so far: scenes, stills and the manga pages behind them. Your character's work lands here too.</p>
        <div className="chips" role="group" aria-label="Filter">
          {filters.map(([id, label]) => (
            <button key={id} type="button" className={`fchip${f === id ? " on" : ""}`} aria-pressed={f === id} onClick={() => setF(id)}>{label}</button>
          ))}
        </div>
      </div>
      <div className="wall">
        <Paged key={f} id={`wall-${f}`} items={shown} step={19}>{(it, i) => <WallTile key={it.key} it={it} big={f === "all" && i === 0} />}</Paged>
      </div>
    </>
  );
}

/* ---------- The page ---------- */

export default function Launch() {
  const navigate = useNavigate();
  const { config, loaded } = useRemote();
  const wallet = useWallet();
  const live = Boolean(API && config?.launch.live);
  const artOn = Boolean(API && config?.scenes);

  const [look, setLook] = useState<string>(useLocation().state?.say ?? "");
  const [rounds, setRounds] = useState<Round[]>([]);
  const [pick, setPick] = useState<StyleId | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [artError, setArtError] = useState("");
  const [v, setV] = useState({ name: "", ticker: "", kanji: "", world: "", bio: "", devBuySol: "" });
  const [stage, setStage] = useState<Stage>({ kind: "idle" });
  const [tab, setTab] = useState<"community" | "drafts" | "how">("community");
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  // Drawing clock: drives the progress bar, the stage line and each card's counter.
  const [startedAt, setStartedAt] = useState(0);
  const [nowMs, setNowMs] = useState(0);
  useEffect(() => {
    if (!drawing) return;
    const t = setInterval(() => setNowMs(Date.now()), 200);
    return () => clearInterval(t);
  }, [drawing]);

  const round = rounds[0];
  const busy = stage.kind === "busy";
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => { if (!busy) setStage({ kind: "idle" }); setV({ ...v, [k]: e.target.value }); };
  const ticker = (v.ticker || v.name).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
  const chosen = round?.options.find((o) => o.style === pick && o.state === "done");
  const missing = [!chosen && "pick one of the three styles", v.name.trim().length < 2 && "a name", ticker.length < 2 && "a ticker"].filter(Boolean) as string[];

  /** One round = the same description drawn in all three styles. Regenerate is simply another round. */
  async function generate() {
    if (drawing || busy) return;
    setArtError("");
    setDrawing(true);
    setStartedAt(Date.now());
    setNowMs(Date.now());
    setPick(null);
    try {
      let r = await postTeam<Round>("/v1/preview", { look, world: v.world });
      setRounds((all) => [r, ...all]);
      for (let i = 0; i < 180 && alive.current && r.options.some((o) => o.state === "pending"); i++) {
        await wait(i === 0 ? 1500 : 2000);
        r = await get<Round>(`/v1/preview/${r.id}`);
        const next = r;
        setRounds((all) => all.map((x) => (x.id === next.id ? next : x)));
      }
      if (r.options.every((o) => o.state === "failed")) setArtError("None of the three came out. Reword the description and try again.");
    } catch (e) {
      setArtError(errText(e));
    } finally {
      if (alive.current) setDrawing(false);
    }
  }

  /** prepare -> wallet signs each transaction -> confirm against the chain. `resume` finishes a launch whose coin already exists. */
  async function run(resume?: string) {
    let launchId = resume;
    let coinSent = Boolean(resume); // true once the create transaction has gone to the network
    try {
      const owner = wallet ?? (await connectWallet("Connect the wallet that will create your character's coin. It pays the network fee and any dev buy."));
      setStage({ kind: "busy", text: "Building your launch…" });
      const prepared = await postTeam<Prepared>("/v1/launch/prepare", resume ? { owner, launchId: resume } : { owner, ...v, ticker, previewId: round?.id, direction: pick });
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
          await refreshRemote(true);
          navigate(`/c/${out.id}`);
          return;
        }
        await wait(2000);
      }
      setStage({ kind: "error", text: "The transactions were sent but the coin is not confirmed yet. Wait a moment, then press Finish launch.", resume: launchId });
    } catch (e) {
      // Once the coin exists, the only safe way forward is to finish its fee route, never to start a second coin.
      setStage({ kind: "error", text: errText(e), resume: coinSent ? launchId : undefined });
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (missing.length > 0) return setStage({ kind: "needed", text: `Still needed: ${missing.join(", ")}.` });
    if (!live) return;
    void run();
  };

  const tooShort = look.trim().length < 20;
  const drafts = rounds.flatMap((r) => r.options.filter((o) => o.state === "done").map((o) => ({ ...o, round: r })));

  return (
    <Shell wide>
      <Head title="Create character" jp="作成">
        <span className={live ? "num lime" : "soon"} style={{ fontSize: 11 }}>{live ? "LAUNCHES OPEN" : "Not open yet"}</span>
      </Head>
      <div className="studio">
        <form className="studio-panel" onSubmit={submit} noValidate>
          <div className="studio-hero">
            <img src="/cast/arashi-kitsune.jpg" alt="" />
            <div>
              <b>YUME STUDIO</b>
              <span>Describe a character. Get key art, a coin and an opening scene with sound.</span>
            </div>
          </div>

          <div className="studio-model">
            <span className="studio-model-mark" aria-hidden="true"><Crane size={24} /></span>
            <div><span>Drawn by</span><b>Yume Studio · anime</b></div>
          </div>

          <section className="studio-box">
            <label htmlFor="lk"><i>1</i>Describe your character</label>
            <textarea id="lk" className="input" rows={5} value={look} onChange={(e) => setLook(e.target.value)} maxLength={400} disabled={drawing || busy}
              placeholder="A tall archer in a green cloak with a silver bow and a scar over one eye. Face, outfit, colours, one signature item." />
            <div className="studio-row">
              <span className="mu">{look.length}/400 · original characters only</span>
            </div>
            {drawing ? (
              <DrawProgress elapsed={(nowMs - startedAt) / 1000} done={round?.options.filter((o) => o.state !== "pending").length ?? 0} />
            ) : (
              <button type="button" className="btn ghost block" onClick={generate} disabled={!artOn || tooShort || busy}>
                {round ? "Regenerate" : "Generate 3 styles"}
              </button>
            )}
            {loaded && !artOn && <p className="studio-note">Art switches on when launches open. The three below are examples of each style.</p>}
            {artError && <p className="studio-note warn" role="alert">{artError}</p>}
          </section>

          <section className="studio-box">
            <span className="studio-lbl" id="st-lbl"><i>2</i>Pick a style</span>
            <div className="styles" role="group" aria-labelledby="st-lbl">
              {STYLES.map((s) => {
                const o = round?.options.find((x) => x.style === s.id);
                const ready = o?.state === "done";
                return (
                  <button type="button" key={s.id} className={`style${pick === s.id ? " on" : ""}${o?.state === "pending" ? " loading" : ""}`} aria-pressed={pick === s.id}
                    disabled={!ready || busy} onClick={() => setPick(s.id)}>
                    <span className="style-art">
                      <img src={ready ? o.url : s.example} alt={ready ? `${s.label} version of your character` : `Example of the ${s.label} style`} className={ready ? "" : "ex"} />
                      {!o && <em>Example</em>}
                      {o?.state === "pending" && <CardLoader elapsed={(nowMs - startedAt) / 1000} seed={s.id.length} />}
                      {o?.state === "failed" && <em>Didn't come out</em>}
                      {pick === s.id && <span className="style-check" aria-hidden="true">✓</span>}
                    </span>
                    <b>{s.label} <span className="kj">{s.jp}</span></b>
                    <small>{s.hint}</small>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="studio-box">
            <span className="studio-lbl"><i>3</i>Name the coin</span>
            <div className="frow">
              <div className="field" style={{ flex: "1 1 150px" }}><label htmlFor="nm">Name</label><input id="nm" className="input" value={v.name} onChange={set("name")} placeholder="Mika" maxLength={32} disabled={busy} /></div>
              <div className="field" style={{ flex: "0 1 120px" }}><label htmlFor="tk">Ticker</label><input id="tk" className="input num" value={v.ticker} onChange={set("ticker")} placeholder={ticker ? `$${ticker}` : "$MIKA"} maxLength={11} disabled={busy} /></div>
            </div>
            <div className="field devbuy">
              <label htmlFor="db">Dev buy <span className="mu">(optional)</span></label>
              <div className="devbuy-in">
                <input id="db" className="input num" inputMode="decimal" value={v.devBuySol} onChange={set("devBuySol")} placeholder="0" disabled={busy} aria-describedby="db-hint" />
                <span className="num">SOL</span>
              </div>
              <div className="devbuy-quick" role="group" aria-label="Quick dev buy amounts">
                {["0", "0.1", "0.5", "1"].map((x) => (
                  <button type="button" key={x} className={(v.devBuySol || "0") === x ? "on" : ""} onClick={() => setV({ ...v, devBuySol: x === "0" ? "" : x })} disabled={busy}>{x === "0" ? "None" : `${x} SOL`}</button>
                ))}
              </div>
              <small id="db-hint" className="mu">Buy your own coin in the same transaction that creates it, before anyone else can. Up to 10 SOL.</small>
            </div>
            <details className="studio-more">
              <summary>More details (optional)</summary>
              <div className="frow">
                <div className="field" style={{ flex: "0 1 84px" }}><label htmlFor="kj">Kanji</label><input id="kj" className="input kj" value={v.kanji} onChange={set("kanji")} placeholder="弓" maxLength={2} disabled={busy} /></div>
                <div className="field" style={{ flex: "1 1 150px" }}><label htmlFor="wd">World</label><input id="wd" className="input" value={v.world} onChange={set("world")} placeholder="Glass Forest" maxLength={40} disabled={busy} /></div>
              </div>
              <div className="field"><label htmlFor="bio">Bio, in their own voice</label><textarea id="bio" className="input" rows={2} value={v.bio} onChange={set("bio")} placeholder="I never miss twice. Ask the last one." maxLength={240} disabled={busy} /></div>
            </details>
            <div className="studio-facts">
              <span>Launches on <b className="num">Pump.fun · SOL</b></span>
              <span>Creator fees <b className="num">→ treasury, locked</b></span>
            </div>
          </section>

          <div className="studio-go">
            {stage.kind !== "idle" && <p className="studio-note warn" role="status" style={busy ? { borderColor: "var(--p)" } : undefined}>{stage.text}</p>}
            {stage.kind === "error" && stage.resume ? (
              <button type="button" className="btn block" onClick={() => run(stage.resume)}>Finish launch</button>
            ) : (
              <button type="submit" className="btn block" disabled={busy || (loaded && !live)}>
                {busy ? "Launching…" : !live ? "Launches open soon" : wallet ? `Launch ${ticker ? `$${ticker}` : ""} with ${short(wallet)}` : "Connect wallet and launch"}
              </button>
            )}
            <p>Two approvals in your wallet: create the coin on Pump.fun (with your dev buy, if you set one), then lock its creator fees to the treasury that pays for the scenes.</p>
          </div>
        </form>

        <div className="studio-feed">
          <div className="studio-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === "community"} className={tab === "community" ? "on" : ""} onClick={() => setTab("community")}>Community</button>
            <button type="button" role="tab" aria-selected={tab === "drafts"} className={tab === "drafts" ? "on" : ""} onClick={() => setTab("drafts")}>Your drafts{drafts.length > 0 && <i>{drafts.length}</i>}</button>
            <button type="button" role="tab" aria-selected={tab === "how"} className={tab === "how" ? "on" : ""} onClick={() => setTab("how")}>How it works</button>
          </div>
          {tab === "community" && <Community />}
          {tab === "drafts" && (
            drafts.length === 0 ? (
              <p className="studio-empty">Nothing yet. Describe a character on the left and generate three styles; every version you make shows up here until you leave the page.</p>
            ) : (
              <div className="wall">
                {drafts.map((d) => (
                  <button type="button" key={`${d.round.id}-${d.style}`} className="wall-tile still" disabled={d.round.id !== round?.id}
                    onClick={() => setPick(d.style)} title={d.round.id === round?.id ? "Use this one" : "From an earlier round"}>
                    <img src={d.url} alt={`${d.style} draft`} loading="lazy" />
                    <span className="wall-kind">{STYLES.find((s) => s.id === d.style)?.label}</span>
                    <span className="wall-who"><b>{d.round.id === round?.id ? (pick === d.style ? "Selected" : "Use this one") : "Earlier round"}</b></span>
                  </button>
                ))}
              </div>
            )
          )}
          {tab === "how" && <div className="studio-how"><HowItWorks /></div>}
        </div>
      </div>
    </Shell>
  );
}
