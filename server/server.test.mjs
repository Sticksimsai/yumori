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
import { checkLaunchState, confirmLaunch, loadLaunchConfig, parseCharacter, prepareLaunch } from "./launch.mjs";
import { createPreviews } from "./preview.mjs";
import { openingStory, SAMPLE_STORIES } from "./stories.mjs";

const pump = createRequire(import.meta.url)("@pump-fun/pump-sdk");
const env = { HF_API_KEY_ID: "id", HF_API_KEY_SECRET: "secret", PUBLIC_SITE_URL: "https://example.test", DAILY_SCENE_CAP: "2" };
const beats = ["wide shot of the ship", "close-up of her eyes", "her hand on the lever", "the ship hits the storm"];

function fakeHiggsfield() {
  const calls = [];
  const jobs = new Map();
  const fetcher = async (url, init = {}) => {
    calls.push({ url, init });
    const json = (body) => ({ ok: true, status: 200, json: async () => body });
    if (init.method === "POST") {
      const id = `job${jobs.size + 1}`;
      jobs.set(id, { status: "queued", video: url.includes("happy-wan") });
      return json({ request_id: id, status: "queued" });
    }
    const id = url.split("/").at(-2);
    const job = jobs.get(id);
    if (job.status !== "completed") return json({ status: job.status });
    return json(job.video ? { status: "completed", video: { url: `https://cdn.test/${id}.mp4` } } : { status: "completed", images: [{ url: `https://cdn.test/${id}.png` }] });
  };
  return { fetcher, calls, finish: (id, status = "completed") => (jobs.get(id).status = status) };
}

test("a scene runs manga page then anime, with references in order", async () => {
  const hf = fakeHiggsfield();
  const p = createPipeline({ env, fetcher: hf.fetcher });
  const scene = await p.create({ cast: ["arashi", "kitsune"], beats });
  assert.equal(scene.state, "manga");
  assert.equal(hf.calls[0].init.headers.Authorization, "Key id:secret");
  assert.equal(hf.calls[0].init.headers["Idempotency-Key"], `${scene.id}-manga`);
  assert.equal((await p.advance(scene.id)).state, "manga");
  hf.finish("job1");
  assert.equal((await p.advance(scene.id)).state, "video");
  const body = JSON.parse(hf.calls.find((c) => c.url.endsWith("/alibaba/happy-wan/reference-to-video")).init.body);
  assert.deepEqual(body.image_urls, ["https://cdn.test/job1.png", "https://example.test/cast/arashi.jpg", "https://example.test/cast/kitsune.jpg"]);
  assert.equal(body.mode, "omni_reference");
  assert.equal(body.resolution, "1080p");
  assert.match(body.prompt, /@Image2 for Arashi/);
  assert.match(body.prompt, /@Image3 for Kitsune/);
  hf.finish("job2");
  const done = await p.advance(scene.id);
  assert.equal(done.state, "done");
  assert.equal(done.videoUrl, "https://cdn.test/job2.mp4");
});

test("a new character gets key art first, and it becomes the scene reference", async () => {
  const hf = fakeHiggsfield();
  const changes = [];
  const p = createPipeline({ env, fetcher: hf.fetcher, onChange: (s) => changes.push(s.state) });
  const story = openingStory({ id: "mika", name: "Mika", look: "a tall archer in a green cloak with a silver bow", world: "Glass Forest", bio: "I never miss twice." });
  const scene = await p.create({ cast: story.cast, beats: story.beats, sound: story.sound, meta: { caption: story.caption } });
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
  await assert.rejects(p.create({ cast: ["arashi", "arashi"], beats }), /bad_cast/);
  await assert.rejects(p.create({ cast: ["arashi"], beats: ["only one"] }), /beats/);
  assert.equal(hf.calls.length, 0);
  const s = await p.create({ cast: ["oni"], beats });
  await p.create({ cast: ["tsuki"], beats });
  await assert.rejects(p.create({ cast: ["kujira"], beats }), /daily_cap/);
  hf.finish("job1", "nsfw");
  assert.equal((await p.advance(s.id)).state, "failed");
  assert.equal(hf.calls.filter((c) => c.init.method === "POST").length, 2);
  await assert.rejects(createPipeline({ env: {}, fetcher: hf.fetcher }).create({ cast: ["arashi"], beats }), /not_configured/);
});

test("every sample story is a valid brief", async () => {
  for (const story of SAMPLE_STORIES) {
    const p = createPipeline({ env: { ...env, DAILY_SCENE_CAP: "99" }, fetcher: fakeHiggsfield().fetcher });
    assert.equal((await p.create({ cast: story.cast, beats: story.beats, sound: story.sound })).state, "manga");
  }
});

// ---- launch ----
const key = () => Keypair.generate().publicKey;
const cfg = { rpcUrl: "x", quoteMint: key().toBase58(), treasury: key().toBase58(), apiOrigin: "https://api.example.test" };
const draft = { name: "Mika", ticker: "$mika", kanji: "弓", world: "Glass Forest", bio: "I never miss twice. Ask the last one.", look: "a tall archer in a green cloak with a silver bow and a scar over one eye" };
const memStore = () => ({ characters: new Map(), launches: new Map(), posts: [], meta: {}, save: async () => {} });

function fakeChain({ curve = null, sharing = null, simulate = null } = {}) {
  return {
    quoteTokenProgram: async () => TOKEN_PROGRAM_ID,
    blockhash: async () => key().toBase58(),
    simulate: async () => simulate,
    curve: async () => curve,
    sharing: async () => sharing,
  };
}

test("launch config needs the CA, the treasury, an RPC and the API URL", () => {
  assert.deepEqual(loadLaunchConfig({}).missing, ["YUMORI_MINT", "TREASURY_WALLET", "SOLANA_RPC_URL", "PUBLIC_API_URL"]);
  const ok = loadLaunchConfig({ YUMORI_MINT: cfg.quoteMint, TREASURY_WALLET: cfg.treasury, HELIUS_API_KEY: "k", PUBLIC_API_URL: "https://api.example.test/" });
  assert.equal(ok.config.apiOrigin, "https://api.example.test");
});

test("character input is cleaned and validated", () => {
  const c = parseCharacter(draft);
  assert.equal(c.ticker, "MIKA");
  assert.throws(() => parseCharacter({ ...draft, ticker: "TOO LONG TICKER" }), /invalid_character/);
  assert.throws(() => parseCharacter({ ...draft, look: "short" }), /invalid_character/);
});

test("prepare builds a create paired with $YUMORI at 1% and a fee route to the treasury", async () => {
  const store = memStore();
  const owner = key();
  const out = await prepareLaunch({ store, cfg, chain: fakeChain(), input: { ...draft, owner: owner.toBase58() }, reserved: ["arashi"] });
  assert.deepEqual(out.steps, ["create", "route"]);
  const [create, route] = out.transactions.map((t) => VersionedTransaction.deserialize(Buffer.from(t, "base64")));
  const keys = (tx) => tx.message.staticAccountKeys.map((k) => k.toBase58());
  assert.equal(keys(create)[0], owner.toBase58()); // the creator pays
  assert.ok(keys(create).includes(out.mint));
  assert.ok(keys(create).includes(cfg.quoteMint)); // paired with $YUMORI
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
  const curve = { quoteMint: new PublicKey(cfg.quoteMint), creatorFeeBps: new BN(100), creator: pump.feeSharingConfigPda(mint), isHolderReward: false };
  const locked = { shareholders: [{ address: new PublicKey(cfg.treasury), shareBps: 10_000 }], version: 2, adminRevoked: true };

  assert.equal((await confirmLaunch({ store, cfg, chain: fakeChain(), launchId: out.launchId })).launched, false);
  const noRoute = await confirmLaunch({ store, cfg, chain: fakeChain({ curve }), launchId: out.launchId });
  assert.deepEqual(noRoute.problems, ["fee_route_not_set"]);
  assert.equal(store.characters.size, 0);

  const check = (over) => checkLaunchState({ curve, sharing: locked, mint, quoteMint: cfg.quoteMint, treasury: cfg.treasury, editable: false, ...over });
  assert.equal(check({}).ok, true);
  assert.deepEqual(check({ curve: { ...curve, quoteMint: key() } }).problems, ["not_paired_with_yumori"]);
  assert.deepEqual(check({ curve: { ...curve, creatorFeeBps: new BN(50) } }).problems, ["creator_fee_not_1pct"]);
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
  await p.create({ look, visitor: "b" });
  await assert.rejects(p.create({ look, visitor: "c" }), /daily_cap/);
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
