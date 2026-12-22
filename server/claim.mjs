// Auto-claim: moves each launched coin's creator fees from its Pump creator vault to the treasury.
//
// Every coin's fees are routed to a Pump fee-sharing config whose only shareholder is the treasury, and that
// route is locked at launch. Distributing the vault is permissionless: anyone can send the instruction and
// pay the network fee, and the SOL can only go to the shareholders. So the server needs no treasury key, only
// a small "cranker" wallet (CLAIM_PAYER_KEY, base58 secret key) that signs and pays the few thousand lamports
// each distribution costs. It never holds or receives the fees.
//
// Every AUTOCLAIM_EVERY_MIN (60) minutes each coin is checked; when its vault holds at least
// AUTOCLAIM_MIN_SOL (0.05) and Pump says it can be distributed, the fees are sent to the treasury.
// AUTOCLAIM=off turns it off.

import { ComputeBudgetProgram, Keypair, LAMPORTS_PER_SOL, PublicKey, TransactionMessage, VersionedTransaction } from "@solana/web3.js";
import { connect } from "./rpc.mjs";
import bs58 from "bs58";
import { createRequire } from "node:module";
const pump = createRequire(import.meta.url)("@pump-fun/pump-sdk");

export function payerFrom(secret) {
  if (!secret) return null;
  try {
    const s = secret.trim();
    const bytes = s.startsWith("[") ? Uint8Array.from(JSON.parse(s)) : bs58.decode(s);
    return Keypair.fromSecretKey(bytes);
  } catch {
    return null;
  }
}

export function createAutoClaim({ store, coins, env = process.env, rpcUrl, conn = rpcUrl ? connect(rpcUrl) : null, sdk, now = () => new Date(), log = console }) {
  const payer = payerFrom(env.CLAIM_PAYER_KEY);
  const off = String(env.AUTOCLAIM ?? "").toLowerCase() === "off";
  const minLamports = Math.round(Math.max(0, Number(env.AUTOCLAIM_MIN_SOL ?? 0.05)) * LAMPORTS_PER_SOL);
  const everyMs = Math.max(5, Number(env.AUTOCLAIM_EVERY_MIN ?? 60)) * 60_000;
  const online = sdk ?? (conn ? new pump.OnlinePumpSdk(conn) : null);
  store.meta.claims ??= [];
  let running = false;
  let lastRun = null;
  let lastError = null;
  let payerSol = null;

  const ready = () => !off && payer && online && conn;
  const reason = () => (off ? "off" : !conn ? "no_rpc" : !payer ? (env.CLAIM_PAYER_KEY ? "bad_payer_key" : "no_payer_key") : null);

  /** Send one coin's distribution. Returns the claim record, or null if there was nothing worth sending. */
  async function claimOne(c) {
    const mint = new PublicKey(c.mint);
    const fee = await online.getMinimumDistributableFee(mint, payer.publicKey, { payer: payer.publicKey });
    const amount = Number(String(fee.distributableFees ?? 0)); // BN, bigint or number
    if (!fee.canDistribute || amount < minLamports) return null;
    const { instructions } = await online.buildDistributeCreatorFeesInstructions(mint, { payer: payer.publicKey });
    const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash("confirmed");
    const msg = new TransactionMessage({
      payerKey: payer.publicKey,
      recentBlockhash: blockhash,
      instructions: [ComputeBudgetProgram.setComputeUnitPrice({ microLamports: Number(env.AUTOCLAIM_PRIORITY_MICROLAMPORTS ?? 20_000) }), ...instructions],
    }).compileToV0Message();
    const tx = new VersionedTransaction(msg);
    tx.sign([payer]);
    const sig = await conn.sendTransaction(tx, { maxRetries: 3 });
    const res = await conn.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight }, "confirmed");
    if (res.value.err) throw new Error(`transaction failed: ${JSON.stringify(res.value.err)}`);
    const rec = { at: now().toISOString(), coin: c.id, ticker: c.ticker, mint: c.mint, sol: amount / LAMPORTS_PER_SOL, sig };
    store.meta.claims = [rec, ...store.meta.claims].slice(0, 50);
    log.log(JSON.stringify({ event: "autoclaim_sent", ...rec }));
    return rec;
  }

  /** Check every coin once. Safe to call by hand; overlapping runs are skipped. */
  async function run() {
    if (!ready() || running) return [];
    running = true;
    const sent = [];
    try {
      payerSol = (await conn.getBalance(payer.publicKey)) / LAMPORTS_PER_SOL;
      if (payerSol < 0.002) {
        lastError = "payer_low";
        log.warn(JSON.stringify({ event: "autoclaim_payer_low", payer: payer.publicKey.toBase58(), sol: payerSol }));
        return [];
      }
      lastError = null;
      for (const c of coins().filter((x) => x.mint)) {
        try {
          const r = await claimOne(c);
          if (r) sent.push(r);
        } catch (e) {
          lastError = `${c.ticker ?? c.id}: ${e instanceof Error ? e.message : e}`.slice(0, 200);
          log.warn(JSON.stringify({ event: "autoclaim_failed", coin: c.id, error: lastError }));
        }
      }
      if (sent.length) await store.save();
    } finally {
      lastRun = now().toISOString();
      running = false;
    }
    return sent;
  }

  function start() {
    if (!ready()) {
      log.log(JSON.stringify({ event: "autoclaim_off", reason: reason() }));
      return;
    }
    log.log(JSON.stringify({ event: "autoclaim_on", payer: payer.publicKey.toBase58(), everyMin: everyMs / 60_000, minSol: minLamports / LAMPORTS_PER_SOL }));
    setTimeout(() => run().catch(() => {}), 60_000).unref?.();
    setInterval(() => run().catch(() => {}), everyMs).unref?.();
  }

  /** What /health shows: on or why not, the payer's address and balance, and the latest claims. */
  const status = () => ({
    on: Boolean(ready()), reason: reason() ?? undefined, payer: payer?.publicKey.toBase58(), payerSol, minSol: minLamports / LAMPORTS_PER_SOL,
    everyMin: everyMs / 60_000, lastRun, lastError, recent: store.meta.claims.slice(0, 5),
  });

  return { run, start, status, claimOne };
}
