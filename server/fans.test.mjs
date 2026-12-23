import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import bs58 from "bs58";
import { createFans, createFanStore } from "./fans.mjs";
import { dress, tags, wording } from "./share.mjs";
import { createStory } from "./story.mjs";

const wallet = () => { const { publicKey, privateKey } = generateKeyPairSync("ed25519"); return { id: bs58.encode(publicKey.export({ format: "der", type: "spki" }).subarray(-32)), sign: (m) => bs58.encode(sign(null, Buffer.from(m), privateKey)) }; };
const MINT = "CMr6L8oFooyMeyAXgAR29UothnVWwgL8ydMdEjoeAG4e";
const quiet = { log() {}, error() {} };
async function setup(extra = {}) {
  const coins = {}, sent = [], posts = [{ id: "old", charId: "baek", at: new Date().toISOString(), video: "x", text: "old" }];
  let t = Date.now();
  const db = await createFanStore({});
  const chain = { down: false, getParsedTokenAccountsByOwner: async (w) => { if (chain.down) throw new Error("down"); return { value: (coins[w.toBase58()] ?? []).map((n) => ({ account: { data: { parsed: { info: { tokenAmount: { uiAmount: n } } } } } })) }; } };
  const fans = createFans({ db, chain, posts: () => posts, now: () => t, log: quiet, character: (id) => ({ baek: { name: "Baek Ryu", ticker: "BAEK" }, oni: { name: "Oni" }, kura: { name: "Kurayami" } })[id] ?? null,
    ballots: () => [{ key: "baek:12", id: "baek", mint: MINT, season: 12, left: 9, options: ["oni", "kura"], usual: "oni" }], send: async (s, b) => { if (s.endpoint.includes("gone")) throw Object.assign(new Error("x"), { statusCode: 410 }); sent.push([s.endpoint, JSON.parse(b)]); }, ...extra });
  const login = () => { const w = wallet(), { message } = fans.hello(w.id); return { ...w, token: fans.session(w.id, message, w.sign(message)).token }; };
  return { fans, db, coins, sent, posts, chain, login, later: (ms) => { t += ms; } };
}

test("signing in: only the wallet's own fresh signature works, and tokens can't be forged or outlive a month", async () => {
  const { fans, login, later } = await setup(), a = login(), b = wallet();
  assert.equal(fans.auth(a.token), a.id);
  const { message } = fans.hello(a.id);
  assert.throws(() => fans.session(a.id, message, b.sign(message)), /bad_signature/);
  assert.throws(() => fans.session(a.id, message.replace("Yumori", "Yumorl"), a.sign(message)), /bad_signature/);
  assert.throws(() => fans.auth(a.token.replace(a.id, b.id)), /sign_in/);
  later(11 * 60_000);
  assert.throws(() => fans.session(a.id, message, a.sign(message)), /bad_signature/);
  later(31 * 86_400_000);
  assert.throws(() => fans.auth(a.token), /sign_in/);
});

test("follows are merged, checked against the cast and removed", async () => {
  const { fans, login } = await setup(), a = login();
  await fans.follow(a.id, { add: ["baek", "nobody", 5] });
  assert.deepEqual((await fans.follow(a.id, { add: ["oni"] })).follows, ["oni", "baek"]);
  assert.deepEqual((await fans.follow(a.id, { remove: ["baek"] })).follows, ["oni"]);
});

test("votes count coins up to the cap, need a minimum, and can be changed", async () => {
  const { fans, coins, login, chain } = await setup(), a = login(), b = login();
  await assert.rejects(fans.vote(a.id, { id: "baek", pick: "oni" }), /not_holder/);
  coins[a.id] = [90_000_000]; coins[b.id] = [15_000, 10_000];
  await fans.vote(a.id, { id: "baek", pick: "oni" });
  await assert.rejects(fans.vote(b.id, { id: "baek", pick: "arashi" }), /bad_pick/);
  let r = await fans.vote(b.id, { id: "baek", pick: "kura" });
  assert.deepEqual(r.ballots[0].options, [{ id: "oni", votes: 20_000_000 }, { id: "kura", votes: 25_000 }]);
  assert.equal(r.votes["baek:12"].pick, "kura");
  r = await fans.vote(b.id, { id: "baek", pick: "oni" });
  assert.equal(r.ballots[0].options[1].votes, 0);
  assert.equal(r.ballots[0].voters, 2);
  chain.down = true;
  await assert.rejects(fans.vote(b.id, { id: "baek", pick: "oni" }), /chain_offline/);
});

test("the result counts coins again, so sold or moved coins don't decide it, and it is final", async () => {
  const { fans, coins, login } = await setup(), a = login(), b = login();
  assert.equal(await fans.winner("baek", 11), null);
  coins[a.id] = [5_000_000]; coins[b.id] = [20_000];
  await fans.vote(a.id, { id: "baek", pick: "oni" });
  await fans.vote(b.id, { id: "baek", pick: "kura" });
  coins[a.id] = [];
  assert.equal(await fans.winner("baek", 10), null, "another season's finale takes nothing from this ballot");
  assert.equal(await fans.winner("baek", 11), "kura");
  coins[a.id] = [5_000_000];
  assert.equal(await fans.winner("baek", 11), "kura");
  await assert.rejects(fans.vote(a.id, { id: "baek", pick: "oni" }), /closed/);
  assert.equal(fans.list().ballots[0].winner, "kura");
});

test("alerts go once, to followers only, about new videos only, and dead browsers are dropped", async () => {
  const { fans, sent, posts, login, db } = await setup(), a = login(), b = login();
  const sub = (n) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${n}`, keys: { p256dh: "k", auth: "a" } });
  for (const bad of ["http://fcm.googleapis.com/x", "https://localhost/x", "https://fcm.googleapis.com.evil.com/x", "https://fcm.googleapis.com:8080/x"]) await assert.rejects(fans.alerts(a.id, { on: true, sub: { ...sub(1), endpoint: bad } }), /bad_sub/);
  await fans.follow(a.id, { add: ["baek"] }); await fans.follow(b.id, { add: ["oni"] });
  await fans.alerts(a.id, { on: true, sub: sub("a") }); await fans.alerts(a.id, { on: true, sub: sub("gone") }); await fans.alerts(b.id, { on: true, sub: sub("b") });
  assert.equal(await fans.tell(), 0, "what was already up isn't news");
  const at = new Date().toISOString();
  posts.unshift({ id: "n1", charId: "baek", at, video: "v", text: "new", title: { en: "The Fist" } }, { id: "n2", charId: "baek", at, text: "just talk" });
  assert.equal(await fans.tell(), 1);
  assert.equal(await fans.tell(), 0);
  assert.equal(sent.length, 1);
  assert.equal(sent[0][1].title, "Baek Ryu: The Fist");
  assert.equal(sent[0][1].url, "/p/n1");
  assert.equal(db.data.push[a.id].length, 1);
  assert.equal((await fans.alerts(a.id, { on: false })).alerts, false);
});

test("a post's page carries its own tags once, with its words made safe", () => {
  const p = { id: "x", text: 'he said "hi" <b>', beat: "encounter", ep: 83, video: "v" };
  const html = dress('<html><head><meta charset="utf-8" /><title>Yumori</title><meta\n name="description"\n content="old"\n/><meta property="og:image" content="old.jpg" /></head><body><div id="root"></div></body></html>', tags(p, "Baek Ryu", "https://a/share/x.jpg"));
  assert.equal(html.match(/og:image"/g).length, 1);
  assert.ok(!html.includes("old"));
  assert.ok(html.includes("Baek Ryu, episode 83 on Yumori") && html.includes("&quot;hi&quot; &lt;b&gt;") && html.includes('id="root"'));
  assert.equal(wording({ beat: "showdown", grand: true, title: { en: "T" }, versus: "A & B vs C" }, "A").sub, "A & B vs C");
});

test("grand showdowns are listed with who could fight in them", () => {
  const look = "x", c = (id, beat, grands) => [id, { id, name: id, look, world: "w", mint: MINT, keyArtUrl: "https://x/y.jpg", story: { beat, traits: [], forms: [], bonds: { oni: id === "a" ? 5 : 0 }, log: [], grands } }];
  const store = { characters: new Map([c("a", 86, 1), c("b", 3)]), meta: {}, posts: [], save: async () => {} };
  const g = createStory({ store, pipeline: { settings: { site: "https://s" } }, env: {} }).grands();
  assert.deepEqual(g.map((x) => [x.id, x.season, x.left]), [["a", 12, 9], ["b", 3, 20]]);
  assert.equal(g[0].usual, "oni");
  assert.ok(!g[0].options.includes("a") && !g[0].options.includes("alonsum"));
});
