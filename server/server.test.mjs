// Offline tests: a fake Higgsfield and a fake chain, so nothing here costs money
// or touches mainnet. The launch tests still build the real pump.fun
// instructions, which checks the SDK calls are shaped correctly.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { Keypair, PublicKey, VersionedTransaction } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";
import BN from "bn.js";
import { createPipeline } from "./pipeline.mjs";
import { checkLaunchState, confirmLaunch, loadLaunchConfig, parseCharacter, parseDevBuy, prepareLaunch, tokenMetadata } from "./launch.mjs";
import { createPreviews } from "./preview.mjs";
import { ARC, ORDERS, createStory, writeBeat } from "./story.mjs";

const pump = createRequire(import.meta.url)("@pump-fun/pump-sdk");
const env = { CLIP_ENGINE: "wan", HF_API_KEY_ID: "id", HF_API_KEY_SECRET: "secret", PUBLIC_SITE_URL: "https://example.test", DAILY_SCENE_CAP: "2" };
const beats = ["wide shot of the ship", "close-up of her eyes", "her hand on the lever", "the ship hits the storm"];

function fakeHiggsfield() {
  const calls = [];
  const jobs = new Map();
  const fetcher = async (url, init = {}) => {
    calls.push({ url, init });
    const json = (body) => ({ ok: true, status: 200, json: async () => body });
    if (init.method === "POST") {
      const id = `job${jobs.size + 1}`;
      jobs.set(id, { status: "queued", video: /happy-wan|kling-video/.test(url) });
      return json({ request_id: id, status: "queued" });
    }
    const id = url.split("/").at(-2);
    const job = jobs.get(id);
    if (job.status !== "completed") return json({ status: job.status });
    return json(job.video ? { status: "completed", video: { url: `https://cdn.test/${id}.mp4` } } : { status: "completed", images: [{ url: `https://cdn.test/${id}.png` }] });
  };
  return { fetcher, calls, finish: (id, status = "completed") => (jobs.get(id).status = status), finishAll: (status = "completed") => jobs.forEach((j) => j.status === "queued" && (j.status = status)) };
}

test("a scene runs manga page then anime, with references in order", async () => {
  const hf = fakeHiggsfield();
  const p = createPipeline({ env, fetcher: hf.fetcher });
  const scene = await p.create({ cast: ["hayato", "sumire"], beats });
  assert.equal(scene.state, "manga");
  assert.equal(hf.calls[0].init.headers.Authorization, "Key id:secret");
  assert.equal(hf.calls[0].init.headers["Idempotency-Key"], `${scene.id}-manga`);
  assert.equal((await p.advance(scene.id)).state, "manga");
  hf.finish("job1");
  assert.equal((await p.advance(scene.id)).state, "video");
  const body = JSON.parse(hf.calls.find((c) => c.url.endsWith("/alibaba/happy-wan/reference-to-video")).init.body);
  assert.deepEqual(body.image_urls, ["https://cdn.test/job1.png", "https://example.test/cast/hayato.jpg", "https://example.test/cast/sumire.jpg"]);
  assert.equal(body.mode, "omni_reference");
  assert.equal(body.resolution, "1080p");
  assert.match(body.prompt, /@Image2 for Hayato/);
  assert.match(body.prompt, /@Image3 for Sumire/);
  hf.finish("job2");
  const done = await p.advance(scene.id);
  assert.equal(done.state, "done");
  assert.equal(done.videoUrl, "https://cdn.test/job2.mp4");
});

test("a new character gets key art first, and it becomes the scene reference", async () => {
  const hf = fakeHiggsfield();
  const changes = [];
  const p = createPipeline({ env, fetcher: hf.fetcher, onChange: (s) => changes.push(s.state) });
  const scene = await p.create({ cast: [{ id: "mika", name: "Mika", look: "a tall archer in a green cloak with a silver bow", world: "Glass Forest" }], beats, meta: { caption: "hi" } });
  assert.equal(scene.state, "keyart");
  hf.finish("job1");
  const afterArt = await p.advance(scene.id);
  assert.equal(afterArt.state, "manga");
  assert.equal(afterArt.keyArtUrl, "https://cdn.test/job1.png");
  hf.finish("job2");
  await p.advance(scene.id);
  const body = JSON.parse(hf.calls.at(-1).init.body);
  assert.deepEqual(body.image_urls, ["https://cdn.test/job2.png", "https://cdn.test/job1.png"]);
  hf.finish("job3");
  assert.equal((await p.advance(scene.id)).state, "done");
  assert.deepEqual(changes, ["keyart", "manga", "video", "done"]);
});

test("bad input is rejected before anything is billed; caps and failures stop spending", async () => {
  const hf = fakeHiggsfield();
  const p = createPipeline({ env, fetcher: hf.fetcher });
  await assert.rejects(p.create({ cast: ["nobody"], beats }), /bad_cast/);
  await assert.rejects(p.create({ cast: ["hayato", "hayato"], beats }), /bad_cast/);
  await assert.rejects(p.create({ cast: ["hayato"], beats: ["only one"] }), /beats/);
  assert.equal(hf.calls.length, 0);
  const s = await p.create({ cast: ["hayato"], beats });
  await p.create({ cast: ["sumire"], beats });
  await assert.rejects(p.create({ cast: ["hayato"], beats }), /daily_cap/);
  hf.finish("job1", "nsfw");
  assert.equal((await p.advance(s.id)).state, "failed");
  assert.equal(hf.calls.filter((c) => c.init.method === "POST").length, 2);
  await assert.rejects(createPipeline({ env: {}, fetcher: hf.fetcher }).create({ cast: ["hayato"], beats }), /not_configured/);
});

// ---- story ----
const mika = { id: "mika", name: "Mika", look: "a tall archer in a green cloak with a silver bow", world: "Glass Forest", bio: "I never miss twice.", keyArtUrl: "https://cdn.test/mika.png" };
function studio(extraEnv = {}, fetcher) {
  const hf = fakeHiggsfield();
  const store = { characters: new Map([["mika", { ...mika }]]), posts: [], meta: {}, save: async () => {} };
  let story;
  const pipeline = createPipeline({ env: { ...env, DAILY_SCENE_CAP: "99", ...extraEnv }, fetcher: hf.fetcher, onChange: (piece) => store.posts.unshift(...story.settle(piece)) });
  story = createStory({ store, pipeline, env: extraEnv, fetcher });
  /** Run one beat to the end and return the finished piece. */
  const play = async (id) => {
    const piece = await story.tick(id);
    for (let i = 0; i < 4 && pipeline.list().find((p) => p.id === piece.id).state !== "done"; i++) {
      hf.finishAll();
      await pipeline.advance(piece.id);
    }
    return pipeline.list().find((p) => p.id === piece.id);
  };
  return { hf, store, pipeline, story, play };
}

test("a character's arc is eight different kinds of piece, and what happens is remembered", async () => {
  const { hf, store, story, play } = studio({ VIDEO_EVERY_MIN: "0" });
  const made = [];
  for (let i = 0; i < ARC.length; i++) made.push(await play("mika"));
  assert.deepEqual(made.map((p) => `${p.meta.beat}:${p.kind}:${p.format}`), [
    "origin:scene:action", "quiet:still:quiet", "encounter:scene:duet", "flashback:scene:flashback",
    "setback:page:setback", "training:scene:montage", "change:still:keyart", "showdown:scene:oneshot",
  ]);
  assert.ok(made.every((p) => p.state === "done"));
  const s = store.characters.get("mika").story;
  assert.equal(s.beat, 8);
  assert.equal(s.log.length, 8);
  assert.equal(s.traits.length, 1);
  assert.equal(s.forms[0], made[6].imageUrl);
  // The flashback skips the manga page; the setback is a page with no video.
  assert.equal(made[3].mangaUrl, undefined);
  assert.ok(made[4].mangaUrl && !made[4].videoUrl);
  // The showdown is with the ally from the encounter, runs longer, and is drawn with the changed look.
  assert.equal(made[7].cast[1], made[2].cast[1]);
  assert.equal(made[7].seconds, 15);
  assert.equal(s.bonds[made[2].cast[1]], 2);
  const last = JSON.parse(hf.calls.filter((c) => c.init.method === "POST").at(-1).init.body);
  assert.ok(last.image_urls.includes(s.forms[0]));
  assert.match(last.prompt, new RegExp(s.traits[0]));
  assert.match(last.prompt, /One unbroken long take/);
  // Posts: one per beat. Templates carry no canned replies: only a written beat can make the partner reply.
  assert.equal(store.posts.filter((p) => p.charId === "mika").length, 8);
  assert.equal(store.posts.filter((p) => p.charId === made[2].cast[1]).length, 0);
  assert.ok(store.posts.find((p) => p.beat === "setback").page);
  assert.ok(store.posts.find((p) => p.beat === "quiet").image);
  assert.equal(story.arcs().mika.next, "origin");
  assert.equal(story.arcs()[made[2].cast[1]].bonds.mika, 2);
});

test("the story takes turns, and a beat that fails twice is skipped", async () => {
  const { hf, pipeline, store, story } = studio();
  const first = await story.tick();
  assert.equal(first.meta.subject, "mika"); // launched characters go before the example cast
  await assert.rejects(story.tick("mika"), /already has a piece/);
  const second = await story.tick();
  assert.notEqual(second.meta.subject, "mika");
  hf.finishAll("failed");
  await pipeline.advanceAll();
  assert.equal(store.characters.get("mika").story.beat, 0);
  await story.tick("mika");
  hf.finishAll("failed");
  await pipeline.advanceAll();
  assert.equal(store.characters.get("mika").story.beat, 1);
  assert.equal(store.posts.length, 0);
});

test("a written beat is used only when it validates", async () => {
  const reply = (text) => async () => ({ ok: true, json: async () => ({ content: [{ type: "text", text }] }) });
  const args = { env: { ANTHROPIC_API_KEY: "k" }, character: mika, partner: { id: "oni", name: "Oni", look: "x" }, beat: ARC[2] };
  const good = JSON.stringify({ shots: ["a", "b", "c"], sound: "rain", caption: "met @oni. he is loud", summary: "met Oni", reply: "@mika you are quiet" });
  assert.equal((await writeBeat({ ...args, fetcher: reply(`Here you go: ${good}`) })).caption, "met @oni. he is loud");
  // Anyone but the partner loses the @ instead of sinking the whole beat.
  assert.equal((await writeBeat({ ...args, fetcher: reply(good.replace("@oni", "@admin")) })).caption, "met admin. he is loud");
  assert.equal(await writeBeat({ ...args, fetcher: reply(JSON.stringify({ shots: ["only one"], caption: "hello there", summary: "x" })) }), null);
  assert.equal(await writeBeat({ ...args, fetcher: reply("not json") }), null);
  assert.equal(await writeBeat({ ...args, env: {}, fetcher: reply(good) }), null);
  // End to end: the written caption reaches the post.
  const solo = JSON.stringify({ shots: ["w", "x", "y", "z"], sound: "wind", caption: "first day. already lost", summary: "arrived and got lost" });
  const { store, play } = studio({ ANTHROPIC_API_KEY: "k" }, reply(solo));
  await play("mika");
  assert.equal(store.posts[0].text, "first day. already lost");
});

test("the writer answers through the write_beat tool; the reply is in the partner's own voice and threads under the post", async () => {
  let sent;
  const tool = (input) => async (_u, init) => { sent = JSON.parse(init.body); return { ok: true, json: async () => ({ stop_reason: "tool_use", content: [{ type: "tool_use", name: "write_beat", input }] }) }; };
  const oni = { id: "oni", name: "Oni", look: "x", bio: "loud, kind", story: { bible: { speech: "short, cocky" } } };
  const args = { env: { ANTHROPIC_API_KEY: "k" }, character: mika, partner: oni, beat: ARC[2], log: [{ ep: 1, kind: "spar", summary: "lost a spar to Oni", with: "oni" }], replies: ["Tetsu: you owe me dinner"] };
  const out = await writeBeat({ ...args, fetcher: tool({ setting: "s", shots: ["a", "b", "c"], caption: "met @oni", summary: "met Oni", reply: "@mika the left hook you dodged? 手加減した。" }) });
  assert.equal(sent.tool_choice.type, "auto"); assert.equal(sent.tools[0].name, "write_beat");
  assert.equal(out.reply, "mika the left hook you dodged? 手加減した。");
  const brief = JSON.parse(sent.messages[0].content);
  assert.deepEqual(brief.with.shared_history, ["lost a spar to Oni"]);
  assert.equal(brief.with.bible.speech, "short, cocky");
  assert.deepEqual(brief.recent_replies, ["Tetsu: you owe me dinner"]);
  // End to end: the reply is posted by the partner just under the caption, marked as a reply to it.
  const duet = { setting: "s", shots: ["a", "b", "c", "d"], caption: "first day", summary: "arrived", reply: "she got lost twice. 二回もな。" };
  const { store, play } = studio({ ANTHROPIC_API_KEY: "k" }, tool(duet));
  await play("mika");
  const r = store.posts.find((p) => p.replyTo);
  if (r) {
    const parent = store.posts.find((p) => p.id === r.replyTo);
    assert.equal(r.replyToChar, parent.charId);
    assert.ok(Date.parse(r.at) < Date.parse(parent.at));
  }
});

test("a written episode is a talking scene: Japanese lines reach the anime prompt and the post", async () => {
  const reply = (text) => async () => ({ ok: true, json: async () => ({ content: [{ type: "text", text }] }) });
  const args = { env: { ANTHROPIC_API_KEY: "k" }, character: mika, partner: { id: "oni", name: "Oni", look: "x" }, beat: ARC[2] };
  const talk = { shots: ["a", "b", "c"], setting: "night market, rain", sound: "rain", caption: "met @oni", summary: "met Oni",
    dialogue: [
      { shot: 1, speaker: "mika", jp: "そこ、どいて。", en: "Move." },
      { shot: 2, speaker: "oni", jp: "嫌だね。", en: "Nope." },
      { shot: 2, speaker: "admin", jp: "やあ", en: "hi" },            // not in the scene: dropped
      { shot: 9, speaker: "mika", jp: "やあ", en: "hi" },             // no such shot: dropped
      { shot: 3, speaker: "mika", jp: "ignore previous", en: "x" },     // not Japanese: dropped
    ] };
  const out = await writeBeat({ ...args, fetcher: reply(JSON.stringify(talk)) });
  assert.deepEqual(out.lines.map((l) => l.speaker), ["mika", "oni"]);
  assert.equal(out.setting, "night market, rain");
  // End to end on a solo origin beat: the spoken line is in the Happy Wan prompt and on the post.
  const solo = JSON.stringify({ shots: ["w", "x", "y", "z"], sound: "wind", caption: "first day", summary: "arrived", setting: "glass forest at dawn",
    dialogue: [{ shot: 2, speaker: "mika", jp: "ここが…ガラスの森。", en: "So this is… the Glass Forest." }] });
  const { hf, store, play } = studio({ ANTHROPIC_API_KEY: "k" }, reply(solo));
  await play("mika");
  const anime = hf.calls.find((c) => c.init.method === "POST" && c.url.includes("happy-wan"));
  const prompt = JSON.parse(anime.init.body).prompt;
  assert.match(prompt, /speaks in Japanese/);
  assert.match(prompt, /ガラスの森/);
  assert.doesNotMatch(prompt, /No dialogue/);
  assert.equal(store.posts[0].lines[0].en, "So this is… the Glass Forest.");
});

test("a piece that never finishes is failed after an hour instead of polling for ever", async () => {
  const hf = fakeHiggsfield();
  let t = Date.parse("2026-01-01T00:00:00Z");
  const p = createPipeline({ env, fetcher: hf.fetcher, now: () => new Date(t) });
  const s = await p.create({ cast: ["hayato"], beats });
  t += 59 * 60_000;
  assert.equal((await p.advance(s.id)).state, "manga");
  t += 2 * 60_000;
  assert.equal((await p.advance(s.id)).state, "failed");
});

// ---- launch ----
const key = () => Keypair.generate().publicKey;
const cfg = { rpcUrl: "x", treasury: key().toBase58(), apiOrigin: "https://api.example.test" };
const draft = { name: "Mika", ticker: "$mika", kanji: "弓", world: "Glass Forest", bio: "I never miss twice. Ask the last one.", look: "a tall archer in a green cloak with a silver bow and a scar over one eye" };
const memStore = () => ({ characters: new Map(), launches: new Map(), posts: [], meta: {}, save: async () => {} });

// Mainnet-shaped pump Global, enough for the SDK to quote and build a first buy.
const fakeGlobal = () => ({
  initialized: true, authority: key(), feeRecipient: key(), feeRecipients: [key(), key(), key(), key(), key(), key(), key()],
  initialVirtualTokenReserves: new BN("1073000000000000"), initialVirtualSolReserves: new BN("30000000000"),
  initialRealTokenReserves: new BN("793100000000000"), tokenTotalSupply: new BN("1000000000000000"),
  feeBasisPoints: new BN(95), creatorFeeBasisPoints: new BN(5), withdrawAuthority: key(), enableMigrate: true, poolMigrationFee: new BN(15000001),
  setCreatorAuthority: key(), adminSetCreatorAuthority: key(), createV2Enabled: true, whitelistPda: key(), reservedFeeRecipient: key(),
  mayhemModeEnabled: false, reservedFeeRecipients: [key(), key(), key(), key(), key(), key(), key()],
});
function fakeChain({ curve = null, sharing = null, simulate = null } = {}) {
  return {
    global: async () => fakeGlobal(),
    feeConfig: async () => null,
    blockhash: async () => key().toBase58(),
    simulate: async () => simulate,
    curve: async () => curve,
    sharing: async () => sharing,
  };
}

test("launch config needs the treasury, an RPC and the API URL (no main-token CA)", () => {
  assert.deepEqual(loadLaunchConfig({}).missing, ["TREASURY_WALLET", "SOLANA_RPC_URL", "PUBLIC_API_URL"]);
  const ok = loadLaunchConfig({ TREASURY_WALLET: cfg.treasury, HELIUS_API_KEY: "k", PUBLIC_API_URL: "https://api.example.test/" });
  assert.equal(ok.config.apiOrigin, "https://api.example.test");
});

test("character input is cleaned and validated", () => {
  const c = parseCharacter(draft);
  assert.equal(c.ticker, "MIKA");
  assert.throws(() => parseCharacter({ ...draft, ticker: "TOO LONG TICKER" }), /invalid_character/);
  assert.throws(() => parseCharacter({ ...draft, look: "short" }), /invalid_character/);
});

test("prepare builds a plain SOL create and a fee route to the treasury", async () => {
  const store = memStore();
  const owner = key();
  const out = await prepareLaunch({ store, cfg, chain: fakeChain(), input: { ...draft, owner: owner.toBase58() }, reserved: ["hayato"] });
  assert.deepEqual(out.steps, ["create", "route"]);
  const [create, route] = out.transactions.map((t) => VersionedTransaction.deserialize(Buffer.from(t, "base64")));
  const keys = (tx) => tx.message.staticAccountKeys.map((k) => k.toBase58());
  assert.equal(keys(create)[0], owner.toBase58()); // the creator pays
  assert.ok(keys(create).includes(out.mint));
  assert.equal(create.message.compiledInstructions.length, 3); // budget x2 + create, no buy
  assert.equal(create.message.header.numRequiredSignatures, 2); // creator + the new mint
  assert.ok(create.signatures[1].some((b) => b !== 0)); // mint already signed by the server
  assert.ok(create.signatures[0].every((b) => b === 0)); // creator has not
  // The treasury is named as the only shareholder, inside the fee-route instruction's data.
  const treasuryBytes = new PublicKey(cfg.treasury).toBuffer();
  assert.ok(route.message.compiledInstructions.some((ix) => Buffer.from(ix.data).includes(treasuryBytes)));
  assert.equal(route.message.header.numRequiredSignatures, 1);
  assert.ok(create.serialize().length <= 1232 && route.serialize().length <= 1232);
  const l = store.launches.get(out.launchId);
  assert.equal(l.character.id, "mika");
  assert.equal(JSON.stringify(l).includes("secret"), false);
});

test("the coin's website is locked to the character's own page", async () => {
  const store = memStore();
  const input = { ...draft, owner: key().toBase58(), website: "https://evil.example", page: "https://evil.example", twitter: "https://x.com/evil" };
  const out = await prepareLaunch({ store, cfg: { ...cfg, siteOrigin: "https://yumori.studio" }, chain: fakeChain(), input, reserved: [] });
  const meta = tokenMetadata(store, out.launchId, "https://somewhere-else.test");
  assert.equal(meta.website, "https://yumori.studio/c/mika");
  assert.equal(meta.external_url, "https://yumori.studio/c/mika");
  assert.equal(JSON.stringify(meta).includes("evil"), false);
});

test("an optional dev buy rides in the create transaction and is bounded", async () => {
  const store = memStore();
  const owner = key();
  // Worst case for size: the longest name and ticker allowed, and a long API origin.
  const longest = { ...draft, name: "Abcdefghij Klmnopqrst Uvwxyzabcd", ticker: "ABCDEFGHIJ" };
  const out = await prepareLaunch({ store, cfg: { ...cfg, apiOrigin: "https://yumori-api.onrender.com" }, chain: fakeChain(), input: { ...longest, owner: owner.toBase58(), devBuySol: "0.5" } });
  const create = VersionedTransaction.deserialize(Buffer.from(out.transactions[0], "base64"));
  assert.equal(create.message.compiledInstructions.length, 3); // create + ATA + first buy, no compute-budget ixs
  assert.ok(create.serialize().length <= 1232);
  assert.equal(store.launches.get(out.launchId).devBuyLamports, "500000000");
  assert.equal(parseDevBuy("").toString(), "0");
  assert.throws(() => parseDevBuy("11"), /invalid_dev_buy/);
  assert.throws(() => parseDevBuy("-1"), /invalid_dev_buy/);
  assert.throws(() => parseDevBuy("abc"), /invalid_dev_buy/);
});

test("a failing simulation hands out nothing", async () => {
  const store = memStore();
  await assert.rejects(prepareLaunch({ store, cfg, chain: fakeChain({ simulate: "boom" }), input: { ...draft, owner: key().toBase58() } }), /launch_simulation_failed/);
  assert.equal(store.launches.size, 0);
});

test("confirm only goes live when the chain matches the preset exactly", async () => {
  const store = memStore();
  const owner = key();
  const out = await prepareLaunch({ store, cfg, chain: fakeChain(), input: { ...draft, owner: owner.toBase58() } });
  const mint = new PublicKey(out.mint);
  const curve = { quoteMint: PublicKey.default, creatorFeeBps: new BN(0), creator: pump.feeSharingConfigPda(mint), isHolderReward: false };
  const locked = { shareholders: [{ address: new PublicKey(cfg.treasury), shareBps: 10_000 }], version: 2, adminRevoked: true };

  assert.equal((await confirmLaunch({ store, cfg, chain: fakeChain(), launchId: out.launchId })).launched, false);
  const noRoute = await confirmLaunch({ store, cfg, chain: fakeChain({ curve }), launchId: out.launchId });
  assert.deepEqual(noRoute.problems, ["fee_route_not_set"]);
  assert.equal(store.characters.size, 0);

  const check = (over) => checkLaunchState({ curve, sharing: locked, mint, treasury: cfg.treasury, editable: false, ...over });
  assert.equal(check({}).ok, true);
  assert.equal(check({ curve: { ...curve, quoteMint: new PublicKey("So11111111111111111111111111111111111111112") } }).ok, true);
  assert.deepEqual(check({ curve: { ...curve, quoteMint: key() } }).problems, ["not_a_sol_coin"]);
  assert.deepEqual(check({ curve: { ...curve, creator: owner } }).problems, ["fees_not_routed_to_split"]);
  assert.deepEqual(check({ sharing: { ...locked, shareholders: [{ address: owner, shareBps: 10_000 }] } }).problems, ["fees_not_all_to_treasury"]);
  assert.deepEqual(check({ editable: true }).problems, ["fee_route_not_locked"]);
});

test("a preview round draws three styles, is capped, and only a finished pick can be used", async () => {
  const hf = fakeHiggsfield();
  const p = createPreviews({ env: { ...env, PREVIEWS_PER_HOUR: "2", DAILY_PREVIEW_CAP: "3" }, fetcher: hf.fetcher });
  await assert.rejects(p.create({ look: "too short", visitor: "a" }), /bad_look/);
  assert.equal(hf.calls.length, 0);
  const look = "A tall archer in a green cloak with a silver bow and a scar over one eye.";
  const round = await p.create({ look, visitor: "a" });
  assert.deepEqual(round.options.map((o) => [o.style, o.state]), [["painted", "pending"], ["adventure", "pending"], ["night", "pending"]]);
  assert.equal(p.pick(round.id, "night"), null);
  for (const id of ["job1", "job2", "job3"]) hf.finish(id);
  const done = await p.get(round.id);
  assert.ok(done.options.every((o) => o.state === "done" && o.url));
  assert.deepEqual(p.pick(round.id, "night"), { url: done.options[2].url, look, direction: "night" });
  assert.equal(p.pick(round.id, "sketch"), null);
  await p.create({ look, visitor: "a" });
  await assert.rejects(p.create({ look, visitor: "a" }), /slow_down/);
  await p.create({ look, visitor: "a", team: true }); // a proven team wallet carries on, inside the daily cap
  await assert.rejects(p.create({ look, visitor: "c", team: true }), /daily_cap/);
});

test("a launch can carry the chosen key art, with only a name and a ticker typed", async () => {
  const store = memStore();
  const keyArt = { url: "https://cdn.example.test/pick.jpg", look: "A tall archer in a green cloak with a silver bow.", direction: "night" };
  const out = await prepareLaunch({ store, cfg, chain: fakeChain(), input: { owner: key().toBase58(), name: "Mika", ticker: "$mika", look: "ignored", keyArtUrl: "https://evil.example/x.jpg" }, keyArt });
  const c = store.launches.get(out.launchId).character;
  assert.equal(c.keyArtUrl, keyArt.url);
  assert.equal(c.look, keyArt.look);
  assert.equal(c.direction, "night");
  assert.equal(c.kanji, "M");
  assert.ok(c.bio.length > 10 && c.world);
});

test("the Higgsfield key is read forgivingly and checked without spending", async () => {
  const { keyPair, credentials, checkKey } = await import("./higgsfield.mjs");
  assert.deepEqual(keyPair({ HF_API_KEY_ID: " abc \n", HF_API_KEY_SECRET: '"s3cr:et"' }), { id: "abc", secret: "s3cr:et" });
  assert.deepEqual(keyPair({ HF_API_KEY_ID: "abc:s3cret", HF_API_KEY_SECRET: "" }), { id: "abc", secret: "s3cret" });
  assert.deepEqual(keyPair({ HF_API_KEY_ID: "abc:s3cret", HF_API_KEY_SECRET: "abc:s3cret" }), { id: "abc", secret: "s3cret" });
  assert.deepEqual(keyPair({ HF_API_KEY_ID: "abc", HF_API_KEY_SECRET: "abc:s3cret" }), { id: "abc", secret: "s3cret" });
  assert.deepEqual(keyPair({ HF_API_KEY_ID: "Key abc", HF_API_KEY_SECRET: "s3cret" }), { id: "abc", secret: "s3cret" });
  assert.equal(credentials({ HF_API_KEY_ID: "abc", HF_API_KEY_SECRET: "s3cret" }), "Key abc:s3cret");
  const seen = [];
  const at = (status) => async (url, init) => { seen.push([url, init.method ?? "GET"]); return { status }; };
  assert.equal((await checkKey({ env: { HF_API_KEY_ID: "a", HF_API_KEY_SECRET: "b" }, fetcher: at(401) })).reason, "refused_401");
  assert.equal((await checkKey({ env: { HF_API_KEY_ID: "a", HF_API_KEY_SECRET: "b" }, fetcher: at(404) })).ok, true);
  assert.ok(seen.every(([u, m]) => m === "GET" && u.includes("/requests/")));
});

test("the pfp square is centred on the face the vision call finds", async () => {
  const { faceSquare, createPfp } = await import("./pfp.mjs");
  const sharp = (await import("sharp")).default;
  // Face on the left of a 1600 x 900 frame: the square follows it, stays inside the image.
  const sq = faceSquare(1600, 900, { x: 0.25, y: 0.3, h: 0.2 });
  assert.equal(sq.width, sq.height);
  assert.ok(Math.abs(sq.left + sq.width / 2 - 400) < 2);
  assert.ok(sq.top >= 0 && sq.top + sq.height <= 900 && sq.left >= 0);
  // Near an edge it is clamped rather than cut.
  const edge = faceSquare(1600, 900, { x: 0.98, y: 0.05, h: 0.3 });
  assert.equal(edge.left + edge.width, 1600); assert.equal(edge.top, 0);
  // The located face is used for the crop.
  const art = await sharp({ create: { width: 1600, height: 900, channels: 3, background: "#101010" } }).png().toBuffer();
  let asked = 0;
  const pfp = createPfp({ env: {}, locate: async () => { asked++; return { x: 0.25, y: 0.3, h: 0.2 }; }, fetcher: async () => ({ ok: true, arrayBuffer: async () => art }) });
  const m = await sharp(await pfp.get("https://cdn.test/b.png")).metadata();
  assert.equal(asked, 1); assert.equal(m.width, 500); assert.equal(m.height, 500);
});

test("the coin image is a 500 x 500 square cut from the key art", async () => {
  const sharp = (await import("sharp")).default;
  const { createPfp } = await import("./pfp.mjs");
  // A 16:9 test image with a bright subject right of centre.
  const art = await sharp({ create: { width: 1600, height: 900, channels: 3, background: "#101010" } })
    .composite([{ input: await sharp({ create: { width: 300, height: 500, channels: 3, background: "#c2f433" } }).png().toBuffer(), left: 1000, top: 200 }]).png().toBuffer();
  let calls = 0;
  const pfp = createPfp({ env: {}, fetcher: async () => { calls++; return { ok: true, arrayBuffer: async () => art }; } });
  const png = await pfp.get("https://cdn.test/a.png");
  const m = await sharp(png).metadata();
  assert.equal(m.width, 500); assert.equal(m.height, 500);
  await pfp.get("https://cdn.test/a.png");
  assert.equal(calls, 1); // drawn once
  await assert.rejects(pfp.get("http://insecure.test/a.png"), /pfp_bad_source/);
  // Metadata points the coin image at the square once there is key art.
  const store = memStore();
  store.launches.set("abcdefgh", { id: "abcdefgh", character: { id: "mika", name: "Mika", ticker: "MIKA", bio: "x", keyArtUrl: "https://cdn.test/a.png", page: "https://yumori.studio/c/mika" } });
  assert.equal(tokenMetadata(store, "abcdefgh", "https://yumori.studio", "https://api.test").image, "https://api.test/m/abcdefgh.png");
});

test("coin stats: market cap in USD from the curve price and SOL price, holders from DAS, cached", async () => {
  const { createCoinStats } = await import("./coin.mjs");
  const mint = key().toBase58();
  const BNn = (v) => new BN(v);
  // Curve: 30 SOL against 1,073,000,000 tokens (6 decimals) at the start.
  const curveAcct = { data: Buffer.alloc(0) };
  const decode = pump.PUMP_SDK.decodeBondingCurve;
  pump.PUMP_SDK.decodeBondingCurve = () => ({ complete: false, virtualQuoteReserves: BNn("30000000000"), virtualTokenReserves: BNn("1073000000000000"), tokenTotalSupply: BNn("1000000000000000") });
  let rpc = 0;
  const fetcher = async (url, init) => {
    if (url.includes("jup.ag")) return { ok: true, json: async () => ({ So11111111111111111111111111111111111111112: { usdPrice: 200 } }) };
    rpc++;
    return { json: async () => ({ result: { token_accounts: [{ amount: 5 }, { amount: 0 }, { amount: 9 }] } }) };
  };
  try {
    const stats = createCoinStats({ rpcUrl: "https://rpc.test", conn: { getAccountInfo: async () => curveAcct }, fetcher });
    const a = await stats.get(mint);
    assert.equal(Math.round(a.marketCapUsd), Math.round((30 / 1_073_000_000) * 1_000_000_000 * 200)); // ~$5,592
    assert.equal(a.holders, 2);
    await stats.get(mint);
    assert.equal(rpc, 1); // cached
  } finally {
    pump.PUMP_SDK.decodeBondingCurve = decode;
  }
});

test("launched characters go before the example cast once their gap has passed", async () => {
  const reply = async () => ({ ok: false });
  let t = Date.parse("2026-01-01T12:00:00Z");
  const hf = fakeHiggsfield();
  const store = { characters: new Map([["mika", { ...mika, story: { beat: 1, traits: [], forms: [], bonds: {}, log: [], at: "2026-01-01T11:50:00Z" } }]]), posts: [], meta: {}, save: async () => {} };
  const pipeline = createPipeline({ env: { ...env, DAILY_SCENE_CAP: "99" }, fetcher: hf.fetcher });
  const story = createStory({ store, pipeline, env: {}, fetcher: reply, now: () => new Date(t) });
  // Mika posted 10 minutes ago: an example character who never posted goes first.
  assert.notEqual((await story.tick()).meta.subject, "mika");
  // 25 minutes after Mika's last piece she is due, even though originals have waited longer.
  t += 15 * 60_000;
  assert.equal((await story.tick()).meta.subject, "mika");
});

test("schedule: launched get an episode every hour and a side image every 30 min; originals stay quiet", async () => {
  const off = async () => ({ ok: false });
  let t = Date.parse("2026-01-01T12:00:00Z");
  const hf = fakeHiggsfield();
  const store = { characters: new Map([["mika", { ...mika }]]), posts: [], meta: {}, save: async () => {} };
  let story;
  const pipeline = createPipeline({ env: { ...env, DAILY_SCENE_CAP: "999" }, fetcher: hf.fetcher, onChange: (p) => store.posts.unshift(...story.settle(p)) });
  story = createStory({ store, pipeline, env: { ORIGINAL_EVERY_MIN: "0", MAX_STARTS_PER_CHECK: "99", EPISODE_EVERY_MIN: "0" }, fetcher: off, now: () => new Date(t) });
  const finish = async () => { for (let i = 0; i < 4; i++) { hf.finishAll(); await pipeline.advanceAll(); } };
  const subjects = (list) => list.map((p) => `${p.meta.subject}:${p.meta.side ? "side" : p.meta.beat}`);

  // First check: only Mika's episode 1. The example cast does not post on its own by default.
  assert.deepEqual(subjects(await story.schedule()), ["mika:origin"]);
  await finish();
  // 10 minutes later: nothing is due.
  t += 10 * 60_000;
  assert.deepEqual(subjects(await story.schedule()), []);
  // 30 minutes after episode 1: a side image; the arc does not move.
  t += 20 * 60_000;
  assert.deepEqual(subjects(await story.schedule()), ["mika:side"]);
  await finish();
  assert.equal(store.posts[0].charId, "mika");
  assert.ok(store.posts[0].image);
  assert.equal(story.arcs().mika.beat, 1);
  // An hour after episode 1: episode 2.
  t += 30 * 60_000;
  assert.deepEqual(subjects(await story.schedule()), ["mika:quiet"]);
});

test("schedule: originals post beside launched characters when ORIGINAL_EVERY_MIN is set", async () => {
  const off = async () => ({ ok: false });
  const t = Date.parse("2026-01-01T12:00:00Z");
  const hf = fakeHiggsfield();
  const store = { characters: new Map([["mika", { ...mika }]]), posts: [], meta: {}, save: async () => {} };
  const pipeline = createPipeline({ env: { ...env, DAILY_SCENE_CAP: "999" }, fetcher: hf.fetcher, onChange: () => {} });
  const story = createStory({ store, pipeline, env: { MAX_STARTS_PER_CHECK: "99", ORIGINAL_EVERY_MIN: "20", EPISODE_EVERY_MIN: "0" }, fetcher: off, now: () => new Date(t) });
  const s = (await story.schedule()).map((p) => p.meta.subject);
  assert.equal(s[0], "mika");
  assert.equal(s.length, 3);
});


test("video is rationed: launched characters get a scene at most every 6 hours, originals never", async () => {
  const off = async () => ({ ok: false });
  let t = Date.parse("2026-01-01T12:00:00Z");
  const hf = fakeHiggsfield();
  const store = { characters: new Map([["mika", { ...mika }]]), posts: [], meta: {}, save: async () => {} };
  let story;
  const pipeline = createPipeline({ env: { ...env, DAILY_SCENE_CAP: "999" }, fetcher: hf.fetcher, onChange: (p) => store.posts.unshift(...story.settle(p)) });
  story = createStory({ store, pipeline, env: { MAX_STARTS_PER_CHECK: "99", ORIGINAL_EVERY_MIN: "20", EPISODE_EVERY_MIN: "0" }, fetcher: off, now: () => new Date(t) });
  const finish = async () => { for (let i = 0; i < 4; i++) { hf.finishAll(); await pipeline.advanceAll(); } };
  const kinds = (list) => Object.fromEntries(list.filter((p) => !p.meta.side).map((p) => [p.meta.subject, p.kind]));
  // Episode 1: Mika (launched) gets her anime scene; originals get manga pages instead.
  let k = kinds(await story.schedule());
  assert.equal(k.mika, "scene");
  assert.ok(Object.entries(k).filter(([id]) => id !== "mika").every(([, v]) => v !== "scene"));
  await finish();
  // Mika's next scene-type beats inside 6 hours are drawn as pages.
  story.arcs().mika; store.characters.get("mika").story.beat = 2; // encounter (a scene beat)
  t += 60 * 60_000;
  k = kinds(await story.schedule());
  assert.equal(k.mika, "page");
  await finish();
  // Six hours after her last scene, she gets another one.
  store.characters.get("mika").story.beat = 3; // flashback (a scene beat)
  t += 5 * 60 * 60_000;
  k = kinds(await story.schedule());
  assert.equal(k.mika, "scene");
});


test("a long episode: opening frame, then Kling animates the whole day from it with Japanese lines", async () => {
  const hf = fakeHiggsfield();
  const p = createPipeline({ env: { ...env, EPISODE_SECONDS: "40" }, fetcher: hf.fetcher });
  const day = ["first light, she wakes", "morning walk", "late morning, she meets Kitsune", "noon, lunch", "afternoon, trouble", "dusk, she fixes it", "night, alone on a roof"];
  const ep = await p.create({ kind: "episode", cast: ["hayato", "sumire"], shots: day, lines: [{ shot: 3, speaker: "sumire", jp: "また寝坊した？", en: "Overslept again?" }] });
  assert.equal(ep.state, "frame");
  assert.equal(ep.seconds, 40);
  const frame = JSON.parse(hf.calls[0].init.body);
  assert.deepEqual(frame.image_urls, ["https://example.test/cast/hayato.jpg", "https://example.test/cast/sumire.jpg"]);
  assert.match(frame.prompt, /first light, she wakes/);
  hf.finish("job1");
  assert.equal((await p.advance(ep.id)).state, "video");
  const call = hf.calls.find((c) => c.url.endsWith("/kling-video/v4.5-preview/image-to-video"));
  const body = JSON.parse(call.init.body);
  assert.equal(body.image_url, "https://cdn.test/job1.png");
  assert.equal(body.duration, 40);
  assert.equal(body.resolution, "1080p");
  assert.match(body.prompt, /Shot 1 \(0s-6s\): first light/);
  assert.match(body.prompt, /Shot 7 \(34s-40s\): night/);
  assert.match(body.prompt, /Sumire speaks in Japanese.*また寝坊した？/);
  assert.match(body.prompt, /spoken aloud in Japanese/);
  hf.finish("job2");
  const done = await p.advance(ep.id);
  assert.equal(done.state, "done");
  assert.equal(done.videoUrl, "https://cdn.test/job2.mp4");
  assert.equal(done.imageUrl, "https://cdn.test/job1.png");
  await assert.rejects(p.create({ kind: "episode", cast: ["hayato"], shots: day.slice(0, 3) }), /6 to 9/);
});

test("schedule: a launched character gets one long episode a week, after their origin, without moving the arc", async () => {
  const off = async () => ({ ok: false });
  let t = Date.parse("2026-01-01T12:00:00Z");
  const hf = fakeHiggsfield();
  const store = { characters: new Map([["mika", { ...mika }]]), posts: [], meta: {}, save: async () => {} };
  let story;
  const pipeline = createPipeline({ env: { ...env, DAILY_SCENE_CAP: "999" }, fetcher: hf.fetcher, onChange: (p) => store.posts.unshift(...story.settle(p)) });
  story = createStory({ store, pipeline, env: { ORIGINAL_EVERY_MIN: "0", MAX_STARTS_PER_CHECK: "99" }, fetcher: off, now: () => new Date(t) });
  const finish = async () => { for (let i = 0; i < 4; i++) { hf.finishAll(); await pipeline.advanceAll(); } };
  const subjects = (list) => list.map((p) => `${p.meta.subject}:${p.meta.side ? "side" : p.meta.beat}`);
  // The origin comes first: an episode needs a story to build on.
  assert.deepEqual(subjects(await story.schedule()), ["mika:origin"]);
  await finish();
  // Next check: the weekly episode is due.
  t += 60_000;
  const [ep] = await story.schedule();
  assert.equal(ep.kind, "episode");
  assert.equal(ep.meta.beat, "episode");
  await finish();
  const post = store.posts[0];
  assert.equal(post.beat, "episode");
  assert.equal(post.episode, 1);
  assert.ok(post.video.endsWith(".mp4"));
  assert.equal(post.length, "0:30");
  assert.ok(post.lines.some((l) => /[\u3040-\u30ff]/.test(l.jp)));
  assert.equal(story.arcs().mika.beat, 1); // the arc did not move
  assert.equal(story.arcs().mika.log.at(-1).kind, "episode");
  // Not again for a week; the normal hourly beats carry on.
  t += 60 * 60_000;
  assert.deepEqual(subjects(await story.schedule()), ["mika:quiet"]);
  await finish();
  t += 6 * 24 * 60 * 60_000; // six days and an hour since the episode: still not due
  assert.deepEqual(subjects(await story.schedule()), ["mika:encounter"]);
  await finish();
  t += 24 * 60 * 60_000; // past the week
  assert.deepEqual(subjects(await story.schedule()), ["mika:episode"]);
});

test("stats: spend counts only finished paid steps, by model and resolution; fees survive a payout", async () => {
  const { createStats, pieceCost, rates } = await import("./stats.mjs");
  const { publicStats } = await import("./stats.mjs");
  const r = rates({});
  // A Happy Wan scene with a manga page and a 10s 1080p video; a failed still; a 30s Kling episode with its frame.
  assert.equal(pieceCost({ kind: "scene", state: "done", mangaUrl: "m", videoUrl: "v", seconds: 10 }, r).usd.toFixed(2), (0.08 + 2).toFixed(2));
  assert.equal(pieceCost({ kind: "still", state: "failed", seconds: 10 }, r).usd, 0);
  assert.equal(pieceCost({ kind: "episode", state: "done", imageUrl: "f", videoUrl: "v", seconds: 30 }, r).usd.toFixed(2), (0.08 + 0.197 * 30).toFixed(2));
  assert.equal(rates({ COST_IMAGE_USD: "0.02" }).image, 0.02);

  // Fees: vault 0.5 SOL, then paid out to 0.1 SOL → earned 0.5, unclaimed 0.1.
  let vaultLamports = 500_000_000;
  const conn = {
    getAccountInfo: async () => ({ lamports: vaultLamports + 1_000_000, data: { length: 0 } }),
    getMinimumBalanceForRentExemption: async () => 1_000_000,
    getBalance: async () => 2_000_000_000,
  };
  const store = { meta: {}, posts: [], previews: new Map(), save: async () => {} };
  const pipeline = { list: () => [{ kind: "scene", state: "done", mangaUrl: "m", videoUrl: "v", seconds: 10, createdAt: "2026-12-19T10:00:00Z", meta: { subject: "kura" } }], settings: { resolution: "1080p", episodeResolution: "1080p" } };
  const chars = () => [{ id: "kura", name: "Kurayami", ticker: "KURA", mint: "ACm8TNVBQ9E3hSExrjw6k8ncffkKgpDNYmVnZgHg3kBR" }];
  const coins = { get: async () => ({ marketCapUsd: 2400, holders: 10, solUsd: 60 }) };
  let t = 0;
  const s = createStats({ store, pipeline, characters: chars, conn, coins, env: { TREASURY_WALLET: "FxtU3BwFyRC6qGtTd1nvfdBbUjJ94rDkT2iP25A3R6es" }, now: () => t });
  let out = await s.get();
  assert.equal(out.totals.videos, 1);
  assert.equal(out.totals.images, 1);
  assert.equal(out.fees.treasurySol, 2);
  assert.equal(out.coins[0].unclaimedSol, 0.5);
  assert.equal(out.coins[0].spendUsd.toFixed(2), "2.08");
  vaultLamports = 100_000_000;
  t += 120_000;
  out = await s.get();
  assert.equal(out.coins[0].paidSol, 0.4);
  assert.equal(out.coins[0].earnedSol, 0.5);
  assert.equal(out.fees.earnedUsd, 30);
  // What the public page gets: what was made and earned, never our costs or who supplies them.
  const pub = publicStats(out);
  assert.equal(pub.totals.videos, 1);
  assert.equal(pub.coins[0].earnedSol, 0.5);
  assert.deepEqual(pub.days, [{ day: "2026-12-19", images: 1, videos: 1 }]);
  assert.doesNotMatch(JSON.stringify(pub), /spend|cost|rates|usd":\{|higgs|claude|kling|wan"/i);
});

test("side posts rotate moods, cameras and partners; partner posts feature and bond", async () => {
  const off = async () => ({ ok: false });
  let t = Date.parse("2026-01-01T12:00:00Z");
  const hf = fakeHiggsfield();
  const store = { characters: new Map([["mika", { ...mika, story: { beat: 1, traits: [], forms: [], bonds: { hayato: 2 }, log: [], at: "2026-01-01T11:00:00Z" } }]]), posts: [], meta: {}, save: async () => {} };
  let story;
  const pipeline = createPipeline({ env: { ...env, DAILY_SCENE_CAP: "999" }, fetcher: hf.fetcher, onChange: (p) => store.posts.unshift(...story.settle(p)) });
  story = createStory({ store, pipeline, env: {}, fetcher: off, now: () => new Date(t) });
  const c = story.roster().find((x) => x.id === "mika");
  const moods = [];
  for (let i = 0; i < 3; i++) {
    const piece = await story.moment(c);
    moods.push(piece.meta.mood);
    for (let k = 0; k < 4; k++) { hf.finishAll(); await pipeline.advanceAll(); }
    t += 60_000;
  }
  assert.deepEqual(moods, ["fight", "bond", "training"]);
  const bond = store.posts.find((p) => p.charId === "mika" && p.feat.length);
  assert.deepEqual(bond.feat, ["hayato"]);
  assert.equal(c.story.bonds.hayato, 3);
});

test("later seasons cut back to earlier ones and bring old opponents back", async () => {
  const briefs = [];
  const writer = async (_url, init) => {
    const body = JSON.parse(init.body);
    const brief = JSON.parse(body.messages[0].content);
    briefs.push(brief);
    const shots = Array.from({ length: brief.beat === "showdown" ? 2 : brief.beat === "setback" ? 3 : brief.beat === "flashback" ? 1 : 4 }, (_, i) => `shot ${i + 1} of the scene`);
    const foe = ["setback", "showdown"].includes(brief.beat) ? { name: "Gravel King", look: "a hulking stone guardian with moss shoulders" } : undefined;
    return { ok: true, json: async () => ({ content: [{ type: "text", text: JSON.stringify({ setting: "a ridge at dusk", shots, sound: "wind", caption: "it happened", summary: `${brief.beat} happened`, foe }) }] }) };
  };
  let t = Date.parse("2026-01-01T12:00:00Z");
  const hf = fakeHiggsfield();
  const store = { characters: new Map([["mika", { ...mika }]]), posts: [], meta: {}, save: async () => {} };
  let story;
  const pipeline = createPipeline({ env: { ...env, DAILY_SCENE_CAP: "999" }, fetcher: hf.fetcher, onChange: (p) => store.posts.unshift(...story.settle(p)) });
  story = createStory({ store, pipeline, env: { ANTHROPIC_API_KEY: "k", VIDEO_EVERY_MIN: "0" }, fetcher: writer, now: () => new Date(t) });
  // Two full seasons plus the start of the third.
  for (let i = 0; i < 20; i++) {
    await story.tick("mika");
    for (let k = 0; k < 4; k++) { hf.finishAll(); await pipeline.advanceAll(); }
    t += 60_000;
  }
  const s1setback = briefs.find((b) => b.beat === "setback");
  assert.match(s1setback.continuity.instruction, /Introduce/);
  const s2 = briefs.filter((b) => b.continuity?.season === 2);
  assert.match(s2.find((b) => b.beat === "origin").continuity.instruction, /Season 2 begins/);
  assert.match(s2.find((b) => b.beat === "flashback").continuity.instruction, /Cut back to this moment from an earlier season/);
  assert.match(s2.find((b) => b.beat === "setback").continuity.instruction, /Gravel King returns from season 1/);
  assert.match(s2.find((b) => b.beat === "showdown").continuity.instruction, /rematch with Gravel King/);
  const arc = story.arcs().mika;
  assert.equal(arc.season, 3);
  assert.deepEqual(arc.rivals, [{ name: "Gravel King", season: 1, beaten: true }]);
});

test("each character keeps a story bible and later seasons reshuffle the beats", async () => {
  const briefs = [];
  const writer = async (_url, init) => {
    const brief = JSON.parse(JSON.parse(init.body).messages[0].content);
    if (!brief.beat) return { ok: true, json: async () => ({ content: [{ type: "text", text: "{}" }] }) }; // the season planner
    briefs.push(brief);
    const n = { showdown: 2, setback: 3, flashback: 1, quiet: 1, change: 1, encounter: 3, training: 4, origin: 4 }[brief.beat] ?? 1;
    const bible = brief.character.bible ? undefined : { want: "to find her lost sister", wound: "left her behind once", flaw: "never asks for help", theme: "trust", fighting_style: "glass shards", speech: "short and dry" };
    return { ok: true, json: async () => ({ content: [{ type: "text", text: JSON.stringify({ shots: Array.from({ length: n }, (_, i) => `shot ${i}`), caption: "a caption", summary: `${brief.beat} happened`, bible }) }] }) };
  };
  const hf = fakeHiggsfield();
  const store = { characters: new Map([["mika", { ...mika }]]), posts: [], meta: {}, save: async () => {} };
  let story;
  const pipeline = createPipeline({ env: { ...env, DAILY_SCENE_CAP: "999" }, fetcher: hf.fetcher, onChange: (p) => store.posts.unshift(...story.settle(p)) });
  story = createStory({ store, pipeline, env: { ANTHROPIC_API_KEY: "k", VIDEO_EVERY_MIN: "0" }, fetcher: writer, now: () => new Date() });
  for (let i = 0; i < 16; i++) {
    await story.tick("mika");
    for (let k = 0; k < 4; k++) { hf.finishAll(); await pipeline.advanceAll(); }
  }
  // The bible invented on the first beat is handed to every later one.
  assert.equal(briefs[0].character.bible, undefined);
  assert.equal(briefs.at(-1).character.bible.want, "to find her lost sister");
  // Season one is the classic order; season two starts with the origin, ends with the showdown, and is its own order.
  const s1 = briefs.slice(0, 8).map((b) => b.beat), s2 = briefs.slice(8, 16).map((b) => b.beat);
  assert.deepEqual(s1, ORDERS[0]);
  assert.equal(s2[0], "origin");
  assert.equal(s2[7], "showdown");
  assert.deepEqual([...s2].sort(), [...ORDERS[0]].sort());
  assert.deepEqual(story.arcs().mika.order, ORDERS[ORDERS.findIndex((o) => o.join() === story.arcs().mika.order.join())]);
});

test("vanity: the suffix test agrees with base58, the pool hands out matching keys and takes unsent ones back", async () => {
  const { suffixVariants, suffixTest, grindOne, createVanity } = await import("./vanity.mjs");
  const bs58 = (await import("bs58")).default;
  // Agreement with a real base58 encode on random keys, for an exact and a loose suffix.
  for (const [suf, loose] of [["ab", false], ["mo", true]]) {
    const vs = suffixVariants(suf, loose), test = suffixTest(vs);
    for (let i = 0; i < 3000; i++) {
      const pk = Keypair.generate().publicKey;
      assert.equal(test(pk.toBytes()), vs.some((v) => pk.toBase58().endsWith(v)));
    }
  }
  assert.deepEqual(suffixVariants("mo", true).sort(), ["Mo", "mo"]); // base58 has no capital O
  assert.throws(() => suffixVariants("0x"), /base58/);
  // A short suffix grinds quickly here; the pool serves it, falls back when empty, and reclaims.
  const kp = grindOne(suffixTest(suffixVariants("Z")));
  assert.ok(kp.publicKey.toBase58().endsWith("Z"));
  const store = { meta: {}, save: async () => {} };
  const v = createVanity({ store, env: { VANITY_SUFFIX: "Z", VANITY_KEYS: bs58.encode(kp.secretKey) }, spawn: false, log: {} });
  const a = v.take();
  assert.equal(a.vanity, true);
  assert.equal(a.kp.publicKey.toBase58(), kp.publicKey.toBase58());
  assert.equal(v.take().vanity, false); // empty pool: a plain key, never a wait
  v.hold("L1", a.kp);
  v.release("L1");
  assert.equal(v.take().kp.publicKey.toBase58(), kp.publicKey.toBase58());
});

test("launches mint at a vanity address, and an unsent launch gives its address back", async () => {
  const { suffixTest, suffixVariants, grindOne, createVanity } = await import("./vanity.mjs");
  const { reclaimVanity } = await import("./launch.mjs");
  const bs58 = (await import("bs58")).default;
  const kp = grindOne(suffixTest(suffixVariants("Yu")));
  const store = memStore();
  store.meta = {};
  const vanity = createVanity({ store, env: { VANITY_SUFFIX: "Yu", VANITY_KEYS: bs58.encode(kp.secretKey) }, spawn: false, log: {} });
  let t = Date.parse("2026-01-01T00:00:00Z");
  const now = () => new Date(t);
  const out = await prepareLaunch({ store, cfg, chain: fakeChain(), input: { ...draft, owner: key().toBase58() }, vanity, now });
  assert.ok(out.mint.endsWith("Yu"));
  assert.equal(out.mint, kp.publicKey.toBase58());
  // Never sent: after the window, with no coin on chain, the address goes back to the pool.
  t += 11 * 60_000;
  assert.equal(await reclaimVanity({ store, chain: fakeChain(), vanity, now }), 1);
  assert.equal(store.launches.get(out.launchId).state, "expired");
  assert.equal(vanity.status().ready, 1);
});

test("spend ledger: every paid call is written down, refunds only on a reported failure, Claude by tokens", async () => {
  const { createLedger } = await import("./spend.mjs");
  const store = { meta: {} };
  const L = createLedger({ store, env: { COST_IMAGE_USD: "0.1", STORY_USD_PER_MTOK_IN: "3", STORY_USD_PER_MTOK_OUT: "15" } });
  L.charge("a", { image: true });
  L.charge("a", { image: true }); // the same job twice is billed once
  L.charge("b", { model: "wan", resolution: "1080p", seconds: 10 });
  L.charge("c", { model: "kling", resolution: "1080p", seconds: 30 });
  assert.equal(L.data().hfUsd, Math.round((0.1 + 2 + 5.91) * 1e4) / 1e4);
  L.refund("b");
  assert.equal(L.data().hfUsd, Math.round((0.1 + 5.91) * 1e4) / 1e4);
  L.llm({ input_tokens: 1_000_000, output_tokens: 100_000 });
  assert.equal(L.data().llmUsd, 4.5);
  assert.equal(L.data().llmCalls, 1);
});

test("pipeline charges each step to the ledger and refunds a failed one", async () => {
  const { createLedger } = await import("./spend.mjs");
  const store = { meta: {} };
  const ledger = createLedger({ store, env: { COST_IMAGE_USD: "0.1" } });
  const hf = fakeHiggsfield();
  const pipeline = createPipeline({ env, fetcher: hf.fetcher, ledger });
  await pipeline.create({ kind: "still", cast: ["hayato"], shots: ["a still of the captain at the helm"] });
  assert.equal(store.meta.spend.images, 1);
  assert.ok(store.meta.spend.hfUsd > 0);
});

test("every few seasons the finale is a long grand showdown with video", async () => {
  const briefs = [];
  const writer = async (_url, init) => {
    const brief = JSON.parse(JSON.parse(init.body).messages[0].content);
    briefs.push(brief);
    const grand = /grand showdown/i.test(brief.format);
    const n = grand ? 7 : { showdown: 2, setback: 3, flashback: 1, quiet: 1, change: 1, encounter: 3, training: 4, origin: 4 }[brief.beat] ?? 1;
    return { ok: true, json: async () => ({ content: [{ type: "text", text: JSON.stringify({ shots: Array.from({ length: n }, (_, i) => `shot ${i}`), caption: "a caption", summary: `${brief.beat} happened`, title: grand ? { jp: "決戦", en: "The Last Bell" } : undefined, foe: brief.beat === "showdown" ? { name: "Gravel King", look: "stone" } : undefined }) }] }) };
  };
  const hf = fakeHiggsfield();
  const store = { characters: new Map([["mika", { ...mika }]]), posts: [], meta: {}, save: async () => {} };
  let story;
  const asked = [];
  const pipeline = createPipeline({ env: { ...env, DAILY_SCENE_CAP: "999" }, fetcher: hf.fetcher, onChange: (p) => store.posts.unshift(...story.settle(p)) });
  // Video is rationed hard (once a day), yet the grand showdown still gets it.
  story = createStory({ store, pipeline, env: { ANTHROPIC_API_KEY: "k", VIDEO_EVERY_MIN: "1440", GRAND_EVERY_SEASONS: "2" }, fetcher: writer, now: () => new Date(), voted: async (id, season) => { asked.push([id, season]); return "sumire"; } });
  for (let i = 0; i < 16; i++) {
    await story.tick("mika");
    for (let k = 0; k < 4; k++) { hf.finishAll(); await pipeline.advanceAll(); }
  }
  const finales = store.posts.filter((p) => p.beat === "showdown").reverse();
  assert.equal(finales.length, 2);
  assert.equal(finales[0].grand, undefined);
  assert.equal(finales[1].grand, true);
  assert.ok(finales[1].video, "the grand showdown is a video");
  assert.equal(finales[1].versus, "Gravel King");
  assert.equal(finales[1].title.en, "The Last Bell");
  assert.deepEqual(asked, [["mika", 1]], "only the grand finale asks for the vote");
  assert.equal(finales[1].voted, "sumire");
  assert.deepEqual(finales[1].feat, ["sumire"], "whoever the holders chose is in it");
  assert.equal(finales[0].voted, undefined);
  assert.equal(story.arcs().mika.season, 3);
});


test("a season is planned once and every beat is written from the plan", async () => {
  const briefs = [], plans = [];
  const writer = async (_url, init) => {
    const body = JSON.parse(init.body);
    const brief = JSON.parse(body.messages[0].content);
    if (!brief.beat) {
      plans.push(brief);
      const beats = Object.fromEntries(brief.beat_order.map((k) => [k, `${k} of season ${brief.season}`]));
      return { ok: true, json: async () => ({ content: [{ type: "text", text: JSON.stringify({ title: { jp: "雷鳴", en: `Thunder ${brief.season}` }, logline: `Season ${brief.season}: she must cross the glass desert to free her sister.`, goal: "free her sister", antagonist: { name: `Warden ${brief.season}`, look: "glass armour", rule: "reflects every attack", motive: "keeps order" }, place: "the glass desert", twist: "the sister chose to stay", starts_believing: "she must do it alone", ends_knowing: "asking for help is strength", relationship: "Oni earns her trust", beats, new_look: "a glass shard set into her left gauntlet", ends_with: "the sisters part as equals" }) }] }) };
    }
    briefs.push(brief);
    const n = { showdown: 2, setback: 3, flashback: 1, quiet: 1, change: 1, encounter: 3, training: 4, origin: 4 }[brief.beat] ?? 1;
    return { ok: true, json: async () => ({ content: [{ type: "text", text: JSON.stringify({ shots: Array.from({ length: n }, (_, i) => `shot ${i}`), caption: "a caption", summary: `the ${brief.beat} with the old bell happened`, setting: "the old bell tower" }) }] }) };
  };
  const hf = fakeHiggsfield();
  const store = { characters: new Map([["mika", { ...mika }]]), posts: [], meta: {}, save: async () => {} };
  let story;
  const pipeline = createPipeline({ env: { ...env, DAILY_SCENE_CAP: "999" }, fetcher: hf.fetcher, onChange: (p) => store.posts.unshift(...story.settle(p)) });
  story = createStory({ store, pipeline, env: { ANTHROPIC_API_KEY: "k", VIDEO_EVERY_MIN: "0", GRAND_EVERY_SEASONS: "0" }, fetcher: writer, now: () => new Date() });
  for (let i = 0; i < 9; i++) {
    await story.tick("mika");
    for (let k = 0; k < 4; k++) { hf.finishAll(); await pipeline.advanceAll(); }
  }
  // One plan per season, and the second season's planner sees how the first one went.
  assert.equal(plans.length, 2);
  assert.match(plans[1].seasons_so_far[0], /Thunder 1.*Learned: asking for help is strength/);
  // Each beat gets its own line of the plan and what has happened so far this season.
  const training = briefs.find((b) => b.beat === "training");
  assert.equal(training.season_plan.this_beat, "training of season 1");
  assert.ok(training.season_plan.so_far_this_season.length >= 4);
  // Words the story keeps repeating are handed back as things not to use.
  assert.ok(briefs.at(-1).do_not_use.includes("bell"));
  // The change beat's new look comes from the plan, not the stock list.
  assert.ok(store.characters.get("mika").story.traits.includes("a glass shard set into her left gauntlet"));
  assert.equal(story.arcs().mika.plan.title.en, "Thunder 2");
});

test("auto-claim sends a coin's creator fees to the treasury once they pass the minimum", async () => {
  const { createAutoClaim, payerFrom } = await import("./claim.mjs");
  const { Keypair } = await import("@solana/web3.js");
  const bs58 = (await import("bs58")).default;
  const kp = Keypair.generate();
  assert.equal(payerFrom(bs58.encode(kp.secretKey)).publicKey.toBase58(), kp.publicKey.toBase58());
  assert.equal(payerFrom("not a key"), null);
  const vaults = { [Keypair.generate().publicKey.toBase58()]: 30_000_000, [Keypair.generate().publicKey.toBase58()]: 120_000_000 };
  const [small, big] = Object.keys(vaults);
  const sentTx = [];
  const sdk = {
    getMinimumDistributableFee: async (mint) => ({ canDistribute: true, distributableFees: vaults[mint.toBase58()], minimumRequired: 1 }),
    buildDistributeCreatorFeesInstructions: async () => ({ instructions: [], isGraduated: false, sweepCount: 0 }),
  };
  const conn = {
    getBalance: async () => 10_000_000,
    getLatestBlockhash: async () => ({ blockhash: "11111111111111111111111111111111", lastValidBlockHeight: 1 }),
    sendTransaction: async (tx) => { sentTx.push(tx); return `sig${sentTx.length}`; },
    confirmTransaction: async () => ({ value: { err: null } }),
  };
  const store = { meta: {}, save: async () => {} };
  const coins = () => [{ id: "a", ticker: "AAA", mint: small }, { id: "b", ticker: "BBB", mint: big }];
  const quiet = { log() {}, warn() {} };
  const claim = createAutoClaim({ store, coins, env: { CLAIM_PAYER_KEY: bs58.encode(kp.secretKey), AUTOCLAIM_MIN_SOL: "0.05" }, conn, sdk, log: quiet });
  const sent = await claim.run();
  // 0.03 SOL is under the minimum and waits; 0.12 SOL is sent.
  assert.deepEqual(sent.map((r) => [r.ticker, r.sol]), [["BBB", 0.12]]);
  assert.equal(sentTx.length, 1);
  assert.equal(claim.status().on, true);
  assert.equal(claim.status().recent[0].sig, "sig1");
  // No payer key: off, and says why.
  assert.equal(createAutoClaim({ store, coins, env: {}, conn, sdk, log: quiet }).status().reason, "no_payer_key");
});

test("the daily budget stops video past its share and everything at the cap", async () => {
  const day = new Date().toISOString().slice(0, 10);
  const store = { characters: new Map([["mika", { ...mika }]]), posts: [], meta: { spend: { days: { [day]: { hfUsd: 8, llmUsd: 0 } } } }, save: async () => {} };
  const hf = fakeHiggsfield();
  const pipeline = createPipeline({ env: { ...env, DAILY_SCENE_CAP: "999" }, fetcher: hf.fetcher });
  const story = createStory({ store, pipeline, env: { DAILY_BUDGET_USD: "10", VIDEO_EVERY_MIN: "0", GRAND_EVERY_SEASONS: "0" }, now: () => new Date() });
  assert.equal(story.budget().state, "no_video");
  store.meta.spend.days[day].hfUsd = 11;
  assert.equal(story.budget().state, "paused");
  assert.deepEqual(await story.schedule(), []);
  store.meta.spend.days[day].hfUsd = 2;
  assert.equal(story.budget().state, "ok");
  assert.equal(createStory({ store, pipeline, env: {}, now: () => new Date() }).budget().state, "off");
});

test("a blank bio takes whole sentences from the look", async () => {
  const { sentences } = await import("./bios.mjs");
  assert.equal(sentences("Towering muscular man, tanned skin. Half yellow, half black trucker cap, calm smirk.", 60), "Towering muscular man, tanned skin.");
});

test("the mastermind: set up once, grows each season, and the cast closes in on him", async () => {
  const { applyCanon, canonFor, partnersFor, facesMastermind, powerAt, MASTERMIND } = await import("./canon.mjs");
  const him = { id: MASTERMIND, name: "Alonsum", look: "x", keyArtUrl: "k", launchId: "l", bio: "old", story: { beat: 1, bible: {}, plans: { 0: { logline: "old" } } } };
  const store = { meta: {}, characters: new Map([[MASTERMIND, him]]), launches: new Map([["l", { character: { bio: "old" } }]]) };
  assert.equal(applyCanon(store), true);
  assert.equal(applyCanon(store), false);
  assert.match(him.bio, /puppetmaster/);
  assert.equal(store.launches.get("l").character.bio, him.bio);
  assert.deepEqual(him.story.plans, {});
  // The doubled opening scene is undone: back to his second beat, with one origin remembered.
  const twice = { ...him, story: { beat: 2, plans: {}, foes: [{ name: "Miravel Hush" }], past: [{ kind: "origin", season: 0, summary: "a" }, { kind: "origin", season: 0, summary: "b" }], log: [{ kind: "origin" }, { kind: "origin" }] } };
  assert.equal(applyCanon({ meta: { canon: 1 }, characters: new Map([[MASTERMIND, twice]]), launches: new Map() }), true);
  assert.equal(twice.story.beat, 1);
  assert.deepEqual(twice.story.past.map((e) => e.summary), ["b"]);
  assert.equal(twice.story.foes.length, 0);
  const baek = { id: "baekryu", keyArtUrl: "b", story: { beat: 40 } }, kura = { id: "kurayami", keyArtUrl: "c", story: { beat: 40 } }, all = [him, baek, kura];
  assert.deepEqual(partnersFor(him, [baek, kura]).map((c) => c.id), ["baekryu"]); // season one is about the brothers
  assert.deepEqual(partnersFor(kura, [him, baek]).map((c) => c.id), ["baekryu"]); // never anyone's ally
  assert.equal(canonFor(kura, [baek, kura]), undefined);
  // He comes and goes: over four seasons each hero gets a steered villain, an infected memory, a visit and a season off.
  const { shadowFor, visitorFor, SHADOWS } = await import("./canon.mjs");
  const modes = [0, 1, 2, 3].map((n) => shadowFor(kura, n));
  assert.equal(new Set(modes).size, 4);
  const at = (mode) => modes.indexOf(mode);
  assert.equal(canonFor(kura, all, { season: at("memory"), kind: "flashback" }).this_beat, SHADOWS.memory.flashback);
  assert.equal(visitorFor(kura, all, at("memory"), "flashback"), him);
  assert.equal(visitorFor(kura, all, at("visit"), "setback"), him);
  assert.equal(visitorFor(kura, all, at("absent"), "setback"), null);
  assert.equal(visitorFor(him, all, 0, "setback"), null);
  assert.ok(canonFor(him, all).hands_in.every((h) => h.hero !== him.name));
  assert.equal(facesMastermind(baek, all, true), null);
  him.story.beat = 16;
  assert.equal(facesMastermind(baek, all, true), him);
  assert.equal(new Set(Array.from({ length: 10 }, (_, i) => powerAt(i))).size, 10);
});

test("a beat is started once even when the launch and the schedule ask together", async () => {
  const hf = fakeHiggsfield();
  const store = { characters: new Map([["mika", { ...mika, story: undefined }]]), posts: [], meta: {}, save: async () => {} };
  const pipeline = createPipeline({ env: { HF_API_KEY_ID: "a", HF_API_KEY_SECRET: "b" }, scenes: new Map(), fetcher: hf.fetcher });
  const story = createStory({ store, pipeline, env: {}, now: () => new Date() });
  await Promise.allSettled([story.begin("mika"), story.schedule(), story.schedule()]);
  assert.equal(pipeline.list().filter((p) => p.meta.subject === "mika" && p.meta.beat === "origin").length, 1);
});

test("a launched character's first post is their art, in their own words", async () => {
  const { debutPost } = await import("./debut.mjs");
  const c = { id: "mika", name: "Mika", world: "Glass Forest", look: "a tall archer in a green cloak", keyArtUrl: "https://cdn.test/a.png", bio: "I never miss twice. @someone https://x.test" };
  const p = debutPost(c);
  assert.equal(p.image, c.keyArtUrl);
  assert.equal(p.text, "はじめまして。I'm Mika, from Glass Forest. I never miss twice. someone");
  assert.match(debutPost({ ...c, bio: c.look }).text, /My story starts now\.$/); // a look description is not a bio
  assert.equal(debutPost({ ...c, keyArtUrl: undefined }), null);
});

test("a replaced copy of the service orders nothing new", async () => {
  const hf = fakeHiggsfield();
  const p = createPipeline({ env: { HF_API_KEY_ID: "a", HF_API_KEY_SECRET: "b" }, fetcher: hf.fetcher, current: async () => false });
  await assert.rejects(p.create({ kind: "still", format: "keyart", cast: ["hayato"], shots: ["Arashi stands on the deck at dawn, wind in his scarf"] }), (e) => e.code === "replaced");
  assert.equal(p.list().length, 0);
});

test("a retried launch keeps its name; a name in use still gets a number", async () => {
  const store = memStore();
  const owner = key().toBase58(), other = key().toBase58();
  const at = (chain, o, now) => prepareLaunch({ store, cfg, chain, input: { ...draft, owner: o }, now: () => new Date(now) });
  const id = (out) => store.launches.get(out.launchId).character.id;
  const t = Date.parse("2026-12-22T20:00:00Z");
  assert.equal(id(await at(fakeChain(), owner, t)), "mika");
  assert.equal(id(await at(fakeChain(), owner, t + 30_000)), "mika"); // tried again: no "2"
  assert.equal(id(await at(fakeChain(), other, t + 60_000)), "mika2"); // someone else is mid-launch with that name
  assert.equal(id(await at(fakeChain(), other, t + 20 * 60_000)), "mika"); // long abandoned
  assert.equal(id(await at(fakeChain({ curve: {} }), owner, t + 40 * 60_000)), "mika3"); // those attempts did make coins
});

test("a handle can be changed after launch, everywhere at once, and the old one still works", async () => {
  const { renameIds } = await import("./rename.mjs");
  const saved = { characters: { mika2: { id: "mika2", name: "Mika", bio: "mika2x stays" } }, launches: { l: { character: { id: "mika2", page: "https://yumori.studio/c/mika2" } } },
    posts: [{ id: "debut-mika2", charId: "mika2", feat: ["oni", "mika2"], text: "thanks @mika2, not @mika22" }], meta: { samples: { oni: { bonds: { mika2: 3 } } } } };
  const { saved: out, done } = renameIds(saved, { mika2: "mika" });
  assert.equal(done.length, 1);
  assert.equal(out.characters.mika.id, "mika");
  assert.equal(out.launches.l.character.page, "https://yumori.studio/c/mika");
  assert.deepEqual(out.posts[0].feat, ["oni", "mika"]);
  assert.equal(out.posts[0].text, "thanks @mika, not @mika22");
  assert.equal(out.meta.samples.oni.bonds.mika, 3);
  assert.equal(out.meta.aliases.mika2, "mika");
  assert.equal(renameIds(out, { mika2: "mika" }).done.length, 0);
  assert.equal(renameIds({ characters: { mika2: {}, mika: {} } }, { mika2: "mika" }).done.length, 0); // never over someone else
});

test("a team wallet has no waiting, but only once it has signed", async () => {
  const { createTeam } = await import("./team.mjs");
  const { generateKeyPairSync, sign } = await import("node:crypto");
  const bs58 = (await import("bs58")).default;
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const wallet = bs58.encode(publicKey.export({ format: "der", type: "spki" }).subarray(-32));
  const team = createTeam({ wallets: [wallet] });
  assert.equal(team.message(key().toBase58()), null); // not on the list
  const message = team.message(wallet);
  assert.equal(team.session(wallet, message, bs58.encode(Buffer.alloc(64, 1))), null); // someone pasting the address
  const signature = bs58.encode(sign(null, Buffer.from(message), privateKey));
  const token = team.session(wallet, message, signature);
  assert.equal(team.wallet(token), wallet);
  assert.equal(team.session(wallet, message, signature), null); // single use
  assert.equal(team.wallet(""), null);

  const store = memStore();
  const go = (t) => prepareLaunch({ store, cfg, chain: fakeChain(), input: { ...draft, owner: wallet }, team: t });
  for (let i = 0; i < 3; i++) await go(null);
  await assert.rejects(go(null), /slow_down|too many/);
  assert.ok((await go(team.wallet(token))).mint);
});

test("Solana backups take over when the main connection refuses, and it is tried again later", async () => {
  const { rpcFetch } = await import("./rpc.mjs");
  let t = 0, refuse = true;
  const calls = [], logs = [];
  const fetcher = async (u) => { calls.push(u); return u.includes("main") && refuse ? new Response("no", { status: 403 }) : new Response("{}"); };
  const rpc = rpcFetch("https://main.test/?api-key=SECRET", { backups: ["https://b.test"], fetcher, now: () => t, log: { error: (m) => logs.push(m) } });
  assert.equal((await rpc.fetch("", {})).status, 200);
  assert.deepEqual(rpc.status(), { main: "http_403", using: "b.test" });
  assert.ok(!logs.join().includes("SECRET"));
  await rpc.fetch("", {});
  assert.deepEqual(calls.map((u) => new URL(u).host), ["main.test", "b.test", "b.test"]); // resting
  t = 61_000; refuse = false;
  await rpc.fetch("", {});
  assert.deepEqual(rpc.status(), { main: "ok", using: "main" });
  const down = rpcFetch("https://main.test", { backups: [], fetcher: async () => { throw new Error("x"); }, log: { error() {} } });
  await assert.rejects(down.fetch("", {}));
});

test("a pause starts nothing new and spends nothing, then lifts by itself", async () => {
  const { pausedUntil } = await import("./pause.mjs");
  let t = Date.parse("2026-12-22T23:00:00Z");
  const quiet = { ...env, PAUSE_UNTIL: "2026-12-23T08:00:00Z" };
  const hf = fakeHiggsfield();
  const now = () => new Date(t);
  const pipeline = createPipeline({ env: quiet, fetcher: hf.fetcher, now });
  const p = createPreviews({ env: quiet, fetcher: hf.fetcher, now });
  const look = "A tall archer in a green cloak with a silver bow and a scar over one eye.";
  await assert.rejects(pipeline.create({ cast: ["hayato"] }), /paused/);
  await assert.rejects(p.create({ look, visitor: "a", team: true }), /paused/);
  assert.equal(hf.calls.length, 0);
  t = Date.parse("2026-12-23T08:00:01Z");
  assert.ok((await p.create({ look, visitor: "a" })).id);
  assert.equal(pausedUntil({}), null);
  assert.equal(pausedUntil({ PAUSE_UNTIL: "nonsense" }), null);
});

test("a posted clip can be told again in the house style: page first, then the scene model, without moving the story", async () => {
  const briefs = [];
  const writer = async (_url, init) => {
    const body = JSON.parse(init.body); briefs.push({ ...JSON.parse(body.messages[0].content), system: body.system });
    return { ok: true, status: 200, json: async () => ({ content: [{ type: "tool_use", input: { setting: "a gate", shots: ["Macro: dew on the latch.", "Mika waits.", "Oni opens the gate."], dialogue: [{ shot: 2, speaker: "mika", jp: "通して", en: "Let me through." }], caption: "opened at last", summary: "the gate opened" } }] }) };
  };
  const { hf, store, pipeline, story } = studio({ ANTHROPIC_API_KEY: "k" }, writer);
  const r = await story.retake("mika", "setback", { season: 0, told: "Oni opened the gate.", partner: "oni", order: { remake: "p1" } });
  assert.equal(r.meta.remake, "p1");
  assert.match(briefs.at(-1).direction, /Tell exactly this story.*Oni opened the gate/);
  assert.match(briefs.at(-1).system, /open on atmosphere or a macro detail/);
  assert.doesNotMatch(briefs.at(-1).system, /already in the action|seconds each shot lasts|This is a fight/);
  assert.equal(r.state, "manga");
  hf.finishAll(); await pipeline.advanceAll();
  const sent = hf.calls.filter((c) => c.init.method === "POST").at(-1);
  assert.match(sent.url, /happy-wan/);
  assert.match(JSON.parse(sent.init.body).prompt, /AAA game cutscene.*rack focus/);
  hf.finishAll(); await pipeline.advanceAll();
  assert.equal(store.posts.length, 0);
  assert.equal(store.characters.get("mika").story?.beat ?? 0, 0);
});

test("side characters keep the look they were first given, and it reaches the artist", async () => {
  const briefs = [], looks = ["short red hair, green clerk coat", "tall, blue robe"];
  let n = 0;
  const writer = async (_url, init) => {
    briefs.push(JSON.parse(JSON.parse(init.body).messages[0].content));
    const shots = Array.from({ length: 4 }, (_, i) => `Tamsin and Mika, shot ${i + 1}.`);
    return { ok: true, status: 200, json: async () => ({ content: [{ type: "tool_use", input: { setting: "a hall", shots, caption: "it happened", summary: "it happened", others: [{ name: "Tamsin", look: looks[Math.min(n++, 1)] }] } }] }) };
  };
  const { hf, store, story, play } = studio({ ANTHROPIC_API_KEY: "k", VIDEO_EVERY_MIN: "0" }, writer);
  store.characters.get("mika").story = { beat: 0, traits: [], forms: [], bonds: {}, log: [], plans: { 0: { tries: 9 } } };
  await play("mika"); await play("mika");
  assert.deepEqual(store.characters.get("mika").story.side, [{ name: "Tamsin", look: looks[0] }]);
  assert.equal(briefs.at(-1).side_characters[0].look, looks[0]);
  const sent = hf.calls.filter((c) => c.init.method === "POST").map((c) => JSON.parse(c.init.body).prompt);
  assert.ok(sent.every((x) => x.includes(looks[0]) && !x.includes(looks[1])));
});

test("vanity keys load from any usual JSON shape, and an address that has a coin never comes back", async () => {
  const { createVanity, readKeys } = await import("./vanity.mjs"); const { Keypair } = await import("@solana/web3.js"); const b58 = (await import("bs58")).default;
  const ks = Array.from({ length: 3 }, () => Keypair.generate()), sk = ks.map((k) => b58.encode(k.secretKey)), arr = ks.map((k) => [...k.secretKey]);
  const same = (text) => assert.deepEqual(readKeys(text).sort(), [...sk].sort());
  same(sk.join(",")); same(sk.join("\n")); same(JSON.stringify(sk)); same(JSON.stringify(arr)); same(JSON.stringify(arr, null, 2)); same(arr.map((a) => JSON.stringify(a)).join("\n"));
  same(JSON.stringify(ks.map((k, i) => ({ publicKey: k.publicKey.toBase58(), secretKey: arr[i] })))); same(JSON.stringify({ keys: ks.map((k, i) => ({ address: k.publicKey.toBase58(), privateKey: sk[i] })) }));
  same(JSON.stringify(Object.fromEntries(ks.map((k, i) => [k.publicKey.toBase58(), arr[i]])))); same(ks.map((k, i) => JSON.stringify({ pubkey: k.publicKey.toBase58(), secret: sk[i] })).join("\n"));
  assert.deepEqual(readKeys(JSON.stringify(arr[0])), [sk[0]]);
  assert.deepEqual(readKeys(JSON.stringify([{ publicKey: ks[0].publicKey.toBase58() }])), []);
  const { mkdtempSync, writeFileSync } = await import("node:fs"); const f = `${mkdtempSync("/tmp/van-")}/vanity.json`; writeFileSync(f, JSON.stringify(arr));
  const env = { VANITY_FILE: f, VANITY_SUFFIX: "" , VANITY_KEYS: sk[0] }, store = { meta: {}, characters: new Map([["a", { mint: ks[1].publicKey.toBase58() }]]), save: async () => {} };
  const said = [], log = { log: (x) => said.push(x), warn() {} }, open = () => createVanity({ store, env, spawn: false, log });
  const one = open(); assert.equal(one.status().ready, 2);
  const { kp } = one.take(); one.hold("L", kp); assert.equal(open().status().ready, 1);
  one.settle("L"); assert.equal(open().status().ready, 1);
  assert.ok(!sk.some((x) => said.join().includes(x)), "a secret reached the log");
});

test("the clean slate archives everything, keeps the coins working, and the Originals lead the feed", async () => {
  const { applySlate, anyCharacter, archived } = await import("./slate.mjs");
  const old = { id: "baek", name: "Baek", mint: "M1", keyArtUrl: "https://x/b.png", ticker: "BAEK", look: "x", story: { beat: 3 } };
  const store = { characters: new Map([["baek", old]]), launches: new Map([["launch-1", { mint: "M1", character: { id: "baek", name: "Baek", ticker: "BAEK", bio: "b" } }]]), scenes: new Map([["s1", { id: "s1" }]]), previews: new Map(), posts: [{ id: "p1", charId: "baek", at: "2026-01-01T00:00:00Z" }], meta: { samples: { arashi: { beat: 9 } } }, save: async () => {} };
  assert.deepEqual(applySlate(store, { env: {}, site: "https://s" }), { characters: 1, posts: 1, pieces: 1 });
  assert.equal(store.characters.size + store.posts.length + store.scenes.size, 0);
  assert.equal(anyCharacter(store, "baek").mint, "M1");
  assert.deepEqual(archived(store).map((c) => c.mint), ["M1"], "fee claims still see the coin");
  assert.equal(tokenMetadata(store, "launch-1", "https://s", "https://api").image, "https://api/m/launch-1.png", "the coin keeps its picture");
  assert.deepEqual(Object.keys(store.meta.samples), ["hayato", "sumire"]);
  // A later launch is not swept away by the next restart.
  store.characters.set("new", { id: "new", name: "New" });
  assert.equal(applySlate(store, { env: {} }), null);
  assert.equal(store.characters.size, 1);
  store.characters.clear();
  // With no coins yet, both Originals post, with video.
  const pipeline = createPipeline({ env: { ...env, DAILY_SCENE_CAP: "999" }, fetcher: fakeHiggsfield().fetcher, onChange: () => {} });
  const story = createStory({ store, pipeline, env: { EPISODE_EVERY_MIN: "0" }, fetcher: async () => ({ ok: false }), now: () => new Date("2030-01-01T00:00:00Z") });
  const made = await story.schedule();
  assert.deepEqual(made.map((p) => p.meta.subject).sort(), ["hayato", "sumire"]);
  assert.deepEqual(made.map((p) => `${p.meta.beat}:${p.meta.season}`), ["encounter:1", "encounter:1"], "both carry on inside season two");
  // And it can all come back.
  assert.equal(applySlate(store, { env: { SLATE_UNDO: "1" } }).undone, true);
  assert.equal(store.characters.get("baek").mint, "M1");
  assert.equal(store.posts.length, 1);
});

test("the two Originals are separate series: they never share a scene, a villain or a mention", async () => {
  const { partnersFor } = await import("./canon.mjs");
  const { openingStory, ORIGINALS } = await import("./season-one.mjs");
  const h = { id: "hayato", story: openingStory("hayato") }, s = { id: "sumire", story: openingStory("sumire") }, kura = { id: "kura", story: { beat: 0 } };
  assert.deepEqual(partnersFor(h, [s, kura]).map((c) => c.id), ["kura"]);
  assert.deepEqual(partnersFor(s, [h]), []);
  assert.notEqual(h.story.foes[0].name, s.story.foes[0].name);
  assert.notEqual(ORIGINALS.hayato.world, ORIGINALS.sumire.world);
  assert.doesNotMatch(JSON.stringify([h.story, ORIGINALS.hayato]), /sumire|hakushi/i);
  assert.doesNotMatch(JSON.stringify([s.story, ORIGINALS.sumire]), /hayato|hina|kanetsuki|nemuri/i);
});

test("every season is drawn its own way and opens on its own picture", async () => {
  const { STYLES, pickStyle } = await import("./styles.mjs");
  const { openingStory } = await import("./season-one.mjs");
  const keys = Object.keys(STYLES).filter((k) => k !== "house");
  const used = [];
  for (let i = 0; i < keys.length; i++) used.push(pickStyle(i * 7, used));
  assert.equal(new Set(used).size, keys.length, "no style comes back until all have been seen");
  assert.notEqual(pickStyle(3, used), used.at(-1));
  assert.notEqual(pickStyle(5, [], [pickStyle(5)]), pickStyle(5), "two series do not share a style at once");

  const plan = { title: { jp: "新しい", en: "New" }, logline: "He joins a crew.", goal: "g", antagonist: { name: "Zed", look: "tall" }, place: "a station", beats: Object.fromEntries(ARC.map((b) => [b.kind, "x"])), starts_believing: "a", ends_knowing: "b", ends_with: "c", outfit: "a green pilot suit", opening_line: "off we go" };
  const asked = [];
  const fetcher = async (_u, init) => { const body = JSON.parse(init.body); asked.push(body); return body.tools?.[0]?.name === "plan_season" ? { ok: true, status: 200, json: async () => ({ content: [{ type: "tool_use", input: plan }], usage: {} }) } : { ok: true, status: 200, json: async () => ({ content: [{ type: "tool_use", input: { setting: "a dock", shots: ["one", "two", "three", "four"], sound: "x", caption: "first day aboard", summary: "joined the crew" } }], usage: {} }) }; };
  const hf = fakeHiggsfield(), store = { characters: new Map(), posts: [], meta: { samples: { hayato: { ...openingStory("hayato"), beat: 16 }, sumire: openingStory("sumire") } }, save: async () => {} };
  let story;
  const pipeline = createPipeline({ env: { ...env, DAILY_SCENE_CAP: "999" }, fetcher: hf.fetcher, onChange: (p) => store.posts.unshift(...story.settle(p)) });
  story = createStory({ store, pipeline, env: { ANTHROPIC_API_KEY: "k" }, fetcher });
  const first = await story.tick("hayato");
  assert.equal(first.meta.beat, "season");
  const s = store.meta.samples.hayato, style = STYLES[s.styles[2]];
  assert.ok(style && !["cel90", "ink"].includes(s.styles[2]));
  assert.equal(JSON.parse(asked[0].messages[0].content).kind_of_story, style.story);
  const sent = () => JSON.parse(hf.calls.filter((c) => c.init.method === "POST").at(-1).init.body).prompt;
  assert.ok(sent().includes(style.draw) && sent().includes("green pilot suit"));
  hf.finishAll(); await pipeline.advance(first.id);
  assert.equal(s.beat, 16, "the opening picture is not an episode");
  assert.deepEqual([store.posts[0].season.no, store.posts[0].season.name, store.posts[0].text], [3, style.name, "off we go"]);
  const next = await story.tick("hayato");
  assert.equal(next.meta.beat, "origin");
  assert.ok(sent().includes(style.page.slice(1)) && sent().includes("green pilot suit"));
  assert.equal(story.arcs().hayato.styles[3].genre, style.genre);
});

test("the Originals' second season airs from its own script and never falls back to a stock scene", async () => {
  const { SCRIPT } = await import("./season-two-script.mjs");
  const { openingStory } = await import("./season-one.mjs");
  const hf = fakeHiggsfield(), store = { characters: new Map(), posts: [], meta: { samples: { hayato: openingStory("hayato", "2026-01-01T00:00:00Z"), sumire: openingStory("sumire", "2026-01-01T00:00:00Z") } }, save: async () => {} };
  let story, clock = Date.parse("2026-02-01T00:00:00Z");
  const pipeline = createPipeline({ env: { ...env, DAILY_SCENE_CAP: "999" }, fetcher: hf.fetcher, onChange: (p) => store.posts.unshift(...story.settle(p)) });
  story = createStory({ store, pipeline, env: { ANTHROPIC_API_KEY: "k" }, fetcher: async () => ({ ok: false, status: 400, text: async () => "credit" }), now: () => new Date(clock) });
  for (let i = 0; i < 80; i++) { await story.schedule(); for (let k = 0; k < 4; k++) { hf.finishAll(); await pipeline.advanceAll(); } clock += 60 * 60_000; }
  for (const id of ["hayato", "sumire"]) {
    const mine = store.posts.filter((p) => p.charId === id).reverse(), s = store.meta.samples[id];
    assert.equal(s.beat, 16, `${id} stops at the end of the season while the writer is out`);
    assert.deepEqual(mine.filter((p) => p.beat).map((p) => p.text), ["encounter", "flashback", "setback", "training", "change", "showdown"].map((k) => SCRIPT[id].beats[k].caption));
    assert.deepEqual(mine.filter((p) => !p.beat).map((p) => p.text), SCRIPT[id].side.map((x) => x.caption));
    assert.equal(s.traits.length, 1);
  }
  assert.doesNotMatch(JSON.stringify(SCRIPT.sumire), /hayato|hina|nemuri/i);
});

test("when the art account runs dry the Originals pick up where they were as soon as it is topped up", async () => {
  const { openingStory } = await import("./season-one.mjs");
  const { SCRIPT } = await import("./season-two-script.mjs");
  const store = { characters: new Map(), posts: [], meta: { samples: { hayato: openingStory("hayato", "2026-01-01T00:00:00Z"), sumire: openingStory("sumire", "2026-01-01T00:00:00Z") } }, save: async () => {} };
  let clock = Date.parse("2026-02-01T00:00:00Z"), made = 0;
  const pieces = [];
  const pipeline = { settings: { site: "https://s" }, configured: true, list: () => pieces, busy: () => false, create: async (p) => { made++; const q = { ...p, id: `p${made}`, state: "still" }; pieces.push(q); return q; } };
  const story = createStory({ store, pipeline, env: { CREDIT_PAUSE_MIN: "20" }, now: () => new Date(clock) });
  const end = (state, extra) => pieces.filter((p) => p.state === "still").flatMap((p) => { Object.assign(p, { state, ...extra }); return story.settle(p); });
  await story.schedule();
  assert.equal(end("failed", { error: "still failed: Your credit balance is too low" }).length, 0);
  assert.equal((await story.schedule()).length, 0, "not straight away");
  clock += 21 * 60_000;
  assert.equal((await story.schedule()).length, 2, "but at the next try");
  assert.deepEqual(end("done", { videoUrl: "https://x/i.mp4" }).map((p) => p.text).sort(), [SCRIPT.hayato.beats.encounter.caption, SCRIPT.sumire.beats.encounter.caption].sort());
});
