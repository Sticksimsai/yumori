// Character coin launch on pump.fun, preset by Yumori:
//   - a plain SOL coin (no custom pair),
//   - an optional dev buy by the creator in the same transaction as the create,
//   - every creator fee routed to the Yumori treasury wallet and locked there.
//     The treasury pays Higgsfield for the scenes. On SOL coins pump.fun sets
//     the creator fee rate itself; the route sends all of it to the treasury.
//
// The creator only describes the character and signs. The server builds the
// transactions (the new mint co-signs the create), simulates the create before
// handing it out, and after the creator sends them reads the coin back from the
// chain. Nothing goes live unless the coin is SOL-quoted and the locked split
// sends 100% of creator fees to the treasury. The server holds no keys that can
// move anyone's funds.

import { sentences } from "./bios.mjs";
import { createRequire } from "node:module";
import { randomBytes } from "node:crypto";
import { ComputeBudgetProgram, Keypair, PublicKey, TransactionMessage, VersionedTransaction } from "@solana/web3.js";
import { connect } from "./rpc.mjs";
import BN from "bn.js";
import { NATIVE_MINT } from "@solana/spl-token";

// The SDK's ESM build trips over a CommonJS dependency under Node ESM; its CJS build is fine.
const pump = createRequire(import.meta.url)("@pump-fun/pump-sdk");

export const PRESET = { treasuryShareBps: 10_000, maxDevBuySol: 10 };
const LAMPORTS = 1_000_000_000;
const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const TINTS = ["#6fb6e6", "#f2b84b", "#f0625a", "#c2f433", "#efeeea", "#b79cff"];

export class LaunchError extends Error {
  constructor(code, status = 409, detail) {
    super(detail ? `${code}: ${detail}` : code);
    this.code = code;
    this.status = status;
    this.detail = detail;
  }
}

/** Launches are live only when every one of these is set. Returns { config } or { missing: [...] }. */
export function loadLaunchConfig(env = process.env) {
  const rpcUrl = env.SOLANA_RPC_URL || (env.HELIUS_API_KEY ? `https://mainnet.helius-rpc.com/?api-key=${env.HELIUS_API_KEY}` : "");
  const missing = [];
  if (!BASE58.test(env.TREASURY_WALLET ?? "")) missing.push("TREASURY_WALLET");
  if (!rpcUrl) missing.push("SOLANA_RPC_URL");
  if (!/^https:\/\//.test(env.PUBLIC_API_URL ?? "")) missing.push("PUBLIC_API_URL");
  if (missing.length) return { missing };
  return { config: { rpcUrl, treasury: env.TREASURY_WALLET, apiOrigin: env.PUBLIC_API_URL.replace(/\/$/, ""), siteOrigin: (env.PUBLIC_SITE_URL || "https://yumori.studio").replace(/\/$/, "") } };
}

/** Everything the chain must show for a launch to count. Pure, so it is easy to test. */
export function checkLaunchState({ curve, sharing, mint, treasury, editable }) {
  if (!curve) return { ok: false, problems: ["coin_not_found"], stage: "missing" };
  const problems = [];
  if (curve.quoteMint && !pump.isSolLikeQuoteMint(curve.quoteMint)) problems.push("not_a_sol_coin");
  if (curve.isHolderReward) problems.push("holder_reward_coin");
  if (!sharing) return { ok: false, problems: [...problems, "fee_route_not_set"], stage: "created" };
  if (!pump.feeSharingConfigPda(mint).equals(curve.creator)) problems.push("fees_not_routed_to_split");
  const shares = new Map(sharing.shareholders.map((s) => [s.address.toBase58(), s.shareBps]));
  const preset = shares.size === 1 && shares.get(treasury) === PRESET.treasuryShareBps;
  if (!preset) problems.push("fees_not_all_to_treasury");
  if (editable) problems.push("fee_route_not_locked");
  return { ok: problems.length === 0, problems, stage: !preset || editable ? "created" : "configured" };
}

export function chainReader(cfg) {
  const conn = connect(cfg.rpcUrl);
  const online = new pump.OnlinePumpSdk(conn);
  return {
    global: () => online.fetchGlobal(),
    feeConfig: () => online.fetchFeeConfig().catch(() => null),
    curve: async (mint) => {
      const info = await conn.getAccountInfo(pump.bondingCurvePda(mint));
      return info ? pump.PUMP_SDK.decodeBondingCurve(info) : null;
    },
    sharing: async (mint) => {
      const info = await conn.getAccountInfo(pump.feeSharingConfigPda(mint));
      return info ? pump.PUMP_SDK.decodeSharingConfig(info) : null;
    },
    blockhash: async () => (await conn.getLatestBlockhash("confirmed")).blockhash,
    simulate: async (tx) => {
      const r = await conn.simulateTransaction(tx, { sigVerify: false, replaceRecentBlockhash: true, commitment: "confirmed" });
      return r.value.err ? `${JSON.stringify(r.value.err)} ${(r.value.logs ?? []).slice(-6).join(" | ")}`.slice(0, 600) : null;
    },
  };
}

const v0 = (payer, blockhash, ixs) =>
  new VersionedTransaction(new TransactionMessage({ payerKey: payer, recentBlockhash: blockhash, instructions: ixs }).compileToV0Message());
const b64 = (tx) => Buffer.from(tx.serialize()).toString("base64");
const budget = (units) => [ComputeBudgetProgram.setComputeUnitLimit({ units }), ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 150_000 })];

/** Route all of the coin's creator fees to the treasury and lock it. One configuration only. */
export async function routeFeesIxs(owner, mint, treasury) {
  return [
    // pump.fun refuses the fee route until any creator fees already on the curve are swept.
    await pump.PUMP_SDK.sweepCreatorFeeInstruction({ payer: owner, mint, creator: owner, quoteMint: NATIVE_MINT }),
    await pump.PUMP_SDK.createFeeSharingConfig({ creator: owner, mint, pool: null }),
    await pump.PUMP_SDK.updateFeeShares({
      authority: owner,
      mint,
      currentShareholders: [owner],
      bondingCurveComplete: false,
      newShareholders: [{ address: treasury, shareBps: PRESET.treasuryShareBps }],
    }),
  ];
}

/** Optional dev buy in SOL: 0 (none) up to PRESET.maxDevBuySol. Returns lamports as a BN. */
export function parseDevBuy(v) {
  if (v === undefined || v === null || v === "" || Number(v) === 0) return new BN(0);
  const sol = Number(v);
  if (!Number.isFinite(sol) || sol < 0.001 || sol > PRESET.maxDevBuySol) throw new LaunchError("invalid_dev_buy", 400, `dev buy must be between 0.001 and ${PRESET.maxDevBuySol} SOL`);
  return new BN(Math.round(sol * LAMPORTS));
}

const clean = (s, max) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** Validate what the creator typed. Throws LaunchError("invalid_character") with the first problem. */
export function parseCharacter(input = {}) {
  const name = clean(input.name, 32);
  const look = clean(input.look, 400);
  const c = {
    name,
    ticker: clean(input.ticker, 11).replace(/^\$/, "").toUpperCase(),
    // Only a name and a ticker are asked for; the rest has a sensible default.
    kanji: [...clean(input.kanji, 4)].slice(0, 2).join("") || [...name].slice(0, 1).join("").toUpperCase(),
    world: clean(input.world, 40) || "Dream Forest",
    bio: clean(input.bio, 240) || sentences(look, 240),
    look,
    direction: ["painted", "adventure", "night"].includes(input.direction) ? input.direction : "adventure",
  };
  const bad = (why) => { throw new LaunchError("invalid_character", 400, why); };
  if (c.name.length < 2) bad("name must be at least 2 characters");
  if (!/^[A-Z0-9]{2,10}$/.test(c.ticker)) bad("ticker must be 2 to 10 letters or digits");
  if (c.look.length < 20) bad("describe the look in a bit more detail");
  return c;
}

function slug(name, taken) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 20) || "character";
  let id = base;
  for (let n = 2; taken(id); n++) id = `${base}${n}`;
  return id;
}

const nameBase = (id) => id.replace(/\d+$/, "");
const handleTaken = (store, id, reserved = []) => reserved.includes(id) || store.characters.has(id) || Object.hasOwn(store.meta?.aliases ?? {}, id);

/**
 * Step 1. Build the transactions for the creator's wallet to sign.
 * With `launchId`, resume a launch whose coin exists but whose fee route was never sent.
 */
export async function prepareLaunch({ store, cfg, chain, input, keyArt, reserved = [], vanity, team = null, now = () => new Date() }) {
  if (!BASE58.test(input?.owner ?? "")) throw new LaunchError("wallet_required", 400);
  const owner = new PublicKey(input.owner);
  const treasury = new PublicKey(cfg.treasury);
  const blockhash = await chain.blockhash().catch((e) => {
    console.error("solana_unavailable", e instanceof Error ? e.message : e);
    throw new LaunchError("solana_unavailable", 503, "Can't reach Solana right now. Nothing was sent or charged. Try again in a minute.");
  });

  if (input.launchId) {
    const l = store.launches.get(input.launchId);
    if (!l || l.owner !== input.owner || l.state !== "pending") throw new LaunchError("launch_not_found", 404);
    const mint = new PublicKey(l.mint);
    const curve = await chain.curve(mint);
    if (!curve) throw new LaunchError("coin_not_found", 409, "the create transaction has not landed; start again");
    if (await chain.sharing(mint)) throw new LaunchError("launch_needs_confirm", 409, "the fee route is already set; confirm the launch");
    if (!curve.creator.equals(owner)) throw new LaunchError("launch_needs_review", 409, "coin creator is not this wallet");
    const route = v0(owner, blockhash, [...budget(300_000), ...(await routeFeesIxs(owner, mint, treasury))]);
    const err = await chain.simulate(route);
    if (err) throw new LaunchError("fee_route_simulation_failed", 409, err);
    return { launchId: l.id, mint: l.mint, steps: ["route"], transactions: [b64(route)] };
  }

  // `keyArt` is the preview the creator chose. It comes from our own records, never from the request.
  const character = parseCharacter(keyArt ? { ...input, look: keyArt.look, direction: keyArt.direction } : input);
  if (keyArt) character.keyArtUrl = keyArt.url;
  const since = now().getTime() - 10 * 60_000;
  const recent = [...store.launches.values()].filter((l) => l.owner === input.owner && Date.parse(l.createdAt) > since);
  if (team !== input.owner && recent.length >= 3) throw new LaunchError("slow_down", 429, "too many launch attempts; wait a few minutes");

  // A name is held by a launch that is still under way, but not by an attempt that never made a coin: the same
  // creator trying again, or one old enough that its transaction can no longer land.
  const held = new Set();
  for (const l of store.launches.values()) {
    if (l.state !== "pending") continue;
    if (l.owner !== input.owner && now().getTime() - Date.parse(l.createdAt) < 5 * 60_000) { held.add(l.character.id); continue; }
    if (nameBase(l.character.id) !== nameBase(slug(character.name, () => false))) { held.add(l.character.id); continue; }
    if (await chain.curve(new PublicKey(l.mint))) held.add(l.character.id);
  }
  const taken = (id) => handleTaken(store, id, reserved) || held.has(id);
  // Short id: it ends up inside the token URI, and the create + dev buy must fit in one transaction.
  const id = randomBytes(8).toString("base64url");
  // A vanity mint (ending in the site's suffix) when one is ready, else a plain one.
  const mintKp = vanity ? vanity.take().kp : Keypair.generate();
  character.id = slug(character.name, taken);
  character.tint = TINTS[store.characters.size % TINTS.length];
  // The coin's website is fixed here, at creation: always this character's own page, never a link from the request.
  character.page = `${cfg.siteOrigin ?? "https://yumori.studio"}/c/${character.id}`;

  const devBuy = parseDevBuy(input.devBuySol);
  const meta = { mint: mintKp.publicKey, name: character.name, symbol: character.ticker, uri: `${cfg.apiOrigin}/m/${id}.json`, creator: owner, user: owner, mayhemMode: false };
  let createIxs;
  if (devBuy.isZero()) {
    createIxs = [await pump.PUMP_SDK.createV2Instruction(meta)];
  } else {
    const [global, feeConfig] = await Promise.all([chain.global(), chain.feeConfig()]);
    const amount = pump.getBuyTokenAmountFromSolAmount({ global, feeConfig, mintSupply: null, bondingCurve: null, amount: devBuy, quoteMint: NATIVE_MINT });
    // solAmount is the most the creator can be charged: the dev buy plus 1% headroom for rounding.
    createIxs = await pump.PUMP_SDK.createV2AndBuyInstructions({ ...meta, global, amount, solAmount: devBuy.muln(101).divn(100) });
  }
  // A create with a dev buy carries no compute-budget instructions: the default limit (200k per instruction)
  // covers it, and without them the transaction fits Solana's 1232-byte limit even with the longest name.
  // Wallets add their own priority fee to a transaction that sets none.
  const create = v0(owner, blockhash, [...(devBuy.isZero() ? budget(300_000) : []), ...createIxs]);
  // Never hand out a create that would fail on chain.
  const err = await chain.simulate(create);
  if (err) throw new LaunchError("launch_simulation_failed", 409, err);
  create.sign([mintKp]); // the mint's secret signs this create and nothing else

  const route = v0(owner, blockhash, [...budget(300_000), ...(await routeFeesIxs(owner, mintKp.publicKey, treasury))]);
  store.launches.set(id, { id, owner: input.owner, mint: mintKp.publicKey.toBase58(), state: "pending", character, devBuyLamports: devBuy.toString(), createdAt: now().toISOString() });
  vanity?.hold(id, mintKp);
  await store.save();
  return { launchId: id, mint: mintKp.publicKey.toBase58(), steps: ["create", "route"], transactions: [b64(create), b64(route)] };
}

/** Step 2. Read the coin back from the chain; only an exact match to the preset makes the character live. */
export async function confirmLaunch({ store, cfg, chain, launchId, vanity, now = () => new Date() }) {
  const l = store.launches.get(launchId);
  if (!l) throw new LaunchError("launch_not_found", 404);
  if (l.state === "live") return { launched: true, id: l.character.id, mint: l.mint };
  const mint = new PublicKey(l.mint);
  const curve = await chain.curve(mint);
  const sharing = curve ? await chain.sharing(mint) : null;
  const check = checkLaunchState({
    curve, sharing, mint, treasury: cfg.treasury,
    editable: sharing ? pump.isSharingConfigEditable({ sharingConfig: sharing }) : true,
  });
  if (curve) vanity?.settle(l.id); // the coin exists, so its mint key is spent
  if (!check.ok) return { launched: false, mint: l.mint, stage: check.stage, problems: check.problems };
  // Two attempts at one name can in rare cases both make a coin: the later one to go live gets its own handle.
  if (handleTaken(store, l.character.id)) {
    const id = slug(l.character.name, (x) => handleTaken(store, x));
    l.character.page = l.character.page?.replace(/\/c\/[^/]+$/, `/c/${id}`);
    l.character.id = id;
  }
  l.state = "live";
  const character = { ...l.character, mint: l.mint, owner: l.owner, launchId: l.id, launchedAt: now().toISOString() };
  store.characters.set(character.id, character);
  await store.save();
  console.log(JSON.stringify({ event: "character_launched", id: character.id, mint: l.mint }));
  return { launched: true, id: character.id, mint: l.mint, character };
}

/** Token metadata (Metaplex JSON) as pump.fun reads it. The image becomes the key art once it exists. */
export function tokenMetadata(store, launchId, site, api) {
  const l = store.launches.get(launchId);
  if (!l) return null;
  const live = store.characters.get(l.character.id);
  const page = l.character.page ?? `${site}/c/${l.character.id}`;
  return {
    name: l.character.name,
    symbol: l.character.ticker,
    description: l.character.bio,
    // A 500 x 500 square cut from the key art, served by the API; the site's coin mark if there is no art.
    image: (live?.keyArtUrl ?? l.character.keyArtUrl) && api ? `${api}/m/${launchId}.png` : live?.keyArtUrl ?? l.character.keyArtUrl ?? `${site}/brand/coin.png`,
    website: page,
    external_url: page,
    showName: true,
    createdOn: site,
  };
}

/**
 * Give back vanity keys from launches that were prepared but never sent. A create transaction's blockhash
 * expires within a couple of minutes, so after `after` ms with no coin on chain it can never land.
 */
export async function reclaimVanity({ store, chain, vanity, after = 10 * 60_000, now = () => new Date() }) {
  let freed = 0;
  for (const id of vanity.held()) {
    const l = store.launches.get(id);
    if (!l) { vanity.settle(id); continue; }
    if (l.state === "live") { vanity.settle(id); continue; }
    if (now().getTime() - Date.parse(l.createdAt) < after) continue;
    if (await chain.curve(new PublicKey(l.mint))) { vanity.settle(id); continue; }
    vanity.release(id);
    l.state = "expired";
    freed++;
  }
  if (freed) await store.save();
  return freed;
}
