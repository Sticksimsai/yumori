import { useSyncExternalStore } from "react";
import type { Wallet, WalletAccount } from "@wallet-standard/base";
import type { StandardConnectFeature } from "@wallet-standard/features";
import type { SolanaSignAndSendTransactionFeature } from "@solana/wallet-standard-features";
import bs58 from "bs58";

// The browser wallet is used for exactly two things: showing who is connected,
// and signing the launch transactions the Yumori service built. The wallet shows
// each transaction before it signs. No key ever reaches this code.

let current: { wallet: Wallet; account: WalletAccount } | null = null;
const listeners = new Set<() => void>();
const address = () => current?.account.address ?? null;

async function solanaWallets() {
  const { getWallets } = await import("@wallet-standard/app");
  return getWallets().get().filter((w) => w.chains.some((c) => c.startsWith("solana:")) && w.features["solana:signAndSendTransaction"] && w.features["standard:connect"]);
}

/** Ask the first Solana wallet in the browser to connect. Throws a readable error if there is none. */
export async function connectWallet() {
  const wallets = await solanaWallets();
  if (wallets.length === 0) throw new Error("No Solana wallet found. Install Phantom, Solflare or Backpack, then try again.");
  for (const wallet of wallets) {
    const { accounts } = await (wallet.features["standard:connect"] as StandardConnectFeature["standard:connect"]).connect();
    const account = accounts[0];
    if (account) {
      current = { wallet, account };
      listeners.forEach((l) => l());
      return account.address;
    }
  }
  throw new Error("The wallet did not share an account.");
}

export function useWallet() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, address);
}

/** Sign and send the server-built transactions one at a time, in order. Returns their signatures. */
export async function signAndSend(transactions: string[], onStep?: (i: number) => void) {
  if (!current) throw new Error("Connect your wallet first.");
  const send = current.wallet.features["solana:signAndSendTransaction"] as SolanaSignAndSendTransactionFeature["solana:signAndSendTransaction"];
  const signatures: string[] = [];
  for (const [i, tx] of transactions.entries()) {
    onStep?.(i);
    const bytes = Uint8Array.from(atob(tx), (c) => c.charCodeAt(0));
    const [out] = await send.signAndSendTransaction({ account: current.account, chain: "solana:mainnet", transaction: bytes, options: { commitment: "confirmed" } });
    if (!out?.signature || out.signature.length !== 64) throw new Error("The wallet did not send the transaction.");
    signatures.push(bs58.encode(out.signature));
  }
  return signatures;
}

export const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;
