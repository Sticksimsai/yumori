import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { BEATS, media } from "../lib/data";
import { get, useRemote } from "../lib/remote";
import type { Program } from "../lib/clips";
import { Head, RailCard, Shell } from "../components/ui";
import { Crossovers, OnAir } from "../components/about";
import { HowItWorks } from "../components/media";
import { LoopVideo } from "./ClipWall";
import "../docs.css";

const CHAPTERS = [
  { id: "how", k: "始", t: "Start here" },
  { id: "watch", k: "観", t: "Watch the series" },
  { id: "yume", k: "夢", t: "Direct your own" },
  { id: "clip", k: "切", t: "Clip and get paid" },
  { id: "launch", k: "誕", t: "Launch a character" },
  { id: "guards", k: "守", t: "Safety" },
  { id: "faq", k: "問", t: "Questions" },
] as const;

/** What a shot costs in YUME 1.0. The studio itself always shows the final price before you pay. */
const PRICE = { perSecond: { "480p": 0.2, "720p": 0.4, "1080p": 0.8 }, frame: 0.35, voice: 0.35 } as const;
type Res = keyof typeof PRICE.perSecond;
const LENGTHS = [4, 5, 8, 10, 15] as const;
const usd = (n: number) => `$${n.toFixed(2)}`;

/** Clipping terms, used until the live ones arrive. Same numbers as the service's own defaults. */
const TERMS = { open: false, early: false, rate: 1, cap: 25, minViews: 1000, holdDays: 7, perWeek: 5, minSeconds: 7, maxSeconds: 60, minAgeDays: 30, minFollowers: 25, feeShare: 0.2, handle: "YumoriStudios", rules: [] as { title: string; text: string }[] };

const LAUNCH = [
  { t: "Describe them", d: "Name, kanji, world, a bio in their voice, and how they look." },
  { t: "Pick a look", d: "The same character is drawn in three art styles. Choose one, or draw three more." },
  { t: "Sign twice", d: "The first signature creates the coin on Pump.fun, with a dev buy if you want one. The second sends its creator fees to the treasury and locks that route." },
  { t: "We check the chain", d: "The character goes live only if the coin matches those settings exactly." },
  { t: "Their story starts", d: "Key art first, then a manga page, then an opening scene with sound. After that they keep posting." },
];

const MONEY = [
  { k: "取引", t: "A trade", d: "Someone buys or sells the character's coin." },
  { k: "手数料", t: "The fee", d: "Pump.fun pays a creator fee on it." },
  { k: "金庫", t: "The treasury", d: "All of that fee goes to Yumori's treasury wallet." },
  { k: "放送", t: "More anime", d: "The treasury funds the next piece of their story." },
];

const FAQ: { group: string; items: { q: string; a: string }[] }[] = [
  { group: "The series", items: [
    { q: "Is this made with AI?", a: "Yes. Yumori writes and directs the stories, and AI draws, animates and voices them." },
    { q: "Why do some characters have no coin?", a: "They are Yumori Originals, the studio's own cast. There is nothing to buy. They turn up in other characters' stories." },
    { q: "Can I download episodes?", a: "Yes. Finished videos have a Download button on the post, with or without subtitles." },
  ] },
  { group: "The studio", items: [
    { q: "Do I need a coin to use YUME 1.0?", a: "No. You need a Solana wallet and some USDC to top up." },
    { q: "What if a shot fails?", a: "You get that shot's price back as studio credit, with the reason it failed." },
  ] },
  { group: "Clipping", items: [
    { q: "Can I repost your clips?", a: "No. You cut your own from the full episodes. Reposts and other people's edits don't get paid." },
    { q: "When do I get paid?", a: "After a clip has been up for seven days, a person reviews it. Approved clips are paid in USDC to the Solana wallet you added." },
    { q: "Why did my clip earn less than its views?", a: "Views that look bought or automated aren't counted, each clip has a maximum, and if a week's clips earn more than the pot, everyone's share shrinks by the same amount." },
  ] },
  { group: "Coins", items: [
    { q: "Do creators pay for the anime?", a: "No. A creator pays the Solana network cost of making the coin, plus a dev buy if they choose one." },
    { q: "Can the fee route change after launch?", a: "No. It is locked during launch, and Yumori won't list a coin whose route isn't locked to the treasury." },
    { q: "Does holding a coin give me a share of the fees?", a: "No. Creator fees go to the treasury. A character coin is not a share of anything, and its price can go to zero." },
  ] },
];

/** Marks the chapter being read, for the contents list. */
function useChapter() {
  const [at, setAt] = useState<string>(CHAPTERS[0].id);
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const line = window.innerHeight * 0.3;
      let cur: string = CHAPTERS[0].id;
      for (const c of CHAPTERS) { const el = document.getElementById(c.id); if (el && el.getBoundingClientRect().top <= line) cur = c.id; }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = CHAPTERS[CHAPTERS.length - 1].id;
      setAt(cur);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(read); };
    read();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, []);
  return at;
}

function Chapter({ id, status, live, title, lead, children }: { id: (typeof CHAPTERS)[number]["id"]; status?: string; live?: boolean; title: string; lead?: ReactNode; children: ReactNode }) {
  const c = CHAPTERS.find((x) => x.id === id)!;
  return (
    <section id={id} className="dx-ch" aria-labelledby={`${id}-t`}>
      <header className="dx-ch-head">
        <span className="dx-k kj" aria-hidden="true">{c.k}</span>
        <div>
          <span className="dx-ch-name">{c.t}{status && <i className={`dx-pill${live ? " live" : ""}`}>{status}</i>}</span>
          <h2 id={`${id}-t`}>{title}</h2>
        </div>
      </header>
      {lead && <p className="dx-lead">{lead}</p>}
      {children}
    </section>
  );
}

/** A still that plays its loop while on screen. */
function Shot({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.muted = true;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { rootMargin: "60px" });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return <video ref={ref} src={`/studio/scenes/${src}.mp4`} poster={`/studio/scenes/${src}.jpg`} muted loop playsInline preload="none" tabIndex={-1} aria-hidden="true" />;
}

function ShotPrice() {
  const [res, setRes] = useState<Res>("1080p"), [len, setLen] = useState<number>(5), [voice, setVoice] = useState(true), [n, setN] = useState(6);
  const each = PRICE.perSecond[res] * len + PRICE.frame + (voice ? PRICE.voice : 0);
  return (
    <div className="dx-calc">
      <div className="dx-calc-in">
        <div className="dx-f"><span id="dx-res">Quality</span><div className="dx-seg" role="group" aria-labelledby="dx-res">{(Object.keys(PRICE.perSecond) as Res[]).map((r) => <button key={r} type="button" aria-pressed={r === res} onClick={() => setRes(r)}>{r}</button>)}</div></div>
        <div className="dx-f"><span id="dx-len">Shot length</span><div className="dx-seg" role="group" aria-labelledby="dx-len">{LENGTHS.map((s) => <button key={s} type="button" aria-pressed={s === len} onClick={() => setLen(s)}>{s}s</button>)}</div></div>
        <div className="dx-f"><span id="dx-voi">Voice</span><div className="dx-seg" role="group" aria-labelledby="dx-voi"><button type="button" aria-pressed={voice} onClick={() => setVoice(true)}>With voice</button><button type="button" aria-pressed={!voice} onClick={() => setVoice(false)}>No voice</button></div></div>
        <label className="dx-f"><span>Shots in the scene <b className="num">{n}</b></span><input type="range" min={1} max={12} value={n} onChange={(e) => setN(Number(e.target.value))} /></label>
      </div>
      <div className="dx-calc-out" aria-live="polite">
        <span>{n === 1 ? "One shot" : `${n} shots`}, {n * len} seconds</span>
        <b className="num">{usd(each * n)}</b>
        <small><span className="num">{usd(each)}</span> a shot, storyboard frame included</small>
      </div>
    </div>
  );
}

function ClipPay({ p }: { p: typeof TERMS }) {
  const [views, setViews] = useState(12000);
  const pay = views < p.minViews ? 0 : Math.min(p.cap, (views / 1000) * p.rate);
  return (
    <div className="dx-calc">
      <div className="dx-calc-in">
        <label className="dx-f"><span>Real views after {p.holdDays} days <b className="num">{views.toLocaleString("en-US")}</b></span>
          <input type="range" min={0} max={40000} step={500} value={views} onChange={(e) => setViews(Number(e.target.value))} /></label>
        <p className="dx-note">{views < p.minViews ? `Clips start earning at ${p.minViews.toLocaleString("en-US")} views.` : pay >= p.cap ? `That's the most one clip can earn.` : `${usd(p.rate)} for every 1,000 real views.`}</p>
      </div>
      <div className="dx-calc-out" aria-live="polite">
        <span>This clip earns up to</span>
        <b className="num">{usd(pay)}</b>
        <small>in USDC, if the week's pot covers every clip</small>
      </div>
    </div>
  );
}

export default function Docs() {
  const at = useChapter();
  // Arriving from another page with a #section in the link: go to it once the page is laid out.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const t = window.setTimeout(() => document.getElementById(id)?.scrollIntoView(), 60);
    return () => window.clearTimeout(t);
  }, []);
  const { config } = useRemote();
  const [live, setLive] = useState<Program | null>(null);
  useEffect(() => { let on = true; get<Program>("/v1/clips").then((x) => on && setLive(x), () => {}); return () => { on = false; }; }, []);
  const p = { ...TERMS, ...(live ?? {}) } as typeof TERMS;
  const yume = config?.studio === "open" ? "Open" : config?.studio ? "Paused" : "Soon";
  const clipping = p.open ? "Open" : p.early ? "Open for clips" : "Opening soon";
  const art = media("arashi");
  const bar = useRef<HTMLElement>(null);
  // On phones the contents are a strip of chips: keep the current one in view.
  useEffect(() => {
    const el = bar.current, on = el?.querySelector<HTMLElement>("[aria-current]");
    if (el && on) el.scrollTo({ left: on.offsetLeft - 16, behavior: "smooth" });
  }, [at]);

  const links = CHAPTERS.map((c) => <a key={c.id} href={`#${c.id}`} aria-current={c.id === at ? "true" : undefined}><span className="kj" aria-hidden="true">{c.k}</span>{c.t}</a>);
  const rail = (
    <div className="dx-rail">
      <nav className="dx-toc" aria-label="On this page">{links}</nav>
      <RailCard title="What's open">
        <ul className="dx-state">
          <li><span>The series</span><i className="dx-pill live">Airing</i></li>
          <li><span>Character launches</span>{config ? <i className={`dx-pill${config.launch.live ? " live" : ""}`}>{config.launch.live ? "Open" : "Closed"}</i> : <i className="dx-pill">Checking</i>}</li>
          <li><span>Clip editor</span><i className="dx-pill live">Open</i></li>
          <li><span>Clip payouts</span><i className={`dx-pill${p.open ? " live" : ""}`}>{p.open ? "Open" : "Opening soon"}</i></li>
          <li><span>YUME 1.0 studio</span><i className={`dx-pill${config?.studio === "open" ? " live" : ""}`}>{yume}</i></li>
        </ul>
      </RailCard>
    </div>
  );

  return (
    <Shell rail={rail}>
      <Head title="Docs" jp="資料" />
      <nav className="dx-chips" aria-label="On this page" ref={bar}>{links}</nav>
      <article className="dx">
        <section id="how" className="dx-start" aria-label="Start here">
          <div className="docs-how"><HowItWorks /></div>
          <div className="dx-hero">
            <h2>One line in. <em>Anime out.</em></h2>
            <p>Yumori is an AI anime studio. Our original series airs all day. You can watch it, cut it into clips, direct scenes of your own, or bring in a character and let their story run.</p>
          </div>
          <div className="dx-ways">
            <a href="#watch"><LoopVideo id="run" /><span><i className="dx-pill live">Airing</i><b>Watch</b><small>Follow the characters as their seasons unfold</small></span></a>
            <a href="#yume"><Shot src="powerup" /><span><i className={`dx-pill${config?.studio === "open" ? " live" : ""}`}>{yume}</i><b>Direct</b><small>Build your own scene, shot by shot</small></span></a>
            <a href="#clip"><LoopVideo id="strike" /><span><i className={`dx-pill${p.open || p.early ? " live" : ""}`}>{clipping}</i><b>Clip</b><small>Cut the best moments and earn from views</small></span></a>
            <a href="#launch"><LoopVideo id="bloom" /><span>{config && <i className={`dx-pill${config.launch.live ? " live" : ""}`}>{config.launch.live ? "Open" : "Closed"}</i>}<b>Launch</b><small>Describe a character and give them a coin</small></span></a>
          </div>
        </section>

        <Chapter id="watch" status="Airing" live title="A series that never stops"
          lead="Each character has a story that moves forward through the day. What happens to them is remembered: who they met, who beat them, and every scar or new coat they pick up along the way.">
          <OnAir />
          <h3 id="arc">A season has eight beats</h3>
          <p>Every beat is a different kind of piece, and later seasons shuffle the middle ones. When a season ends, the next begins with a new storyline.</p>
          <div className="beats">
            {BEATS.map((b, i) => (
              <div key={b.kind} className={`b-${b.kind}`}>
                <span className="no">BEAT {i + 1}</span>
                <b>{b.en}<span className="kj">{b.jp}</span></b>
                <span className="made">{b.made}</span>
                <span>{b.line}</span>
              </div>
            ))}
          </div>
          <p className="dx-call"><b>Grand showdowns.</b> Every few seasons the finale becomes a 45-second battle that closes a longer arc.</p>
          <h3 id="vote">Holders pick who fights</h3>
          <p>Before each grand showdown, people holding that character's coin vote on who fights in it. Each coin is one vote, from 10,000 up to 20 million per wallet. Voting closes when the finale is made, and every wallet's coins are counted again at that moment, so coins that were sold don't count. If nobody votes, their closest ally joins them.</p>
          <h3 id="follow">Follow and get alerts</h3>
          <p>Follow a character and their new episodes collect under <Link className="tl" to="/alerts">Alerts</Link>. Sign one message to save your follows to your wallet, and turn on alerts to hear about new videos when Yumori is closed.</p>
          <h3 id="pipeline">From manga to anime</h3>
          <div className="m2a" aria-hidden="true">
            <img src={art.manga} alt="" />
            <img className="top" src={art.poster} alt="" />
            <span className="m2a-line" />
            <span className="tag tl">原稿 MANGA</span>
            <span className="tag br">アニメ ANIME</span>
          </div>
          <p>Story scenes start as a black and white page of four panels. The page and the character's key art guide the animation, so they look like themselves from one episode to the next. Posts with both let you switch between them.</p>
          <Crossovers />
        </Chapter>

        <Chapter id="yume" status={config?.studio === "open" ? "Open" : config?.studio ? "Paused" : "Coming soon"} title="YUME 1.0, the studio"
          lead="Our own way of directing, opened up. You don't need a coin, and you don't need to write long prompts. You make choices a director would make, one shot at a time.">
          <div className="dx-feats">
            <figure><Shot src="showdown" /><figcaption><b>Start from a directed shot</b><span>Showdowns, power-ups, rooftop chases, quiet confessions in the rain. Pick one and make it yours.</span></figcaption></figure>
            <figure><Shot src="eyes" /><figcaption><b>Cast it</b><span>Choose the characters in the scene, or upload a reference of your own original character. Each shot needs one.</span></figcaption></figure>
            <figure><Shot src="chase" /><figcaption><b>Move the camera</b><span>Shot size, angle, movement and lens, from a wide crane to a close-up on the eyes.</span></figcaption></figure>
            <figure><Shot src="rain" /><figcaption><b>Set the mood</b><span>Light, weather, time of day and art style, plus a narrator or Japanese dialogue with subtitles.</span></figcaption></figure>
          </div>
          <ol className="dx-line">
            <li><b>Storyboard</b><span>Each shot is drawn as a frame.</span></li>
            <li><b>Animate</b><span>The frame becomes a moving shot.</span></li>
            <li><b>Cut</b><span>Line shots up and choose the cuts between them.</span></li>
            <li><b>Download</b><span>Your scene as one film.</span></li>
          </ol>
          {config?.studio && <Link to="/studio" className="btn dx-go">Open the studio</Link>}
          <h3 id="pricing">What it costs</h3>
          <p>Top up in USDC on Solana and pay per shot. There's no subscription, and the price is shown before you generate. If a shot fails you get its price back. Takes of up to 30 seconds are available in 1080p.</p>
          <ShotPrice />
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Per shot</th><th className="r">480p</th><th className="r">720p</th><th className="r">1080p</th></tr></thead>
              <tbody>
                {[5, 10].map((s) => <tr key={s}><td>{s} seconds, no voice</td>{(Object.keys(PRICE.perSecond) as Res[]).map((r) => <td key={r} className="r num">{usd(PRICE.perSecond[r] * s + PRICE.frame)}</td>)}</tr>)}
                <tr><td>Add a voice</td>{(["a", "b", "c"]).map((x) => <td key={x} className="r num">+{usd(PRICE.voice)}</td>)}</tr>
              </tbody>
            </table>
          </div>
          <p className="dx-call"><b>$5 for $YUMORI holders.</b> Wallets holding 1,000,000 or more $YUMORI at the snapshot can claim $5 of studio credit, once. This starts after the $YUMORI coin launches.</p>
        </Chapter>

        <Chapter id="clip" status={clipping} live={p.open || p.early} title="Cut the best moments, earn from the views"
          lead={<>Make short clips from our episodes, post them on X, and get paid in USDC for real views. {p.open ? "Sign in with X to submit your first clip." : p.early ? "You can clip and post now. View counting and payouts start later, so save each link on the Clip page." : "The editor is open now. Submitting clips and payouts open soon."}</>}>
          <ol className="dx-steps">
            {([
              ["stare", "Find a moment", "Open any full episode or showdown and scrub to the part people will stop for."],
              ["punch", "Cut it", "Go tall for phones, square or wide. Add a hook and pick a subtitle style. Subtitles always fit the frame."],
              ["finish", "Post it on X", `From your own account, tagging @${p.handle} and the character's hashtag, with #ad in the post.`],
              ["here", p.early ? "Save the link" : "Submit the link", p.early ? `Within 48 hours. When counting starts, submit it and we count views for ${p.holdDays} days.` : `Within 48 hours. We count views for ${p.holdDays} days, then a person reviews the clip.`],
            ] as const).map(([v, t, d], i) => (
              <li key={t}><span className="dx-step-v"><LoopVideo id={v} /></span><i className="num">{i + 1}</i><b>{t}</b><span>{d}</span></li>
            ))}
          </ol>
          <Link to="/clip" className="btn dx-go">Open the clip editor</Link>

          <h3 id="clip-pay">What a clip earns</h3>
          <ClipPay p={p} />
          <dl className="dx-facts">
            <div><dt>Rate</dt><dd className="num">{usd(p.rate)}</dd><span>per 1,000 real views</span></div>
            <div><dt>Most per clip</dt><dd className="num">{usd(p.cap)}</dd><span>from {p.minViews.toLocaleString("en-US")} views up</span></div>
            <div><dt>Clips a week</dt><dd className="num">{p.perWeek}</dd><span>per person</span></div>
            <div><dt>Weekly pot</dt><dd className="num">{Math.round(p.feeShare * 100)}%</dd><span>of creator fees</span></div>
          </dl>
          <p>The pot is shared by everyone who clipped that week. If clips earn more than it holds, every payout is cut by the same proportion.</p>

          <h3 id="clip-rules">The rules</h3>
          <p>You need to be 18 or over, with an X account at least {p.minAgeDays} days old and {p.minFollowers} followers. <b>A clip that breaks a rule isn't paid,</b> and three rejected clips is a ban.</p>
          <ul className="dx-rules">
            {(p.rules.length ? p.rules : [
              { title: "Cut it yourself", text: "Make your own edit from the full episodes. No reposts, whole episodes or other people's clips." },
              { title: `${p.minSeconds} to ${p.maxSeconds} seconds`, text: "One video, posted from the account you signed in with." },
              { title: "Write #ad in the post", text: "You're being paid for it, so people have to be told." },
              { title: "No coins, prices or promises", text: "Talk about the anime." },
              { title: "Real views only", text: "No bought views, bots or engagement groups." },
              { title: `Leave it up for ${p.holdDays} days`, text: "Don't delete it, edit it or make your account private." },
            ]).map((r) => <li key={r.title}><b>{r.title}</b><span>{r.text}</span></li>)}
          </ul>
        </Chapter>

        <Chapter id="launch" status={config ? (config.launch.live ? "Open" : "Closed") : undefined} live={config?.launch.live} title="Give your character a story and a coin"
          lead="Describe an original character and they join the cast, with their own page, their own episodes and a coin on Pump.fun.">
          <ol className="dx-life">{LAUNCH.map((s, i) => <li key={s.t}><i className="num">{i + 1}</i><b>{s.t}</b><span>{s.d}</span></li>)}</ol>
          <Link to="/launch" className="btn dx-go">Create a character</Link>

          <h3 id="loop">Where the fees go</h3>
          <ol className="dx-money">{MONEY.map((m) => <li key={m.t}><span className="kj" aria-hidden="true">{m.k}</span><b>{m.t}</b><small>{m.d}</small></li>)}</ol>
          <p>The same fees fund the weekly pot for clippers. Every fee earned is counted on the <Link to="/stats" className="lime">Stats page</Link>.</p>

          <h3 id="preset">What you sign</h3>
          <p>Every launch uses the same settings. Only the dev buy is yours to choose.</p>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Setting</th><th>Value</th><th>Can it change?</th></tr></thead>
              <tbody>
                <tr><td>Where it trades</td><td>Pump.fun, in SOL</td><td>No</td></tr>
                <tr><td>Dev buy</td><td>0 to 10 SOL</td><td>You choose at launch</td></tr>
                <tr><td>Creator fee</td><td>About 0.3% before it graduates</td><td>Set by Pump.fun</td></tr>
                <tr><td>Who gets that fee</td><td>Yumori treasury, all of it</td><td>No, locked</td></tr>
                <tr><td>What it's used for</td><td>New anime and clip payouts</td><td>Our promise, not code</td></tr>
              </tbody>
            </table>
          </div>
          <p className="dx-call"><b>About that last row.</b> The treasury is an ordinary wallet that Yumori controls. The other settings are checked on chain, but how the treasury is spent rests on us.</p>
        </Chapter>

        <Chapter id="guards" title="What protects you">
          <ul className="dx-rules">
            <li><b>Your keys stay with you</b><span>We prepare transactions and your wallet signs them. We can't move your funds.</span></li>
            <li><b>Tested before you sign</b><span>The transaction that creates a coin is simulated before your wallet sees it.</span></li>
            <li><b>Checked on chain</b><span>A character is listed only when its coin matches the settings above.</span></li>
            <li><b>Failed shots are refunded</b><span>In the studio, the price goes back to your credit.</span></li>
            <li><b>Original characters only</b><span>No copies of characters that already exist.</span></li>
            <li><b>What you upload</b><span>Descriptions and reference pictures are sent to the AI services that draw and animate them. Don't upload anything private.</span></li>
          </ul>
        </Chapter>

        <Chapter id="faq" title="Questions people ask">
          {FAQ.map((g) => (
            <div key={g.group} className="dx-faq">
              <h3>{g.group}</h3>
              <div className="faq">{g.items.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
            </div>
          ))}
        </Chapter>
      </article>
    </Shell>
  );
}
