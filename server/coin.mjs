// Live numbers for a launched character's coin: price, market cap in USD and
// holder count. Cached for a minute per coin so page views never hammer the RPC.
//
//   market cap = token price in SOL x total supply x SOL price in USD
//   token price comes from the bonding curve while the coin is on it; after
//   graduation (or if the curve can't be read) from Jupiter's price API.
//   holders = token accounts with a non-zero balance (Helius DAS when the RPC
//   supports it, otherwise a getProgramAccounts scan).

import { PublicKey } from "@solana/web3.js";
import { connect } from "./rpc.mjs";
import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } from "@solana/spl-token";
import { createRequire } from "node:module";
const pump = createRequire(import.meta.url)("@pump-fun/pump-sdk");

const SOL = "So11111111111111111111111111111111111111112";
const TOKEN_PROGRAM = TOKEN_PROGRAM_ID;
const TOKEN_2022 = TOKEN_2022_PROGRAM_ID;

export function createCoinStats({ rpcUrl, conn = rpcUrl ? connect(rpcUrl) : null, fetcher = fetch, ttlMs = 60_000, now = () => Date.now() } = {}) {
  const cache = new Map();

  async function jupiterPrices(ids) {
    const r = await fetcher(`https://lite-api.jup.ag/price/v3?ids=${ids.join(",")}`, { signal: AbortSignal.timeout(8_000) });
    if (!r.ok) throw new Error(`jup_${r.status}`);
    return r.json();
  }

  /** SOL in USD when Jupiter does not answer: Coinbase, then Kraken, then CoinGecko. Cached with the stats. */
  let solCache = null;
  async function solFallback() {
    if (solCache && now() - solCache.at < ttlMs) return solCache.v;
    const sources = [
      ["https://api.coinbase.com/v2/prices/SOL-USD/spot", (j) => j?.data?.amount],
      ["https://api.kraken.com/0/public/Ticker?pair=SOLUSD", (j) => Object.values(j?.result ?? {})[0]?.c?.[0]],
      ["https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd", (j) => j?.solana?.usd],
    ];
    for (const [url, pick] of sources) {
      const v = await fetcher(url, { headers: { accept: "application/json", "user-agent": "yumori/1.0" }, signal: AbortSignal.timeout(6_000) })
        .then((r) => (r.ok ? r.json() : null)).then((j) => Number(pick(j)) || null).catch(() => null);
      if (v) return (solCache = { at: now(), v }).v;
    }
    console.error("sol_price_unavailable");
    return null;
  }

  async function curvePriceSol(mint) {
    const info = await conn.getAccountInfo(pump.bondingCurvePda(new PublicKey(mint)));
    if (!info) return null;
    const c = pump.PUMP_SDK.decodeBondingCurve(info);
    if (c.complete) return { complete: true };
    // Newer Pump curves name the SOL side "quote" reserves; older ones "sol".
    const sol = Number((c.virtualQuoteReserves ?? c.virtualSolReserves).toString()) / 1e9;
    const tokens = Number(c.virtualTokenReserves.toString()) / 1e6;
    return { complete: false, priceSol: tokens > 0 ? sol / tokens : 0, supply: Number(c.tokenTotalSupply.toString()) / 1e6 };
  }

  async function holders(mint) {
    // Helius DAS: paginate token accounts for the mint.
    try {
      let count = 0;
      for (let page = 1; page <= 20; page++) {
        const r = await fetcher(rpcUrl, { method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(10_000),
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getTokenAccounts", params: { mint, page, limit: 1000, options: { showZeroBalance: false } } }) });
        const j = await r.json();
        if (j.error || !j.result) throw new Error("no_das");
        const list = j.result.token_accounts ?? [];
        count += list.filter((a) => Number(a.amount) > 0).length;
        if (list.length < 1000) return { count, capped: false };
      }
      return { count, capped: true };
    } catch {
      // Any RPC: scan the mint's token accounts, reading only the 8-byte amount.
      let read = false;
      for (const programId of [TOKEN_PROGRAM, TOKEN_2022]) {
        const accts = await conn.getProgramAccounts(programId, {
          dataSlice: { offset: 64, length: 8 },
          filters: [...(programId.equals(TOKEN_PROGRAM) ? [{ dataSize: 165 }] : []), { memcmp: { offset: 0, bytes: mint } }],
        }).then((a) => { read = true; return a; }).catch(() => []);
        if (accts.length) return { count: accts.filter((a) => a.account.data.readBigUInt64LE(0) > 0n).length, capped: false };
      }
      if (!read) throw new Error("holders_unavailable"); // unknown is not zero
      return { count: 0, capped: false };
    }
  }

  async function load(mint) {
    const [curve, prices, h] = await Promise.all([
      conn ? curvePriceSol(mint).catch(() => null) : null,
      jupiterPrices([SOL, mint]).catch(() => ({})),
      conn ? holders(mint).catch(() => null) : null,
    ]);
    const solUsd = Number(prices?.[SOL]?.usdPrice) || await solFallback();
    const supply = curve?.supply ?? 1_000_000_000;
    let priceUsd = null;
    if (curve && !curve.complete && solUsd) priceUsd = curve.priceSol * solUsd;
    else if (prices?.[mint]?.usdPrice) priceUsd = Number(prices[mint].usdPrice);
    return {
      mint,
      priceUsd,
      marketCapUsd: priceUsd != null ? priceUsd * supply : null,
      holders: h?.count ?? null,
      holdersCapped: h?.capped || undefined,
      graduated: curve?.complete ?? null,
      solUsd,
      updatedAt: new Date(now()).toISOString(),
    };
  }

  /** Cached stats for one coin; concurrent callers share one fetch. */
  function get(mint) {
    const hit = cache.get(mint);
    if (hit && now() - hit.at < ttlMs) return hit.p;
    const p = load(mint);
    cache.set(mint, { at: now(), p });
    p.catch(() => cache.delete(mint));
    return p;
  }
  return { get };
}
