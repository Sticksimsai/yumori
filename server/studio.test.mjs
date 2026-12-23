// Yumori Studio tests: offline, with a fake Higgsfield and a fake chain.
import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign as edSign } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import bs58 from "bs58";
import { Keypair, Transaction } from "@solana/web3.js";
import { buildDeposit, createStudio, createStudioStore, depositAmount, exportScene, framePrompt, normaliseShot, setRender, pricing, quote, shotPrompt, USDC_MINT, verifySignature } from "./studio.mjs";

const env = { STUDIO_POLL_MS: "0", HF_API_KEY_ID: "id", HF_API_KEY_SECRET: "secret", TREASURY_WALLET: "FxtU3BwFyRC6qGtTd1nvfdBbUjJ94rDkT2iP25A3R6es" };
const oni = { id: "oni", name: "Oni", look: "a brawler with red horns", keyArtUrl: "https://example.test/cast/oni.jpg" };
const kura = { id: "kurayami", name: "Kurayami", look: "a demon noblewoman", keyArtUrl: "https://cdn.test/kura.png" };
const castLookup = (id) => ({ oni, kurayami: kura })[id];
const base = { prompt: "Oni bows before Kurayami on her candlelit throne", cast: ["oni", "kurayami"], location: "classroom", time: "night", angle: "low", move: "dolly_zoom", lens: "85", duration: 5, resolution: "720p" };

function fakeHf() {
  const calls = [], jobs = new Map();
  const fetcher = async (url, init = {}) => {
    calls.push({ url, init });
    const json = (b) => ({ ok: true, status: 200, json: async () => b });
    if (init.method === "POST") { const id = `job${jobs.size + 1}`; jobs.set(id, { status: "queued", video: /happy-wan|kling-video/.test(url) }); return json({ request_id: id }); }
    const job = jobs.get(url.split("/").at(-2));
    if (job.status !== "completed") return json({ status: job.status });
    return json(job.video ? { status: "completed", video: { url: "https://cdn.test/v.mp4" } } : { status: "completed", images: [{ url: "https://cdn.test/frame.png" }] });
  };
  return { fetcher, calls, finishAll: (st = "completed") => jobs.forEach((j) => j.status === "queued" && (j.status = st)) };
}
function wallet() {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const raw = publicKey.export({ format: "der", type: "spki" }).subarray(-32);
  return { address: bs58.encode(raw), sign: (msg) => bs58.encode(edSign(null, Buffer.from(msg), privateKey)) };
}
async function signedIn(studio) {
  const w = wallet();
  const { message } = studio.nonce(w.address);
  const { token } = await studio.session(w.address, message, w.sign(message));
  return { w, token, me: studio.auth(token) };
}

test("a shot is validated, priced and compiled into film language", () => {
  const s = normaliseShot(base);
  assert.equal(s.lens, "85"); assert.equal(s.style, "cel"); assert.equal(s.aspect, "16:9");
  assert.throws(() => normaliseShot({ prompt: "hi" }), /prompt_too_short|describe/);
  assert.throws(() => normaliseShot({ ...base, lines: [{ speaker: "tsuki", jp: "こんにちは" }] }), /not in this shot/);
  // Defaults: $0.40/s at 720p (x2 at 1080p), $0.35 frame, $0.35 voice: at least 4x cost.
  assert.equal(quote(s, pricing({})), 2_350_000);
  assert.equal(quote(normaliseShot({ ...base, resolution: "1080p", lines: [{ speaker: "oni", jp: "借りは返す。" }] }), pricing({})), 4_700_000);
  assert.equal(quote(s, pricing({ STUDIO_USD_PER_SECOND: "0.5" })), 2_850_000); // configurable upwards
  // ...but never below a 300% markup on cost, whatever is set.
  assert.equal(quote(s, pricing({ STUDIO_USD_PER_SECOND: "0.1", STUDIO_FRAME_USD: "0.01" })), 2_320_000);
  const fp = framePrompt(s, [oni, kura]);
  assert.match(fp, /low angle/); assert.match(fp, /85mm/); assert.match(fp, /classroom/);
  assert.doesNotMatch(fp, /previz render/); // no layout reference without a site URL
  // Preset sets: the render for set, light and angle is the frame's layout reference.
  assert.equal(setRender(s, "https://yumori.studio/"), "https://yumori.studio/studio/sets/classroom-night-low.jpg");
  assert.equal(setRender(normaliseShot({ ...base, time: "dawn", angle: "closeup" }), "https://y.s"), "https://y.s/studio/sets/classroom-day-eye.jpg");
  assert.equal(setRender(normaliseShot({ ...base, location: "custom" }), "https://y.s"), null);
  assert.match(framePrompt(s, [oni, kura], true), /previz render of the set/);
  const air = normaliseShot({ ...base, fog: "dense", haze: "violet", volumetrics: "rays", lighting: "candle", texture: "grain", particles: "embers" });
  assert.match(framePrompt(air, []), /dense fog.*violet haze.*god rays.*candlelight.*embers.*film grain/);
  assert.match(shotPrompt(air, []), /Atmosphere, kept consistent/);
  assert.equal(normaliseShot({ ...base, fog: "lots" }).fog, "none");
  const sp = shotPrompt(normaliseShot({ ...base, lines: [{ speaker: "kurayami", jp: "立ちなさい。", emotion: "cold" }] }), [oni, kura]);
  assert.match(sp, /@Image1 as the first frame/); assert.match(sp, /Kurayami \(@Image3\)/); assert.match(sp, /dolly zoom vertigo/);
  assert.match(sp, /in a cold voice.*「立ちなさい。」/); assert.match(sp, /Lip sync/);
});

test("sign-in needs a valid signature over a fresh message", async () => {
  const db = await createStudioStore({});
  const studio = createStudio({ env, db, castLookup, fetcher: fakeHf().fetcher });
  const w = wallet(), other = wallet();
  const { message } = studio.nonce(w.address);
  assert.equal(verifySignature(w.address, message, w.sign(message)), true);
  await assert.rejects(studio.session(w.address, message, other.sign(message)), /bad_signature/);
  await assert.rejects(studio.session(w.address, message + "x", w.sign(message + "x")), /new sign-in/);
  const { token } = await studio.session(w.address, message, w.sign(message));
  assert.equal(studio.auth(token), w.address);
  await assert.rejects(studio.session(w.address, message, w.sign(message)), /new sign-in/); // nonce is single use
  assert.throws(() => studio.auth("nope"), /sign in again/);
});

test("a shot is charged up front, made frame then video, and refunded if it fails", async () => {
  const hf = fakeHf();
  const db = await createStudioStore({});
  const studio = createStudio({ env, db, castLookup, fetcher: hf.fetcher });
  const { me } = await signedIn(studio);
  await assert.rejects(studio.order(me, base), /top up/);
  await studio.grant(me, 5);
  await assert.rejects(studio.order(me, { ...base, cast: [] }), /character or a reference image/);
  await assert.rejects(studio.order(me, { ...base, cast: [], refs: ["https://evil.example/x.png"] }), /character or a reference image/);
  const shot = await studio.order(me, base);
  assert.equal(shot.state, "frame"); assert.equal(shot.usd, 2.35);
  assert.equal(studio.me(me).usd, 2.65);
  const frame = JSON.parse(hf.calls[0].init.body);
  assert.deepEqual(frame.image_urls, [oni.keyArtUrl, kura.keyArtUrl]);
  hf.finishAll();
  assert.equal((await studio.getShot(me, shot.id)).state, "video");
  const video = JSON.parse(hf.calls.find((c) => c.url.includes("happy-wan")).init.body);
  assert.deepEqual(video.image_urls, ["https://cdn.test/frame.png", oni.keyArtUrl, kura.keyArtUrl]);
  assert.equal(video.duration, 5); assert.equal(video.resolution, "720p");
  hf.finishAll();
  const done = await studio.getShot(me, shot.id);
  assert.equal(done.state, "done"); assert.equal(done.videoUrl, "https://cdn.test/v.mp4");
  // A failed shot gives the money back once.
  const bad = await studio.order(me, base);
  hf.finishAll("failed");
  const f = await studio.getShot(me, bad.id);
  assert.equal(f.state, "failed"); assert.equal(f.refunded, true);
  await studio.getShot(me, bad.id);
  assert.equal(studio.me(me).usd, 2.65);
  // Someone else cannot read the shot.
  const { me: other } = await signedIn(studio);
  await assert.rejects(studio.getShot(other, shot.id), /not_found/);
});

test("deposits credit only USDC that moved from the wallet to the treasury, once", async () => {
  const db = await createStudioStore({});
  let w;
  const tx = (sent, received, mint = USDC_MINT, owner) => ({
    meta: {
      err: null,
      preTokenBalances: [{ mint, owner: owner ?? w, uiTokenAmount: { amount: "50000000" } }, { mint, owner: env.TREASURY_WALLET, uiTokenAmount: { amount: "0" } }],
      postTokenBalances: [{ mint, owner: owner ?? w, uiTokenAmount: { amount: String(50_000_000 - sent) } }, { mint, owner: env.TREASURY_WALLET, uiTokenAmount: { amount: String(received) } }],
    },
  });
  const txs = {};
  const chain = { getTransaction: async (sig) => txs[sig] ?? null, getLatestBlockhash: async () => ({ blockhash: Keypair.generate().publicKey.toBase58(), lastValidBlockHeight: 1 }) };
  const studio = createStudio({ env, db, castLookup, chain, fetcher: fakeHf().fetcher });
  const s = await signedIn(studio); w = s.me;
  const sig = (n) => bs58.encode(Buffer.alloc(64, n));
  txs[sig(1)] = tx(20_000_000, 20_000_000);
  assert.deepEqual(await studio.confirmDeposit(w, sig(1)), { usd: 20, credited: 20 });
  assert.equal((await studio.confirmDeposit(w, sig(1))).already, true);
  assert.equal(studio.me(w).usd, 20);
  txs[sig(2)] = tx(5_000_000, 5_000_000, "So11111111111111111111111111111111111111112");
  await assert.rejects(studio.confirmDeposit(w, sig(2)), /did not send USDC/);
  txs[sig(3)] = tx(5_000_000, 5_000_000, USDC_MINT, Keypair.generate().publicKey.toBase58()); // someone else's transfer
  await assert.rejects(studio.confirmDeposit(w, sig(3)), /did not send USDC/);
  assert.equal(depositAmount({ meta: { err: { x: 1 } } }, { wallet: w, treasury: env.TREASURY_WALLET }), 0);
  // The prepared transfer is a real unsigned transaction paying the treasury's USDC account.
  await assert.rejects(studio.prepareDeposit(w, 1), /deposit between/);
  const { transaction } = await studio.prepareDeposit(w, 25);
  const t = Transaction.from(Buffer.from(transaction, "base64"));
  assert.equal(t.feePayer.toBase58(), w);
  assert.equal(t.instructions.length, 3);
});

test("a scene of finished shots exports to one mp4 with transitions", { timeout: 120_000 }, async () => {
  const ffmpeg = (await import("ffmpeg-static")).default;
  const dir = tmpdir();
  const clip = (name, color, audio) => {
    const f = join(dir, name);
    execFileSync(ffmpeg, ["-y", "-f", "lavfi", "-i", `color=c=${color}:s=640x360:d=1.5:r=24`, ...(audio ? ["-f", "lavfi", "-i", "sine=f=440:d=1.5", "-shortest"] : []), "-pix_fmt", "yuv420p", f], { stdio: "ignore" });
    return f;
  };
  const files = [clip("a.mp4", "red", true), clip("b.mp4", "blue", false), clip("c.mp4", "green", true)];
  const out = join(dir, "scene-test.mp4");
  await exportScene({ files, transitions: ["fade", "cut"], out, ffmpeg });
  assert.ok(existsSync(out) && statSync(out).size > 5000);
  const info = (() => { try { execFileSync(ffmpeg, ["-i", out], { stdio: "pipe" }); } catch (e) { return String(e.stderr); } })();
  const [, m, s] = /Duration: \d+:(\d+):([\d.]+)/.exec(info);
  const dur = Number(m) * 60 + Number(s);
  assert.ok(dur > 3.9 && dur < 4.4, `duration ${dur}`); // 4.5s minus a 0.4s fade and a tiny cut
  assert.match(info, /Audio/);
});

test("shots take a shot size, a narrator and reference images", async () => {
  const { normaliseShot, shotPrompt, framePrompt, quote, pricing } = await import("./studio.mjs");
  const s = normaliseShot({ prompt: "a fighter leaps across rooftops", framing: "ecu", narrator: { voice: "storyteller", text: "その夜、彼は走った。" }, refs: ["ref:not-a-uuid", "https://evil.example/x.jpg"] });
  assert.equal(s.framing, "ecu");
  assert.equal(s.narrator.voice, "storyteller");
  assert.match(shotPrompt(s, []), /extreme close-up/);
  assert.match(shotPrompt(s, []), /Narration: voice-over by an old storyteller/);
  assert.match(framePrompt(s, []), /extreme close-up/);
  const plain = normaliseShot({ prompt: "a fighter leaps across rooftops" });
  assert.equal(plain.narrator, null);
  assert.ok(quote(s, pricing({})) > quote(plain, pricing({})));
  assert.equal(normaliseShot({ prompt: "a fighter leaps", narrator: { voice: "nope", text: "hi" } }).narrator, null);
});

test("holders at the snapshot can claim free credit once, and only while still holding", async () => {
  const db = await createStudioStore({});
  const mint = Keypair.generate().publicKey.toBase58();
  const a = wallet().address, b = wallet().address, late = wallet().address;
  const balances = { [a]: 2_000_000, [b]: 10 };
  const acc = (owner, amt) => ({ account: { data: { parsed: { info: { owner, tokenAmount: { uiAmount: amt } } } } } });
  const chain = {
    getParsedProgramAccounts: async () => Object.entries(balances).map(([o, v]) => acc(o, v)),
    getParsedTokenAccountsByOwner: async (owner) => ({ value: [acc(owner.toBase58(), balances[owner.toBase58()] ?? 0)] }),
  };
  const henv = { ...env, STUDIO_HOLDER_MINTS: mint, STUDIO_HOLDER_BUDGET_USD: "100" };
  const studio = createStudio({ env: henv, db, castLookup, fetcher: fakeHf().fetcher, chain });
  assert.equal(studio.me(a).holder.on, true);
  const r = await studio.claimHolder(a);
  assert.equal(r.credited, 5); assert.equal(studio.me(a).usd, 5); assert.equal(studio.me(a).holder.claimed, true);
  await assert.rejects(studio.claimHolder(a), /already claimed/);
  await assert.rejects(studio.claimHolder(b), /wasn.t holding/);              // below the minimum at the snapshot
  balances[late] = 5_000_000;                                            // bought (or was sent tokens) after the snapshot
  await assert.rejects(studio.claimHolder(late), /wasn.t holding/);
  // In a fresh snapshot (late now holds 5M), but sold everything before claiming.
  const s2 = createStudio({ env: { ...henv, STUDIO_HOLDER_SNAPSHOT: "round-2" }, db: await createStudioStore({}), castLookup, fetcher: fakeHf().fetcher, chain });
  const sold = s2.claimHolder(late).catch((e) => e);  // takes the snapshot while late still holds
  await sold.then((x) => assert.equal(x.credited, 5));
  balances[a] = 0;
  await assert.rejects(s2.claimHolder(a), /hold at least/);              // in the snapshot, but sold since
  // Off when no coins are configured.
  const off = createStudio({ env, db: await createStudioStore({}), castLookup, fetcher: fakeHf().fetcher, chain });
  assert.equal(off.me(a).holder.on, false);
});

test("failReason gives a readable reason", async () => {
  const { failReason } = await import("./studio.mjs");
  assert.equal(failReason("frame nsfw").code, "content");
  assert.equal(failReason("HTTP 429 rate limited").code, "capacity");
  assert.equal(failReason("timed out").code, "timeout");
  assert.equal(failReason("weird").code, "service");
  assert.equal(failReason("frame failed: Your credit balance is too low to complete this request. Please top up your balance and try again.").code, "paused");
});

// ── Money and queue safety ──
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
test("the same deposit or holder claim sent many times at once is credited once", async () => {
  const db = await createStudioStore({}), mint = Keypair.generate().publicKey.toBase58();
  let w;
  const bal = (a, b) => ({ mint: USDC_MINT, owner: a, uiTokenAmount: { amount: String(b) } });
  const acc = (o) => ({ account: { data: { parsed: { info: { owner: o, tokenAmount: { uiAmount: 5e6 } } } } } });
  const chain = {
    getTransaction: async () => { await sleep(10); return { meta: { err: null, preTokenBalances: [bal(w, 50e6), bal(env.TREASURY_WALLET, 0)], postTokenBalances: [bal(w, 40e6), bal(env.TREASURY_WALLET, 10e6)] } }; },
    getParsedProgramAccounts: async () => [acc(w)],
    getParsedTokenAccountsByOwner: async () => { await sleep(10); return { value: [acc(w)] }; },
  };
  const studio = createStudio({ env: { ...env, STUDIO_HOLDER_MINTS: mint }, db, castLookup, chain, fetcher: fakeHf().fetcher });
  w = (await signedIn(studio)).me;
  const sig = bs58.encode(Buffer.alloc(64, 7));
  const out = await Promise.all(Array.from({ length: 8 }, () => studio.confirmDeposit(w, sig)));
  assert.equal(studio.me(w).usd, 10);
  assert.equal(out.filter((x) => x.credited === 10).length, 1);
  const claims = await Promise.allSettled(Array.from({ length: 8 }, () => studio.claimHolder(w)));
  assert.equal(claims.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal(studio.me(w).usd, 15);
});

test("a top-up that was sent but never confirmed is found and credited", async () => {
  const db = await createStudioStore({}), sig = bs58.encode(Buffer.alloc(64, 9));
  let w, landed = false;
  const bal = (a, b) => ({ mint: USDC_MINT, owner: a, uiTokenAmount: { amount: String(b) } });
  const chain = {
    getLatestBlockhash: async () => ({ blockhash: Keypair.generate().publicKey.toBase58(), lastValidBlockHeight: 1 }),
    getParsedTokenAccountsByOwner: async () => ({ value: [{ account: { data: { parsed: { info: { tokenAmount: { uiAmount: 30 } } } } } }] }),
    getSignaturesForAddress: async () => (landed ? [{ signature: sig, err: null, blockTime: Date.now() / 1000 }] : []),
    getTransaction: async () => ({ meta: { err: null, preTokenBalances: [bal(w, 30e6), bal(env.TREASURY_WALLET, 0)], postTokenBalances: [bal(w, 5e6), bal(env.TREASURY_WALLET, 25e6)] } }),
  };
  const studio = createStudio({ env, db, castLookup, chain, fetcher: fakeHf().fetcher });
  w = (await signedIn(studio)).me;
  await assert.rejects(studio.prepareDeposit(w, 50), /has \$30\.00 in USDC/);
  await studio.prepareDeposit(w, 25);
  landed = true; // the page was closed here
  await studio.advanceAll();
  assert.equal(studio.me(w).usd, 25);
  assert.equal((await studio.confirmDeposit(w, sig)).already, true);
  assert.equal(studio.me(w).usd, 25);
});

test("shots beyond the limit wait in line, start in order and can be cancelled", async () => {
  const hf = fakeHf(), db = await createStudioStore({});
  const studio = createStudio({ env: { ...env, STUDIO_MAX_ACTIVE: "2" }, db, castLookup, fetcher: hf.fetcher });
  const { me } = await signedIn(studio);
  await studio.grant(me, 20);
  const shots = [];
  for (let i = 0; i < 4; i++) shots.push(await studio.order(me, base));
  assert.deepEqual(shots.map((s) => Boolean(s.queued)), [false, false, true, true]);
  assert.equal(studio.me(me).usd, 10.6);
  const c = await studio.cancel(me, shots[3].id);
  assert.equal(c.reason.code, "canceled"); assert.equal(studio.me(me).usd, 12.95);
  await assert.rejects(studio.cancel(me, shots[0].id), /already started/);
  // Asking from many places at once orders each video once.
  hf.finishAll();
  await Promise.all([studio.advanceAll(), ...Array.from({ length: 6 }, () => studio.getShot(me, shots[0].id))]);
  assert.equal(hf.calls.filter((x) => x.init.method === "POST" && x.url.includes("happy-wan")).length, 2);
  hf.finishAll(); await sleep(2); await studio.advanceAll();
  assert.equal(studio.me(me).shots.find((s) => s.id === shots[2].id).queued, undefined); // its turn came
});

test("a busy service is tried again; an empty account stops orders before anyone is charged", async () => {
  const hf = fakeHf(), db = await createStudioStore({});
  let mode = "busy", t = Date.now();
  const fetcher = async (u, i = {}) => (i.method === "POST" && mode !== "ok" ? { ok: false, status: mode === "busy" ? 429 : 400, json: async () => ({ error: mode === "busy" ? "slow down" : "Your credit balance is too low. Please top up your balance." }) } : hf.fetcher(u, i));
  const studio = createStudio({ env, db, castLookup, fetcher, now: () => new Date(t) });
  const { me } = await signedIn(studio);
  await studio.grant(me, 20);
  const s = await studio.order(me, base);
  assert.equal(s.queued, true); assert.equal(studio.me(me).usd, 17.65);
  mode = "ok"; t += 20_000; await studio.advanceAll();
  assert.equal(studio.me(me).shots[0].queued, undefined);
  mode = "empty";
  const f = await studio.order(me, base);
  assert.equal(f.state, "failed"); assert.equal(f.reason.code, "paused"); assert.equal(studio.me(me).usd, 17.65);
  await assert.rejects(studio.order(me, base), /Nothing was charged/);
  assert.equal(studio.config([]).live, false);
  t += 11 * 60_000; mode = "ok";
  assert.equal((await studio.order(me, base)).state, "frame");
});

test("1080p shots use the long-form engine and may run 30 seconds", async () => {
  const hf = fakeHf(), db = await createStudioStore({});
  const studio = createStudio({ env, db, castLookup, fetcher: hf.fetcher });
  const { me } = await signedIn(studio);
  await studio.grant(me, 50);
  assert.equal(normaliseShot({ ...base, duration: 30 }).duration, 15); // long takes are 1080p only
  const s = await studio.order(me, { ...base, resolution: "1080p", duration: 30 });
  assert.equal(s.usd, 24.35);
  hf.finishAll(); await studio.getShot(me, s.id);
  const v = JSON.parse(hf.calls.filter((c) => c.init.method === "POST").at(-1).init.body);
  assert.equal(v.duration, 30); assert.equal(v.image_url, "https://cdn.test/frame.png"); assert.match(v.prompt, /Animate this image/); assert.doesNotMatch(v.prompt, /@Image/);
});

test("a copy of the service that was replaced saves nothing", async () => {
  const rows = new Map(); let newest = true;
  const pool = { query: async (q, a = []) => { if (/^INSERT INTO yumori_state/.test(q)) rows.set(a[0], a[1]); return { rows: /^SELECT value/.test(q) && rows.has(a[0]) ? [{ value: JSON.parse(rows.get(a[0])) }] : [] }; } };
  const db = await createStudioStore({}, pool, async () => newest);
  db.data.accounts.x = { micro: 1 }; await db.save();
  newest = false; db.data.accounts.x.micro = 2; await db.save();
  assert.equal(JSON.parse(rows.get("studio")).accounts.x.micro, 1);
});
