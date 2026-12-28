// Vanity mint addresses: every coin launched on Yume gets a mint address ending in the same few
// characters (VANITY_SUFFIX, "yume" by default), the way pump.fun's own coins end in "pump".
//
// Finding one means generating ed25519 keys until a public key ends right, which takes minutes, so a
// background worker thread keeps a small pool ready and a launch takes the next one.
//
// A mint's secret key only signs the coin's create transaction; once the coin exists the key controls
// nothing (pump.fun holds the mint authority). Keys waiting in the pool are kept with the store so a
// redeploy does not throw away minutes of grinding. A key handed to a launch that was never sent is
// taken back once its transaction can no longer land.
import { generateKeyPairSync } from "node:crypto";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { readFileSync } from "node:fs";
import bs58 from "bs58";
import { Keypair } from "@solana/web3.js";
import { archived } from "./slate.mjs";

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

/**
 * Every spelling of the suffix that base58 allows. Loose matching accepts either case of each letter
 * (where base58 has both), which makes the search several times faster.
 */
export function suffixVariants(suffix, loose = false) {
  if (!suffix) throw new Error("empty vanity suffix");
  let out = [""];
  for (const ch of suffix) {
    const opts = (loose ? [...new Set([ch, ch.toLowerCase(), ch.toUpperCase()])] : [ch]).filter((x) => ALPHABET.includes(x));
    if (!opts.length) throw new Error(`vanity suffix "${suffix}": "${ch}" is not a base58 character`);
    out = out.flatMap((s) => opts.map((o) => s + o));
  }
  return out;
}

/** A fast test for "this public key's base58 ends with one of these": the last k digits are the key modulo 58^k. */
export function suffixTest(variants) {
  const k = variants[0].length;
  const m = 58 ** k;
  const want = new Set(variants.map((v) => [...v].reduce((n, ch) => n * 58 + ALPHABET.indexOf(ch), 0)));
  return (pub) => {
    let r = 0;
    for (let i = 0; i < pub.length; i++) r = (r * 256 + pub[i]) % m;
    return want.has(r);
  };
}

/** About how many keys it takes to find one, and how long that is at a given rate. */
export const expectedTries = (variants) => 58 ** variants[0].length / variants.length;

const raw = (key, type) => key.export({ format: "der", type }).subarray(-32);

/** One vanity keypair, generated in this thread. Used by the worker and by the grinding script. */
export function grindOne(test, limit = Infinity) {
  for (let i = 0; i < limit; i++) {
    const { publicKey, privateKey } = generateKeyPairSync("ed25519");
    const pub = raw(publicKey, "spki");
    if (test(pub)) return Keypair.fromSecretKey(Buffer.concat([raw(privateKey, "pkcs8"), pub]));
  }
  return null;
}

// Worker thread: grind and post each find back to the main thread, forever.
if (!isMainThread && workerData?.vanity) {
  const test = suffixTest(workerData.variants);
  for (;;) {
    const kp = grindOne(test, 5000);
    if (kp) parentPort.postMessage(bs58.encode(kp.secretKey));
  }
}

const SECRET_NAME = /secret|private|seed|^sk$/i;
/**
 * Every keypair in a list someone pasted or uploaded, as base58 secret keys: comma or line separated base58, or JSON in
 * any usual shape (one 64-number array, a list of them, a list of strings, or objects with a secretKey/privateKey).
 */
export function readKeys(text) {
  const out = new Set();
  const add = (bytes) => { try { out.add(bs58.encode((bytes.length === 32 ? Keypair.fromSeed(Uint8Array.from(bytes)) : Keypair.fromSecretKey(Uint8Array.from(bytes))).secretKey)); return true; } catch { return false; } };
  const word = (t, secret) => {
    const x = t.trim();
    if (/^[[{]/.test(x)) { try { walk(JSON.parse(x), secret); } catch { /* not JSON */ } return; }
    if (/^(0x)?[0-9a-f]{128}$/i.test(x)) return void add(Buffer.from(x.replace(/^0x/i, ""), "hex"));
    let b; try { b = bs58.decode(x); } catch { b = null; }
    // 32 bytes could just as well be an address, so it only counts when its name says it is a secret.
    if (b && (b.length === 64 || (b.length === 32 && secret))) return void add(b);
    if (/^[A-Za-z0-9+/]{86}==$/.test(x)) add(Buffer.from(x, "base64"));
  };
  const walk = (v, secret = false) => {
    if (typeof v === "string") return word(v, secret);
    if (!v || typeof v !== "object") return;
    if (Array.isArray(v) && (v.length === 64 || (v.length === 32 && secret)) && v.every((n) => Number.isInteger(n) && n >= 0 && n < 256)) return void add(v);
    if (Array.isArray(v)) return v.forEach((x) => walk(x, secret));
    for (const [k, x] of Object.entries(v)) walk(x, secret || SECRET_NAME.test(k));
  };
  const all = String(text ?? "").replace(/^\uFEFF/, "").trim();
  let json; try { json = JSON.parse(all); } catch { json = undefined; }
  if (json !== undefined) walk(json);
  else if (/^\[|\n\s*[[{]/.test(all)) all.split("\n").forEach((l) => word(l.replace(/,\s*$/, ""), false));
  else all.split(/[\s,]+/).filter(Boolean).forEach((x) => word(x, false));
  return [...out];
}

/**
 * The pool. `take()` returns a vanity keypair, or a plain one when the pool is empty so a launch never
 * waits. `hold(launchId, kp)` / `release(launchId)` / `settle(launchId)` track keys handed to launches.
 */
export function createVanity({ store, env = process.env, spawn = true, log = console }) {
  const suffix = (env.VANITY_SUFFIX ?? "yume").trim();
  const enabled = suffix.length > 0 && env.VANITY_SUFFIX !== "off";
  const loose = env.VANITY_CASE === "loose";
  const target = Math.max(0, Number(env.VANITY_POOL ?? 3));
  const variants = enabled ? suffixVariants(suffix, loose) : [];
  const test = enabled ? suffixTest(variants) : () => true;
  store.meta.vanity ??= { pool: [], held: {} };
  const v = store.meta.vanity;
  // Keys ground elsewhere (scripts/grind-vanity.mjs) are added through VANITY_KEYS, or a Render secret file called
  // vanity.json. An address that already has a coin must never come back: a second launch on it would fail.
  v.spent ??= [];
  const address = (x) => Keypair.fromSecretKey(bs58.decode(x)).publicKey.toBase58();
  const used = new Set([...v.spent, ...[...(store.characters?.values?.() ?? []), ...archived(store)].map((c) => c.mint).filter(Boolean), ...Object.values(v.held).map(address)]);
  let file = ""; try { file = readFileSync(env.VANITY_FILE ?? "/etc/secrets/vanity.json", "utf8"); } catch { /* no file */ }
  for (const [from, text] of [["VANITY_KEYS", env.VANITY_KEYS], ["vanity.json", file]]) {
    if (!text?.trim()) continue;
    const keys = readKeys(text), right = keys.filter((x) => test(Keypair.fromSecretKey(bs58.decode(x)).publicKey.toBytes())), fresh = right.filter((x) => !used.has(address(x)) && !v.pool.includes(x));
    v.pool.push(...fresh);
    log.log?.(JSON.stringify({ event: "vanity_loaded", from, found: keys.length, rightEnding: right.length, alreadyUsed: right.filter((x) => used.has(address(x))).length, added: fresh.length }));
    if (!keys.length) log.warn?.("vanity_key_invalid");
  }
  // Drop anything that no longer matches (the suffix was changed).
  v.pool = v.pool.filter((s) => { try { return !used.has(address(s)) && test(Keypair.fromSecretKey(bs58.decode(s)).publicKey.toBytes()); } catch { return false; } });

  let worker = null;
  const grind = () => {
    if (!enabled || !spawn || worker || v.pool.length >= target) return;
    worker = new Worker(new URL(import.meta.url), { workerData: { vanity: true, variants } });
    worker.unref();
    worker.on("message", async (secret) => {
      v.pool.push(secret);
      log.log?.(JSON.stringify({ event: "vanity_found", address: Keypair.fromSecretKey(bs58.decode(secret)).publicKey.toBase58(), pool: v.pool.length }));
      await store.save();
      if (v.pool.length >= target) stop();
    });
    worker.on("error", (e) => { log.warn?.("vanity_worker_failed", e?.message); worker = null; });
    worker.on("exit", () => { worker = null; });
  };
  const stop = () => { worker?.terminate(); worker = null; };

  return {
    enabled, suffix, variants, loose, target,
    status: () => ({ enabled, suffix, loose, ready: v.pool.length, target, grinding: !!worker, held: Object.keys(v.held).length, expectedTries: enabled ? Math.round(expectedTries(variants)) : 0 }),
    start: grind,
    stop,
    /** The next vanity keypair, or a plain one if none is ready. */
    take() {
      const s = v.pool.shift();
      grind();
      if (!s) {
        if (enabled) log.warn?.("vanity_pool_empty");
        return { kp: Keypair.generate(), vanity: false };
      }
      return { kp: Keypair.fromSecretKey(bs58.decode(s)), vanity: true };
    },
    /** Remember which key a launch got, so an unsent launch can give it back. */
    hold(launchId, kp) { v.held[launchId] = bs58.encode(kp.secretKey); },
    /** The coin exists: the key is spent. */
    settle(launchId) { if (v.held[launchId]) v.spent = [address(v.held[launchId]), ...v.spent].slice(0, 5000); delete v.held[launchId]; },
    /** The launch was never sent and can no longer land: the key goes back to the front of the pool. */
    release(launchId) {
      const s = v.held[launchId];
      delete v.held[launchId];
      if (s && !v.pool.includes(s)) v.pool.unshift(s);
    },
    held: () => Object.keys(v.held),
  };
}
