/**
 * One way to reach Solana, with backups. The main RPC is always tried first; when it refuses us (bad or used-up
 * key, rate limit), breaks or times out, the same request goes to the next one, and the main one is rested for a
 * minute. Re-sending a request is safe: reads change nothing, and a signed transaction can only land once.
 */
import { Connection } from "@solana/web3.js";

const PUBLIC = ["https://solana-rpc.publicnode.com", "https://api.mainnet-beta.solana.com"];
const REST_MS = 60_000;
const hostOf = (u) => { try { return new URL(u).host; } catch { return "invalid"; } };
const shared = new Map();

export function rpcFetch(primary, { backups = (process.env.SOLANA_RPC_BACKUPS ?? PUBLIC.join(",")).split(",").map((s) => s.trim()).filter(Boolean), fetcher = fetch, now = () => Date.now(), log = console } = {}) {
  const nodes = [primary, ...backups.filter((b) => b !== primary)].map((url, i) => ({ url, name: i ? hostOf(url) : "main", restUntil: 0, problem: null }));
  async function run(_url, init) {
    const t = now();
    const ready = nodes.filter((n) => n.restUntil <= t);
    let last;
    for (const n of ready.length ? ready : nodes) {
      let why;
      try {
        const res = await fetcher(n.url, { ...init, signal: AbortSignal.timeout(12_000) });
        if (res.ok) { n.problem = null; return res; }
        why = `http_${res.status}`;
        last = res;
        // Only being refused, limited or broken is worth asking someone else about.
        if (![401, 402, 403, 404, 408, 429].includes(res.status) && res.status < 500) return res;
      } catch (e) {
        why = e?.name === "TimeoutError" ? "timeout" : "unreachable";
        last = e;
      }
      if (n.problem !== why) log.error(JSON.stringify({ event: "rpc_problem", node: n.name, why }));
      n.problem = why;
      n.restUntil = now() + REST_MS;
    }
    if (last instanceof Response) return last;
    throw last;
  }
  // Names and problems only: the main URL carries a key.
  const status = () => ({ main: nodes[0].problem ?? "ok", using: nodes.find((n) => !n.problem)?.name ?? null });
  return { fetch: run, status };
}

/** The shared connection for this RPC, with backups behind it. */
export function connect(rpcUrl) {
  if (!shared.has(rpcUrl)) {
    const rpc = rpcFetch(rpcUrl);
    shared.set(rpcUrl, { conn: new Connection(rpcUrl, { commitment: "confirmed", fetch: rpc.fetch, disableRetryOnRateLimit: true }), rpc });
  }
  return shared.get(rpcUrl).conn;
}
export const rpcStatus = (rpcUrl) => shared.get(rpcUrl)?.rpc.status() ?? null;
