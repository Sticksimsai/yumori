import { useSyncExternalStore } from "react";
import type { Wallet, WalletAccount } from "@wallet-standard/base";
import type { StandardConnectFeature, StandardDisconnectFeature } from "@wallet-standard/features";
import type { SolanaSignAndSendTransactionFeature } from "@solana/wallet-standard-features";
import bs58 from "bs58";

// The browser wallet is used for exactly two things: showing who is connected,
// and signing the launch transactions the Yumori service built. The wallet shows
// each transaction before it signs. No key ever reaches this code.
//
// Connecting goes through Yumori's own popup (components/wallet-modal.tsx): it lists
// every Solana wallet the browser announces through the Wallet Standard, with the
// name and icon each wallet supplies about itself.

export type WalletOption = { name: string; icon: string; wallet: Wallet };

let current: { wallet: Wallet; account: WalletAccount } | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const address = () => current?.account.address ?? null;

const LAST = "yumori.wallet";
const remember = (name: string) => { try { localStorage.setItem(LAST, name); } catch { /* storage can be off */ } };
export const lastWallet = () => { try { return localStorage.getItem(LAST); } catch { return null; } };

const isSolana = (w: Wallet) => w.chains.some((c) => c.startsWith("solana:")) && !!w.features["solana:signAndSendTransaction"] && !!w.features["standard:connect"];

/** Every Solana wallet in this browser, last-used first. Calls back again when another wallet announces itself. */
export async function watchWallets(onChange: (list: WalletOption[]) => void) {
  const { getWallets } = await import("@wallet-standard/app");
  const api = getWallets();
  const list = () => {
    const last = lastWallet();
    const out = api.get().filter(isSolana).map((wallet) => ({ name: wallet.name, icon: wallet.icon, wallet }));
    return out.sort((a, b) => Number(b.name === last) - Number(a.name === last));
  };
  onChange(list());
  return api.on("register", () => onChange(list()));
}

/** Connect one chosen wallet. Throws a readable error if it declines. */
export async function connectWith(wallet: Wallet) {
  const { accounts } = await (wallet.features["standard:connect"] as StandardConnectFeature["standard:connect"]).connect();
  const account = accounts[0];
  if (!account) throw new Error(`${wallet.name} did not share an account.`);
  current = { wallet, account };
  remember(wallet.name);
  emit();
  return account.address;
}

/** On page load, quietly reconnect the wallet used last time if it already trusts this site (no popup), so the studio picks up where it left off. */
let tried = false;
export async function reconnectLast() {
  if (tried || current) return;
  tried = true;
  const last = lastWallet();
  if (!last) return;
  const { getWallets } = await import("@wallet-standard/app");
  const api = getWallets();
  const attempt = async (w: Wallet) => {
    if (current || w.name !== last || !isSolana(w)) return false;
    try {
      const { accounts } = await (w.features["standard:connect"] as StandardConnectFeature["standard:connect"]).connect({ silent: true });
      if (accounts[0] && !current) { current = { wallet: w, account: accounts[0] }; emit(); }
    } catch { /* not trusted yet: the user connects by hand */ }
    return true;
  };
  for (const w of api.get()) if (await attempt(w)) return;
  const off = api.on("register", (...ws) => { for (const w of ws) attempt(w).then((hit) => hit && off()); });
  setTimeout(off, 4000);
}

export async function disconnect() {
  const w = current?.wallet;
  current = null;
  try { localStorage.removeItem(LAST); } catch { /* storage can be off */ }
  emit();
  const off = w?.features["standard:disconnect"] as StandardDisconnectFeature["standard:disconnect"] | undefined;
  await off?.disconnect().catch(() => {});
}

export const connectedWallet = () => (current ? { name: current.wallet.name, icon: current.wallet.icon, address: current.account.address } : null);

// ---- the popup's open/closed state ----
type ModalState = { open: boolean; reason?: string };
let modal: ModalState = { open: false };
let pending: { resolve: (a: string) => void; reject: (e: Error) => void } | null = null;
const setModal = (m: ModalState) => { modal = m; emit(); };

export const useWalletModal = () => useSyncExternalStore(subscribe, () => modal);
export const openWalletModal = (reason?: string) => setModal({ open: true, reason });

/** Called by the popup. */
export function closeWalletModal(result?: string) {
  setModal({ open: false });
  const p = pending;
  pending = null;
  if (!p) return;
  if (result) p.resolve(result);
  else p.reject(new Error("Wallet connection cancelled."));
}

/** The connected address, or open the popup and wait for the person to pick a wallet. */
export function connectWallet(reason?: string): Promise<string> {
  const a = address();
  if (a) return Promise.resolve(a);
  pending?.reject(new Error("Wallet connection cancelled."));
  return new Promise((resolve, reject) => {
    pending = { resolve, reject };
    openWalletModal(reason);
  });
}

export function useWallet() {
  return useSyncExternalStore(subscribe, address);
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

/** Sign a plain-text message (used to sign in to Yumori Studio). Returns the signature in base58. */
export async function signMessage(message: string) {
  if (!current) throw new Error("Connect your wallet first.");
  const feature = current.wallet.features["solana:signMessage"] as
    | { signMessage: (...inputs: { account: unknown; message: Uint8Array }[]) => Promise<{ signature: Uint8Array }[]> }
    | undefined;
  if (!feature) throw new Error(`${current.wallet.name} cannot sign messages. Try another wallet.`);
  const [out] = await feature.signMessage({ account: current.account, message: new TextEncoder().encode(message) });
  if (!out?.signature) throw new Error("The wallet did not sign the message.");
  return bs58.encode(out.signature);
}
