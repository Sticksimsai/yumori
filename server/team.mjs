/**
 * Team wallets: no per-visitor waiting on art rounds or launch attempts. An address is public, so naming one is
 * not enough: the wallet signs a one-time message first. The studio's daily art cap still applies to everyone.
 */
import { randomBytes } from "node:crypto";
import { verifySignature } from "./studio.mjs";

export const TEAM_WALLETS = ["J4anMtMscPogVDfu43xFiPYqfsRoJQpuEt7EbNPQ6XKK"];

export function createTeam({ wallets = TEAM_WALLETS, now = () => Date.now(), what = "confirm this is your wallet" } = {}) {
  const asked = new Map(), sessions = new Map();

  /** A message to sign, or null for a wallet that is not on the list. */
  function message(wallet) {
    if (!wallets.includes(wallet)) return null;
    const text = `Yumori: ${what}\n\nWallet: ${wallet}\nNonce: ${randomBytes(12).toString("hex")}\n\nThis will not trigger a transaction or cost anything.`;
    asked.set(wallet, { text, exp: now() + 10 * 60_000 });
    return text;
  }

  /** A week-long token for a signed message, or null. */
  function session(wallet, text, signature) {
    const want = asked.get(wallet);
    if (!want || want.exp < now() || want.text !== text || !verifySignature(wallet, text, String(signature))) return null;
    asked.delete(wallet);
    const token = randomBytes(24).toString("base64url");
    sessions.set(token, { wallet, exp: now() + 7 * 86_400_000 });
    return token;
  }

  /** The team wallet behind a token, or null. */
  function wallet(token) {
    const s = sessions.get(token);
    return s && s.exp > now() ? s.wallet : null;
  }
  return { message, session, wallet };
}
