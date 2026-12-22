// The numbers behind /stats: what Yumori has made, what it cost on the
// Higgsfield API, and what the coins have earned for the treasury.
//
// Spend is an estimate from Higgsfield's published API rates, counted per
// finished paid step (a failed step is not billed). Rates can be overridden in
// the environment. Fees are read on chain: each coin's unclaimed creator fees
// sit in the Pump creator vault of its fee-sharing config until they are
// distributed to the treasury; we remember every drop in a vault as fees paid
// out, so the lifetime figure survives distributions.

import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { connect } from "./rpc.mjs";
import { CAST } from "./pipeline.mjs";
import { createRequire } from "node:module";
const pump = createRequire(import.meta.url)("@pump-fun/pump-sdk");

import { rates } from "./spend.mjs";
export { rates };

/** What anyone may read at /v1/stats: what was made and what the coins earned. Our own costs and suppliers stay behind the admin key. */
export function publicStats({ updatedAt, totals: { spendUsd: _t, ...totals }, fees, coins, made }) {
  return { updatedAt, totals, fees, coins: coins.map(({ spendUsd: _c, ...c }) => c), days: made.days, hours: made.hours, note: "Creator fees are read on chain from each coin's creator-fee vault." };
}

const day = (iso) => String(iso).slice(0, 10);

/**
 * What one piece cost: every finished image step, plus its video if it finished.
 * Pieces carry their own outputs, so a piece that failed half way is charged only
 * for what it actually made.
 */
export function pieceCost(p, r, { resolution = "1080p", episodeResolution = "1080p" } = {}) {
  const images = [p.keyArtUrl && p.state !== "keyart", p.mangaUrl, p.imageUrl].filter(Boolean).length;
  const video = p.videoUrl ? (p.kind === "episode" ? (r.kling[episodeResolution] ?? r.kling["1080p"]) : (r.wan[resolution] ?? r.wan["1080p"])) * (p.seconds || 0) : 0;
  return { images, videoSeconds: p.videoUrl ? p.seconds || 0 : 0, usd: images * r.image + video };
}

export function createStats({ store, pipeline, characters, rpcUrl, conn = rpcUrl ? connect(rpcUrl) : null, coins, env = process.env, now = () => Date.now(), ttlMs = 60_000, ledger = null }) {
  store.meta.fees ??= {}; // per mint: { lastLamports, paidLamports }
  let cache = null;

  /** Unclaimed creator fees (lamports above rent) for one coin, or null if it cannot be read. */
  async function vault(mint) {
    const sharing = pump.feeSharingConfigPda(new PublicKey(mint));
    const info = await conn.getAccountInfo(pump.creatorVaultPda(sharing));
    if (!info) return 0;
    const rent = await conn.getMinimumBalanceForRentExemption(info.data.length);
    return Math.max(0, info.lamports - rent);
  }

  async function chain(list) {
    if (!conn) return { treasurySol: null, perCoin: {} };
    const treasury = env.TREASURY_WALLET;
    const [treasuryLamports, ...vaults] = await Promise.all([
      treasury ? conn.getBalance(new PublicKey(treasury)).catch(() => null) : null,
      ...list.map((c) => vault(c.mint).catch(() => null)),
    ]);
    const perCoin = {};
    list.forEach((c, i) => {
      const v = vaults[i];
      const led = (store.meta.fees[c.mint] ??= { lastLamports: 0, paidLamports: 0 });
      if (v != null) {
        // A vault that went down was paid out to the treasury.
        if (v < led.lastLamports) led.paidLamports += led.lastLamports - v;
        led.lastLamports = v;
      }
      perCoin[c.id] = { unclaimedSol: v == null ? null : v / LAMPORTS_PER_SOL, paidSol: led.paidLamports / LAMPORTS_PER_SOL, earnedSol: v == null ? null : (led.paidLamports + v) / LAMPORTS_PER_SOL };
    });
    return { treasurySol: treasuryLamports == null ? null : treasuryLamports / LAMPORTS_PER_SOL, perCoin };
  }

  async function build() {
    const r = rates(env);
    const pieces = pipeline.list();
    const opts = { resolution: pipeline.settings.resolution, episodeResolution: pipeline.settings.episodeResolution };
    const totals = { pieces: 0, done: 0, failed: 0, images: 0, videos: 0, episodes: 0, mangaPages: 0, stills: 0, videoSeconds: 0, spendUsd: 0 };
    const byDay = new Map();
    const byHour = new Map();
    const since = now() - 48 * 3600_000;
    const byChar = new Map();
    for (const p of pieces) {
      const c = pieceCost(p, r, opts);
      totals.pieces += 1;
      if (p.state === "done") totals.done += 1;
      if (p.state === "failed") totals.failed += 1;
      totals.images += c.images;
      if (p.videoUrl) totals.videos += 1;
      if (p.videoUrl && p.kind === "episode") totals.episodes += 1;
      if (p.mangaUrl) totals.mangaPages += 1;
      if (p.imageUrl && p.kind !== "episode") totals.stills += 1;
      totals.videoSeconds += c.videoSeconds;
      totals.spendUsd += c.usd;
      const d = byDay.get(day(p.createdAt)) ?? { day: day(p.createdAt), spendUsd: 0, images: 0, videos: 0 };
      d.spendUsd += c.usd; d.images += c.images; d.videos += p.videoUrl ? 1 : 0;
      byDay.set(d.day, d);
      if (Date.parse(p.createdAt) >= since) {
        const hk = String(p.createdAt).slice(0, 13);
        const h = byHour.get(hk) ?? { hour: `${hk}:00:00Z`, spendUsd: 0, images: 0, videos: 0 };
        h.spendUsd += c.usd; h.images += c.images; h.videos += p.videoUrl ? 1 : 0;
        byHour.set(hk, h);
      }
      const who = p.meta?.subject ?? p.cast?.[0];
      if (who) {
        const w = byChar.get(who) ?? { spendUsd: 0, pieces: 0, videos: 0 };
        w.spendUsd += c.usd; w.pieces += 1; w.videos += p.videoUrl ? 1 : 0;
        byChar.set(who, w);
      }
    }
    // What was made per day and hour, for the public chart: kept before the ledger rewrites these maps with money.
    const made = {
      days: [...byDay.values()].map(({ day: d, images, videos }) => ({ day: d, images, videos })).sort((a, b) => a.day.localeCompare(b.day)).slice(-30),
      hours: Array.from({ length: 48 }, (_, i) => {
        const k = new Date(Math.floor(now() / 3600_000) * 3600_000 - (47 - i) * 3600_000).toISOString().slice(0, 13);
        const h = byHour.get(k);
        return { hour: `${k}:00:00Z`, images: h?.images ?? 0, videos: h?.videos ?? 0 };
      }),
    };
    // Launch-page previews: three style frames per round.
    const previews = [...(store.previews?.values?.() ?? [])];
    const previewImages = previews.reduce((n, pv) => n + (Array.isArray(pv.options) ? pv.options.filter((o) => o?.url).length : 0), 0);
    totals.images += previewImages;
    totals.spendUsd += previewImages * r.image;

    // Spend from the ledger. Pieces made before the ledger existed are counted from the per-piece estimate
    // above (taken once and kept, so clearing old previews or pieces cannot lower it); everything since comes
    // from the ledger, which writes down each paid call as it is made.
    let spend = { higgsfieldUsd: totals.spendUsd, writerUsd: 0, writerCalls: 0, writerTokens: 0, adjustUsd: r.adjust ?? 0, since: null, refunds: 0 };
    if (ledger) {
      const L = ledger.data();
      if (!L.baseline) {
        const cut = Date.parse(L.since);
        const before = pieces.filter((p) => Date.parse(p.createdAt) < cut);
        const days = {};
        let usd = previewImages * r.image;
        for (const p of before) {
          const c = pieceCost(p, r, opts);
          usd += c.usd;
          days[day(p.createdAt)] = (days[day(p.createdAt)] ?? 0) + c.usd;
        }
        L.baseline = { usd: Math.round(usd * 100) / 100, days, hours: Object.fromEntries([...byHour.entries()].filter(([k]) => Date.parse(`${k}:00:00Z`) < cut).map(([k, h]) => [k, h.spendUsd])) };
      }
      spend = {
        higgsfieldUsd: L.baseline.usd + L.hfUsd,
        writerUsd: L.llmUsd,
        writerCalls: L.llmCalls,
        writerTokens: L.llmIn + L.llmOut,
        adjustUsd: r.adjust ?? 0,
        since: L.since,
        refunds: L.refunds,
      };
      totals.spendUsd = spend.higgsfieldUsd + spend.writerUsd + spend.adjustUsd;
      // Days and hours: the baseline before the ledger, the ledger after.
      byDay.clear();
      for (const [d, usd] of Object.entries(L.baseline.days)) byDay.set(d, { day: d, spendUsd: usd, images: 0, videos: 0 });
      for (const [d, b] of Object.entries(L.days)) {
        const e = byDay.get(d) ?? { day: d, spendUsd: 0, images: 0, videos: 0 };
        e.spendUsd += b.hfUsd + b.llmUsd; e.images += b.images; e.videos += b.videos;
        byDay.set(d, e);
      }
      byHour.clear();
      for (const [k, usd] of Object.entries(L.baseline.hours)) byHour.set(k, { hour: `${k}:00:00Z`, spendUsd: usd, images: 0, videos: 0 });
      for (const [k, b] of Object.entries(L.hours)) {
        const e = byHour.get(k) ?? { hour: `${k}:00:00Z`, spendUsd: 0, images: 0, videos: 0 };
        e.spendUsd += b.hfUsd + b.llmUsd; e.images += b.images; e.videos += b.videos;
        byHour.set(k, e);
      }
    }

    const launched = characters().filter((c) => c.mint);
    const [onChain, market] = await Promise.all([
      chain(launched),
      Promise.all(launched.map((c) => (coins ? coins.get(c.mint).catch(() => null) : null))),
    ]);
    const solUsd = market.find((m) => m?.solUsd)?.solUsd ?? null;
    const coinRows = launched.map((c, i) => {
      const fee = onChain.perCoin[c.id] ?? {};
      const spent = byChar.get(c.id) ?? { spendUsd: 0, pieces: 0, videos: 0 };
      return { id: c.id, name: c.name, ticker: c.ticker, mint: c.mint, launchedAt: c.launchedAt, marketCapUsd: market[i]?.marketCapUsd ?? null, holders: market[i]?.holders ?? null, ...fee, spendUsd: spent.spendUsd, pieces: spent.pieces, videos: spent.videos };
    });
    const earnedSol = coinRows.reduce((s, c) => (c.earnedSol == null ? s : s + c.earnedSol), 0);
    const unclaimedSol = coinRows.reduce((s, c) => (c.unclaimedSol == null ? s : s + c.unclaimedSol), 0);
    await store.save?.();
    return {
      updatedAt: new Date(now()).toISOString(),
      spend,
      made,
      totals: { ...totals, previewImages, posts: store.posts?.length ?? 0, characters: characters().length + Object.keys(CAST).length, launched: launched.length },
      fees: { earnedSol, unclaimedSol, treasurySol: onChain.treasurySol, solUsd, earnedUsd: solUsd ? earnedSol * solUsd : null },
      coins: coinRows,
      days: [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day)).slice(-30),
      // The last 48 hours, one entry per hour (empty hours filled), for a chart that means something on day one.
      hours: Array.from({ length: 48 }, (_, i) => {
        const k = new Date(Math.floor(now() / 3600_000) * 3600_000 - (47 - i) * 3600_000).toISOString().slice(0, 13);
        return byHour.get(k) ?? { hour: `${k}:00:00Z`, spendUsd: 0, images: 0, videos: 0 };
      }),
      rates: r,
      note: "Spend is written down as each paid call is made: Higgsfield jobs at its published API rates (refunded if Higgsfield reports a job failed) and every Claude writer call from its token counts. Fees are read on chain from each coin's creator-fee vault.",
    };
  }

  /** Cached for a minute; concurrent callers share one build. */
  function get() {
    if (cache && now() - cache.at < ttlMs) return cache.p;
    const p = build();
    cache = { at: now(), p };
    p.catch(() => (cache = null));
    return p;
  }
  return { get };
}
