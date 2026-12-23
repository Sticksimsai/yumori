// What viewers keep with their wallet: who they follow, their votes on the next grand showdown, and alerts for new
// episodes. Signing in is one signed message; nothing here ever builds or asks for a transaction.
//
// Votes: a wallet votes in a character's ballot with the coins of that character it holds, up to a cap. Every wallet
// is counted again before a result is taken, and a few times a day, so coins can't be voted with and passed on.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import webpush from "web-push";
import { verifySignature } from "./studio.mjs";

export class FanError extends Error { constructor(code, status, detail) { super(code); Object.assign(this, { code, status, detail }); } }
const B58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/, MAX_FANS = 200_000, DAY = 86_400_000;
export const VOTE_MIN = 10_000, VOTE_CAP = 20_000_000; // the cap is 2% of a coin's supply
/** Browsers' own delivery services: the only addresses an alert is ever sent to. */
const PUSH_HOST = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/;

/** Kept in its own row, so a busy evening of votes never rewrites the whole site state. */
export async function createFanStore(env = process.env, pool = null, current = async () => true) {
  const data = { follows: {}, votes: {}, closed: {}, push: {}, sent: null };
  let write = async () => {};
  if (env.DATABASE_URL || pool) {
    const { default: pg } = await import("pg");
    const db = pool ?? new pg.Pool({ connectionString: env.DATABASE_URL, max: 2, ssl: /\.render\.com/.test(env.DATABASE_URL) ? { rejectUnauthorized: false } : undefined });
    db.on?.("error", (e) => console.error("fan_pool", e.message));
    await db.query("CREATE TABLE IF NOT EXISTS yumori_state (key text PRIMARY KEY, value jsonb NOT NULL)");
    Object.assign(data, (await db.query("SELECT value FROM yumori_state WHERE key = 'fans'")).rows[0]?.value ?? {});
    write = (json) => db.query("INSERT INTO yumori_state (key, value) VALUES ('fans', $1) ON CONFLICT (key) DO UPDATE SET value = $1", [json]);
  }
  let queue = Promise.resolve(), waiting = null;
  const save = () => (waiting ??= queue = queue.then(async () => { waiting = null; if (await current()) await write(JSON.stringify(data)); }).catch((e) => console.error("fan_save_failed", e instanceof Error ? e.message : e)));
  if (!data.secret || !data.vapid) {
    data.secret ??= randomBytes(32).toString("hex");
    data.vapid ??= webpush.generateVAPIDKeys();
    await save();
  }
  return { data, save, current };
}

export function createFans({ db, chain = null, ballots = () => [], posts = () => [], character = () => null, site = "", origin = "", now = () => Date.now(), send = webpush.sendNotification.bind(webpush), log = console }) {
  const d = db.data;
  const mac = (s) => createHmac("sha256", d.secret).update(s).digest("base64url");
  const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

  // ── Signing in. Nothing is remembered between the message and the signature, so a restart in between is harmless. ──
  const textFor = (wallet, at) => `Yumori: save who I follow, vote and get alerts\n\nWallet: ${wallet}\nTime: ${at}\nNonce: ${mac(`msg|${wallet}|${at}`).slice(0, 24)}\n\nThis will not trigger a transaction or cost anything.`;
  function hello(wallet) {
    if (!B58.test(wallet ?? "")) throw new FanError("bad_wallet", 400, "That isn't a Solana wallet address.");
    return { message: textFor(wallet, new Date(now()).toISOString()) };
  }
  function session(wallet, message, signature) {
    const at = /\nTime: (\S+)\n/.exec(message ?? "")?.[1], age = now() - Date.parse(at ?? "");
    if (!B58.test(wallet ?? "") || !(age >= 0 && age < 10 * 60_000) || message !== textFor(wallet, at) || !verifySignature(wallet, message, String(signature))) throw new FanError("bad_signature", 401, "The wallet signature didn't match. Try again.");
    const body = `${wallet}.${now() + 30 * DAY}`;
    return { token: `${body}.${mac(`tok|${body}`)}`, ...me(wallet) };
  }
  function auth(token) {
    const [wallet, exp, sig] = String(token ?? "").split(".");
    if (!sig || !same(sig, mac(`tok|${wallet}.${exp}`)) || Number(exp) < now()) throw new FanError("sign_in", 401, "Sign in with your wallet again.");
    return wallet;
  }

  // ── Follows ──
  function me(wallet) {
    const votes = {};
    for (const b of ballots()) { const v = d.votes[b.key]?.[wallet]; if (v) votes[b.key] = { pick: v.pick, weight: v.weight }; }
    return { wallet, follows: d.follows[wallet] ?? [], votes, alerts: (d.push[wallet] ?? []).length > 0 };
  }
  async function follow(wallet, { add = [], remove = [] } = {}) {
    if (!Array.isArray(add) || !Array.isArray(remove)) throw new FanError("bad_list", 400);
    if (!d.follows[wallet] && Object.keys(d.follows).length >= MAX_FANS) throw new FanError("full", 503, "Can't save right now. Try again later.");
    const drop = new Set(remove);
    d.follows[wallet] = [...new Set([...add.slice(0, 200).filter((id) => typeof id === "string" && character(id)), ...(d.follows[wallet] ?? [])])].filter((id) => !drop.has(id)).slice(0, 200);
    await db.save();
    return me(wallet);
  }

  // ── Votes ──
  async function held(wallet, mint) {
    const { PublicKey } = await import("@solana/web3.js");
    const r = await chain.getParsedTokenAccountsByOwner(new PublicKey(wallet), { mint: new PublicKey(mint) });
    return r.value.reduce((t, { account }) => t + Number(account.data?.parsed?.info?.tokenAmount?.uiAmount ?? 0), 0);
  }
  const weigh = (n) => (n >= VOTE_MIN ? Math.min(VOTE_CAP, Math.floor(n)) : 0);
  function tally(key) {
    const by = {};
    let voters = 0, total = 0;
    for (const v of Object.values(d.votes[key] ?? {})) { if (!v.weight) continue; voters++; total += v.weight; by[v.pick] = (by[v.pick] ?? 0) + v.weight; }
    return { by, voters, total };
  }
  const lead = (key, options) => { const { by } = tally(key); return options.filter((id) => by[id]).sort((a, b) => by[b] - by[a])[0] ?? null; };

  /** What the site shows: every open ballot, soonest showdown first. */
  function list() {
    return {
      min: VOTE_MIN, cap: VOTE_CAP, pushKey: d.vapid.publicKey,
      ballots: ballots().map(({ key, id, season, left, options, usual }) => { const t = tally(key), done = d.closed[key]; return { key, id, season, left, usual, options: options.map((o) => ({ id: o, votes: (done?.by ?? t.by)[o] ?? 0 })), voters: done?.voters ?? t.voters, total: done?.total ?? t.total, ...(done ? { closed: true, winner: done.pick } : {}) }; }),
    };
  }
  const busy = new Set();
  async function vote(wallet, { id, pick } = {}) {
    const b = ballots().find((x) => x.id === id);
    if (!b) throw new FanError("no_ballot", 404, "There's no vote open for this character.");
    if (d.closed[b.key]) throw new FanError("closed", 409, "Voting has closed. The showdown is being made.");
    if (!b.options.includes(pick)) throw new FanError("bad_pick", 400, "Pick someone from the list.");
    if (!chain) throw new FanError("chain_offline", 503, "Can't check your coins right now. Try again soon.");
    if (busy.has(wallet)) throw new FanError("slow_down", 429, "One moment, still counting your last vote.");
    busy.add(wallet);
    try {
      let n;
      try { n = await held(wallet, b.mint); } catch { throw new FanError("chain_offline", 503, "Can't check your coins right now. Try again soon."); }
      const weight = weigh(n), c = character(id);
      if (!weight) throw new FanError("not_holder", 403, `You need at least ${VOTE_MIN.toLocaleString("en-US")} $${c?.ticker ?? ""} in this wallet to vote.`);
      if (d.closed[b.key]) throw new FanError("closed", 409, "Voting has closed. The showdown is being made.");
      (d.votes[b.key] ??= {})[wallet] = { pick, weight, at: new Date(now()).toISOString() };
      await db.save();
      return { ...me(wallet), ...list() };
    } finally { busy.delete(wallet); }
  }
  /** Read every voter's coins again. A wallet that can't be read keeps what it had; one that sold counts for less. */
  async function recount(b) {
    const all = Object.entries(d.votes[b.key] ?? {});
    if (!chain) return;
    for (let i = 0; i < all.length; i += 4) await Promise.all(all.slice(i, i + 4).map(async ([w, v]) => { try { v.weight = weigh(await held(w, b.mint)); } catch { /* keep the last count */ } }));
  }
  /** The finale is about to be made: count once more, close the ballot and say who won. The answer never changes after that. */
  async function winner(id, season) {
    const b = ballots().find((x) => x.id === id && x.season === season + 1);
    if (!b) return null;
    if (d.closed[b.key]) return d.closed[b.key].pick;
    if (!Object.keys(d.votes[b.key] ?? {}).length) return null;
    await recount(b);
    const pick = lead(b.key, b.options), t = tally(b.key);
    if (!pick) return null;
    d.closed[b.key] = { pick, ...t, at: new Date(now()).toISOString() };
    await db.save();
    log.log(JSON.stringify({ event: "vote_closed", key: b.key, pick, voters: t.voters }));
    return pick;
  }

  // ── Alerts ──
  async function alerts(wallet, { sub, on } = {}) {
    const mine = d.push[wallet] ?? [];
    if (on) {
      let host = "";
      try { const u = new URL(sub?.endpoint); host = u.protocol === "https:" && !u.port ? u.hostname : ""; } catch { /* checked below */ }
      if (!PUSH_HOST.test(host) || String(sub.endpoint).length > 1000 || typeof sub.keys?.p256dh !== "string" || typeof sub.keys?.auth !== "string" || sub.keys.p256dh.length > 200 || sub.keys.auth.length > 100) throw new FanError("bad_sub", 400, "This browser can't receive alerts.");
      // One browser belongs to one wallet at a time.
      for (const w of Object.keys(d.push)) { d.push[w] = d.push[w].filter((s) => s.endpoint !== sub.endpoint); if (!d.push[w].length) delete d.push[w]; }
      d.push[wallet] = [{ endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }, ...(d.push[wallet] ?? [])].slice(0, 5);
    } else {
      const left = sub?.endpoint ? mine.filter((s) => s.endpoint !== sub.endpoint) : [];
      if (left.length) d.push[wallet] = left; else delete d.push[wallet];
    }
    await db.save();
    return me(wallet);
  }

  /** Tell followers about videos that have just gone up. Whatever is already up when this first runs is not news. */
  let telling = false;
  async function tell() {
    if (telling) return 0;
    telling = true;
    try {
      if (!(await db.current())) return 0;
      const up = posts();
      if (!d.sent) { d.sent = up.map((p) => p.id); await db.save(); return 0; }
      const known = new Set(d.sent), fresh = up.filter((p) => !known.has(p.id));
      if (!fresh.length) return 0;
      // Written down first: a restart half way must not send everything twice.
      d.sent = [...fresh.map((p) => p.id), ...d.sent].slice(0, 1500);
      await db.save();
      const news = fresh.filter((p) => p.video && !p.replyTo && now() - Date.parse(p.at) < 2 * DAY).slice(0, 5);
      let sent = 0, gone = 0;
      for (const p of news) {
        const c = character(p.charId);
        if (!c) continue;
        const body = JSON.stringify({ title: p.grand ? `Grand showdown: ${p.title?.en ?? c.name}` : p.title?.en ? `${c.name}: ${p.title.en}` : `${c.name}: new episode`, body: String(p.text ?? "").slice(0, 140), url: `/p/${p.id}`, icon: origin ? `${origin}/pfp/${p.charId}.png` : undefined, image: origin ? `${origin}/share/${p.id}.jpg` : undefined, tag: p.id });
        const to = Object.entries(d.push).filter(([w]) => d.follows[w]?.includes(p.charId)).flatMap(([w, subs]) => subs.map((s) => [w, s]));
        for (let i = 0; i < to.length; i += 10) await Promise.all(to.slice(i, i + 10).map(async ([w, s]) => {
          try { await send(s, body, { TTL: 86_400, timeout: 10_000, vapidDetails: { subject: site.startsWith("https:") ? site : "https://yumori.studio", publicKey: d.vapid.publicKey, privateKey: d.vapid.privateKey } }); sent++; }
          catch (e) { if (e?.statusCode === 404 || e?.statusCode === 410) { gone++; d.push[w] = (d.push[w] ?? []).filter((x) => x.endpoint !== s.endpoint); if (!d.push[w].length) delete d.push[w]; } }
        }));
      }
      if (gone) await db.save();
      if (news.length) log.log(JSON.stringify({ event: "alerts_sent", episodes: news.length, sent, gone }));
      return sent;
    } finally { telling = false; }
  }

  async function recountAll() {
    if (!(await db.current())) return;
    let any = false;
    for (const b of ballots()) if (!d.closed[b.key] && d.votes[b.key]) { await recount(b); any = true; }
    if (any) await db.save();
  }
  function start() {
    setInterval(() => tell().catch((e) => log.error("alerts_failed", e?.message)), 60_000).unref();
    setInterval(() => recountAll().catch((e) => log.error("recount_failed", e?.message)), 6 * 3_600_000).unref();
  }
  return { hello, session, auth, me, follow, list, vote, winner, alerts, tell, recountAll, start };
}
