import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import test from "node:test";
import { botScore, CHECKS, createClips, judge, postId, seriesShares, settings, splitPot, verdictOf, weekOf } from "./clips.mjs";

const H = 3600_000, D = 24 * H, T0 = Date.parse("2026-12-23T12:00:00Z");
const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const other = generateKeyPairSync("ec", { namedCurve: "P-256" });
const jwt = (over = {}, key = privateKey, alg = "ES256") => {
  const e = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const body = `${e({ alg, kid: "k1", typ: "JWT" })}.${e({ iss: "privy.io", aud: "app1", sub: "did:privy:abc", exp: T0 / 1000 + 3600, ...over })}`;
  return `${body}.${sign("sha256", Buffer.from(body), { key, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
};
const CLIPS = [{ id: "baekryu", name: "Baek Ryu" }, { id: "kurayami", name: "Kurayami" }];
const WALLET = "FxtU3BwFyRC6qGtTd1nvfdBbUjJ94rDkT2iP25A3R6es", OWNER = "CMr6L8oFooyMeyAXgAR29UothnVWwgL8ydMdEjoeAG4e";
const quiet = { log() {}, warn() {}, error() {} };

function world(env = {}) {
  const w = { t: T0, posts: {}, users: {}, xid: "111", xname: "clipper", calls: [], db: { data: { clippers: {}, sessions: {}, clips: {}, payouts: {}, weeks: {}, admins: {}, spend: {}, log: [] }, durable: true, save: async () => {} }, earned: 10 };
  w.post = (id, over = {}) => { w.posts[id] = { id, author_id: w.xid, created_at: new Date(w.t - 60_000).toISOString(), text: "He hit quietly. @UseYumeStudios #BaekRyu #ad https://t.co/abc", attachments: { media_keys: [`m${id}`] }, public_metrics: { impression_count: 100, like_count: 5, retweet_count: 1, quote_count: 0, reply_count: 1, bookmark_count: 1 }, media: { media_key: `m${id}`, type: "video", duration_ms: 21_000 + Number(id) % 997, public_metrics: { view_count: 60 } }, ...over }; return w.posts[id]; };
  w.metrics = (id, v, l, vv = v * 0.5) => { Object.assign(w.posts[id].public_metrics, { impression_count: v, like_count: l, reply_count: Math.round(l / 8), bookmark_count: Math.round(l / 6), retweet_count: Math.round(l / 5) }); w.posts[id].media.public_metrics.view_count = vv; };
  const json = (x, status = 200) => new Response(JSON.stringify(x), { status });
  w.fetcher = async (u, o) => {
    w.calls.push(String(u));
    if (u.includes("jwks")) return json({ keys: [{ ...publicKey.export({ format: "jwk" }), kid: "k1" }] });
    if (u.includes("/v1/users/")) { assert.ok(o.headers.Authorization.startsWith("Basic ")); return json({ linked_accounts: w.xid ? [{ type: "twitter_oauth", subject: w.xid, username: w.xname, name: w.xname }] : [{ type: "email" }] }); }
    const ids = new URL(u).searchParams.get("ids").split(","), found = ids.map((i) => w.posts[i]).filter(Boolean);
    return json({ data: found.length ? found.map(({ media, ...p }) => p) : undefined, includes: { media: found.map((p) => p.media), users: [...new Set(found.map((p) => p.author_id))].map((id) => ({ id, created_at: "2024-01-01T00:00:00Z", public_metrics: { followers_count: 900, following_count: 300 }, ...w.users[id] })) } });
  };
  w.chain = { getLatestBlockhash: async () => ({ blockhash: "11111111111111111111111111111111", lastValidBlockHeight: 1 }), getTransaction: async () => w.tx };
  w.c = createClips({ env: { PRIVY_APP_ID: "app1", PRIVY_APP_SECRET: "s", X_BEARER_TOKEN: "b", CLIPS_OPEN: "1", ...env }, db: w.db, fetcher: w.fetcher, now: () => w.t, series: () => CLIPS, fees: async () => ({ earnedSol: w.earned, solUsd: 100 }), chain: w.chain, log: quiet });
  w.join = async (xid, xname, wallet) => { w.xid = xid; w.xname = xname; const s = await w.c.session(jwt()); const me = w.c.auth(s.token); if (wallet) await w.c.setWallet(me, wallet); return me; };
  return w;
}
const code = (c) => (e) => e.code === c;

test("only a genuine, current Privy token for this app signs in, and only with X", async () => {
  const w = world();
  for (const t of [jwt({}, other.privateKey), jwt({ aud: "app2" }), jwt({ iss: "evil" }), jwt({ exp: T0 / 1000 - 5 }), jwt({}, privateKey, "none"), "a.b.c", "", undefined, `${jwt()}.x`]) await assert.rejects(w.c.session(t), code("bad_token"));
  const s = await w.c.session(jwt());
  assert.equal(s.x.username, "clipper");
  assert.throws(() => w.c.auth("nope"), code("sign_in"));
  assert.throws(() => w.c.auth(s.token, true), code("not_allowed"));
  w.xid = null;
  await assert.rejects(w.c.session(jwt()), code("no_x_account"));
});

test("the owner handle is tied to the first X account that used it", async () => {
  const w = world();
  assert.equal((await (async () => { w.xid = "900"; w.xname = "UseYumeStudios"; return w.c.session(jwt()); })()).admin, true);
  w.xid = "901"; // someone else picks the name up after a rename
  assert.equal((await w.c.session(jwt())).admin, false);
});

test("links", () => {
  assert.equal(postId("https://x.com/a_b/status/1234567890?s=20"), "1234567890");
  assert.equal(postId("twitter.com/a/status/1234567890/video/1"), "1234567890");
  for (const bad of ["https://x.com.evil.io/a/status/1234567890", "https://evil.io/x.com/a/status/1234567890", "1234567890", ""]) assert.equal(postId(bad), null);
});

test("every rule is checked, and says what to fix", () => {
  const s = settings({}), clipper = { joinedAt: T0 - 10 * D, x: { id: "1", username: "me" } }, series = [{ id: "baekryu", tag: "#BaekRyu" }, { id: "kurayami", tag: "#Kurayami" }];
  const ok = { id: "5", author_id: "1", created_at: new Date(T0 - H).toISOString(), text: "wow @useyumestudios #baekryu #AD" };
  const vid = [{ type: "video", duration_ms: 20_000 }], user = { created_at: "2024-01-01T00:00:00Z", public_metrics: { followers_count: 50 } };
  const bad = (p, m = vid, u = user) => judge({ post: { ...ok, ...p }, media: m, user: u, clipper, series, now: T0, s }).rules.filter((r) => !r.ok).map((r) => r.id);
  assert.deepEqual(bad({}), []);
  assert.deepEqual(bad({ author_id: "2" }), ["account"]);
  assert.deepEqual(bad({ referenced_tweets: [{ type: "quoted", id: "9" }] }), ["original"]);
  assert.deepEqual(bad({}, []), ["video"]);
  assert.deepEqual(bad({ entities: { urls: [{ expanded_url: "https://x.com/z/status/777/video/1" }] } }), ["own_upload"]);
  assert.deepEqual(bad({ entities: { urls: [{ expanded_url: "https://x.com/me/status/5/video/1" }] } }), []);
  assert.deepEqual(bad({}, [{ type: "video", duration_ms: 90_000 }]), ["length"]);
  assert.deepEqual(bad({ text: "wow #baekryu #ad" }), ["handle"]);
  assert.deepEqual(bad({ text: "wow @UseYumeStudiosFan #baekryu #ad" }), ["handle"]);
  assert.deepEqual(bad({ text: "@UseYumeStudios #baekryu #kurayami #ad" }), ["series"]);
  assert.deepEqual(bad({ text: "@UseYumeStudios #baekryu #adventure" }), ["ad"]);
  for (const t of ["$BAEK", "100x", "buy now", `ca ${WALLET}`]) assert.deepEqual(bad({ text: `@UseYumeStudios #baekryu #ad ${t}` }), ["money"], t);
  assert.deepEqual(bad({ created_at: new Date(T0 - 3 * D).toISOString() }), ["fresh"]);
  assert.deepEqual(bad({}, vid, { created_at: new Date(T0 - 5 * D).toISOString(), public_metrics: { followers_count: 2 } }), ["age", "followers"]);
});

const run = (views, likes, extra = {}) => botScore({ s: settings({}), user: { followers: 800, following: 200, createdAt: 0 }, at: T0, snaps: views.map((v, i) => { const l = likes[i]; return { t: T0 + [0, ...CHECKS][i] * H, v, vv: Math.round(v * 0.5), l, r: Math.round(l / 6), c: Math.round(l / 10), b: Math.round(l / 5) }; }), ...extra });
test("a normal clip is clean; bought views are caught and not paid", () => {
  const real = run([80, 2000, 6000, 9000, 11000, 12000, 12500, 12800, 13000, 13100], [4, 60, 180, 260, 320, 350, 360, 370, 372, 375]);
  assert.equal(verdictOf(real.score), "clean", JSON.stringify(real));
  assert.equal(real.verified, 13100);
  const dead = run([50, 9000, 18000, 24000, 25200, 25250, 25260, 25260, 25260, 25260], [1, 4, 6, 8, 9, 9, 9, 9, 9, 9]);
  assert.equal(verdictOf(dead.score), "likely_bots", JSON.stringify(dead.flags));
  assert.ok(dead.verified < 6000);
  const burst = run([50, 300, 700, 900, 1000, 21000, 21100, 21100, 21100, 21100], [2, 8, 18, 22, 25, 30, 30, 30, 30, 30]);
  assert.ok(burst.flags.some((f) => f.id === "late_spike"));
  assert.ok(burst.verified <= 1100);
  assert.ok(run([50, 500, 1100, 2300, 4700, 7100, 9500, 11900, 14300, 16700], [2, 20, 44, 92, 188, 284, 380, 476, 572, 668]).flags.some((f) => f.id === "clockwork"));
  assert.ok(run([50, 4000, 9000, 6000], [2, 90, 200, 200]).flags.some((f) => f.id === "removed"));
});

test("the pot is never overspent and unused money moves to the other series", () => {
  assert.deepEqual(seriesShares({ a: 0, b: 0 }), { a: 0.5, b: 0.5 });
  const sh = seriesShares({ a: 9000, b: 10 });
  assert.ok(Math.abs(sh.a - 0.7) < 1e-9 && Math.abs(sh.a + sh.b - 1) < 1e-9);
  const pay = splitPot(2800, { a: 0.7, b: 0.3 }, [{ id: 1, series: "a", cents: 2500 }, { id: 2, series: "a", cents: 1500 }, { id: 3, series: "b", cents: 200 }]);
  assert.equal(pay[2].pay, 200);
  const total = pay.reduce((t, x) => t + x.pay, 0);
  assert.ok(total <= 2800 && total >= 2797);
  assert.deepEqual(splitPot(10_000, { a: 1 }, [{ series: "a", cents: 500 }]).map((x) => x.pay), [500]);
});

test("submit, watch for 7 days, review, close the week, pay once", async () => {
  const w = world({ CLIP_WEEKLY_USD: "8" });
  await w.c.trackFees();
  const me = await w.join("111", "clipper", WALLET);
  await assert.rejects(w.c.submit(me, "https://x.com/clipper/status/10001"), code("not_found"));
  w.post("10002", { text: "nice clip" });
  await assert.rejects(w.c.submit(me, "https://x.com/clipper/status/10002"), (e) => e.code === "rules" && e.extra.rules.filter((r) => !r.ok).length === 3);
  w.post("10003");
  const c = await w.c.submit(me, "https://x.com/clipper/status/10003");
  assert.equal(c.state, "watching");
  assert.equal(JSON.stringify(c).includes("flags"), false);
  await assert.rejects(w.c.submit(me, "https://x.com/clipper/status/10003"), code("already_in"));
  const owner = await w.join("900", "UseYumeStudios");
  const thief = await w.join("222", "thief", OWNER);
  await assert.rejects(w.c.submit(thief, "https://x.com/clipper/status/10003"), code("already_in"));
  w.post("10004", { author_id: "111" });
  await assert.rejects(w.c.submit(thief, "https://x.com/clipper/status/10004"), (e) => e.code === "rules" && /signed in with/.test(e.detail));
  await assert.rejects(w.c.setWallet(thief, WALLET), code("wallet_taken"));
  await assert.rejects(w.c.review(owner, "10003", "approve"), code("not_ready"));
  const curve = [2000, 6000, 9000, 11000, 12000, 12500, 12800, 13000, 13100], start = w.t;
  for (const [i, h] of CHECKS.entries()) { w.t = start + h * H + 1; w.metrics("10003", curve[i], Math.round(curve[i] * 0.03)); assert.equal(await w.c.tick(), 1); }
  assert.equal(w.db.data.clips["10003"].state, "review");
  const week = weekOf(start);
  await assert.rejects(w.c.closeWeek(owner, week), code("clips_left"));
  await w.c.review(owner, "10003", "approve");
  const a = await w.c.closeWeek(owner, week);
  assert.equal(a.payouts[0].usd, 8); // earned $13.10, pot $8
  await assert.rejects(w.c.closeWeek(owner, week), code("week_closed"));
  const id = a.payouts[0].id, pay = await w.c.preparePay(owner, id, OWNER);
  assert.equal(pay.wallet, WALLET);
  await assert.rejects(w.c.preparePay(owner, id, OWNER), code("maybe_sent"));
  await assert.rejects(w.c.setWallet(me, OWNER), code("wallet_taken"));
  const mint = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", bal = (o, n) => ({ mint, owner: o, uiTokenAmount: { amount: String(n) } }), sig = "5".repeat(80);
  w.tx = { meta: { err: null, preTokenBalances: [bal(OWNER, 9e6), bal(WALLET, 0)], postTokenBalances: [bal(OWNER, 8e6), bal(WALLET, 1e6)] } };
  await assert.rejects(w.c.confirmPay(owner, id, sig), code("wrong_payment"));
  w.tx.meta.postTokenBalances = [bal(OWNER, 1e6), bal(WALLET, 8e6)];
  assert.equal((await w.c.confirmPay(owner, id, sig)).payouts[0].state, "paid");
  await assert.rejects(w.c.preparePay(owner, id, OWNER, true), code("already_sent"));
  assert.equal(w.c.mine(me).clips[0].paidUsd, 8);
});

test("removing #ad, or deleting the post, voids the clip", async () => {
  const w = world(), me = await w.join("111", "clipper", WALLET);
  w.post("20001"); w.post("20002");
  await w.c.submit(me, "https://x.com/clipper/status/20001"); await w.c.submit(me, "https://x.com/clipper/status/20002");
  w.posts["20001"].text = "@UseYumeStudios #BaekRyu"; delete w.posts["20002"];
  w.t += 4 * H; await w.c.tick();
  assert.equal(w.db.data.clips["20001"].state, "void");
  assert.match(w.db.data.clips["20001"].reason, /#ad/);
  assert.equal(w.db.data.clips["20002"].state, "watching");
  w.t += 2 * H; await w.c.tick();
  assert.equal(w.db.data.clips["20002"].state, "void");
});

test("the pot is a share of the week's creator fees, and a failed read never shrinks it", async () => {
  const w = world(); await w.c.trackFees();
  w.earned = 12; await w.c.trackFees();
  assert.equal(w.c.potOf(weekOf(w.t)), 40); // 2 SOL at $100, 20%
  w.earned = 3; await w.c.trackFees();
  assert.equal(w.c.potOf(weekOf(w.t)), 40);
  w.t += 7 * D; w.earned = 13; await w.c.trackFees();
  assert.equal(w.c.potOf(weekOf(w.t)), 20);
});

test("a copied file is flagged, three rejections ban, and the series being clipped gets paced up", async () => {
  const w = world(), a = await w.join("111", "a", WALLET); w.post("30001"); await w.c.submit(a, "x.com/a/status/30001");
  const b = await w.join("222", "b", OWNER), owner = await w.join("900", "UseYumeStudios");
  w.xid = "222"; w.post("31998"); w.posts["31998"].media.duration_ms = w.posts["30001"].media.duration_ms;
  await w.c.submit(b, "x.com/b/status/31998");
  assert.ok(w.c.admin().clips.find((c) => c.id === "31998").flags.some((f) => f.id === "same_file"));
  for (const id of ["32001", "32002"]) { w.post(id); await w.c.submit(b, `x.com/b/status/${id}`); }
  for (const id of ["31998", "32001", "32002"]) await w.c.review(owner, id, "reject", "copied");
  await assert.rejects(w.c.submit(b, "x.com/b/status/32003"), code("banned"));
  assert.equal(w.c.pace("baekryu"), 1);
  w.t += 7 * D; w.db.data.weeks[weekOf(w.t)] = { shares: { baekryu: 0.7, kurayami: 0.3 } };
  assert.ok(w.c.pace("baekryu") < 1 && w.c.pace("kurayami") > 1);
});

test("closed until the keys are in and it is switched on", async () => {
  const w = world({ CLIPS_OPEN: "" });
  assert.equal(w.c.program().open, false);
  const me = await w.join("111", "a", WALLET);
  await assert.rejects(w.c.submit(me, "x.com/a/status/30001"), code("not_open"));
});

test("opened early, links are kept with a wallet, and count later even though the post is old by then", async () => {
  const w = world({ PRIVY_APP_SECRET: "", X_BEARER_TOKEN: "" });
  assert.equal(w.c.open, false); assert.equal(w.c.early, true);
  assert.match(w.c.program().rules[7].title, /Save the link/);
  const url = "https://x.com/clipper/status/1234567890?s=20";
  assert.deepEqual((await w.c.saveEarly(WALLET, { url })).links.map((x) => x.url), ["https://x.com/clipper/status/1234567890"]);
  await assert.rejects(w.c.saveEarly(WALLET, { url }), code("already_in"));
  await assert.rejects(w.c.saveEarly(WALLET, { url: "https://evil.io/a/status/1234567890" }), code("bad_link"));
  for (let i = 1; i < 5; i++) await w.c.saveEarly(WALLET, { url: `https://x.com/clipper/status/123456789${i}` });
  await assert.rejects(w.c.saveEarly(WALLET, { url: "https://x.com/clipper/status/99999999" }), code("weekly_limit"));
  assert.equal((await w.c.saveEarly(WALLET, { remove: "1234567894" })).links.length, 4);
  assert.equal(w.c.program().earlyClips, 4);
  // The keys arrive ten days later.
  const later = world(); later.db.data = w.db.data; later.t = T0; later.post("1234567890"); later.post("5555555555"); later.t = T0 + 10 * D;
  later.c = createClips({ env: { PRIVY_APP_ID: "app1", PRIVY_APP_SECRET: "s", X_BEARER_TOKEN: "b", CLIPS_OPEN: "1" }, db: later.db, fetcher: later.fetcher, now: () => later.t, series: () => CLIPS, log: quiet });
  assert.equal(later.c.early, false);
  await assert.rejects(later.c.saveEarly(WALLET, { url: "https://x.com/clipper/status/77777777" }), code("not_open"));
  const me = { id: "x111", x: { id: "111", username: "clipper" }, wallet: WALLET, joinedAt: later.t, strikes: 0 }; later.db.data.clippers.x111 = me;
  assert.equal((await later.c.submit(me, url)).state, "watching");
  await assert.rejects(later.c.submit(me, "https://x.com/clipper/status/5555555555"), code("rules"));
});
