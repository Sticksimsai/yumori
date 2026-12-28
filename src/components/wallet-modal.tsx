import { Crane } from "./crane";
import { useEffect, useRef, useState } from "react";
import { closeWalletModal, connectedWallet, connectWith, disconnect, lastWallet, short, useWallet, useWalletModal, watchWallets, type WalletOption } from "../lib/wallet";

// Yume's own wallet popup. Lists the Solana wallets the browser announces (each
// wallet supplies its own name and icon), connects the one picked, and shows the
// connected account with copy and disconnect.

const INSTALL = [
  { name: "Phantom", url: "https://phantom.com/download" },
  { name: "Solflare", url: "https://solflare.com/download" },
  { name: "Backpack", url: "https://backpack.app/download" },
];

export function WalletModal() {
  const { open, reason } = useWalletModal();
  const address = useWallet();
  const [wallets, setWallets] = useState<WalletOption[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    setError(""); setBusy(null); setCopied(false);
    let off: (() => void) | undefined;
    watchWallets(setWallets).then((u) => { off = u; });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab" && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>("button:not(:disabled), a[href]");
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>(".wm-wallet, .wm-primary, .wm-x")?.focus());
    return () => {
      off?.();
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      (opener.current as HTMLElement | null)?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;
  const close = () => closeWalletModal(address ?? undefined);
  const pick = async (w: WalletOption) => {
    setBusy(w.name); setError("");
    try {
      const a = await connectWith(w.wallet);
      setTimeout(() => closeWalletModal(a), 650); // let the connected state show for a beat
    } catch (e) {
      setBusy(null);
      setError(e instanceof Error && e.message && !/reject|denied|cancel/i.test(e.message) ? e.message : `${w.name} didn't connect. Try again, or pick another wallet.`);
    }
  };
  const acct = connectedWallet();
  const last = lastWallet();

  return (
    <div className="wm-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="wm" role="dialog" aria-modal="true" aria-labelledby="wm-title" ref={panel}>
        <span className="wm-glow" aria-hidden="true" />
        <span className="wm-kanji" aria-hidden="true"><Crane size={190} /></span>
        <button type="button" className="wm-x" onClick={close} aria-label="Close">×</button>

        <header className="wm-head">
          <span className="wm-mark" aria-hidden="true"><Crane size={30} /></span>
          <div>
            <span className="wm-eyebrow num">YUME · ウォレット</span>
            <h2 id="wm-title">{acct ? "Your wallet" : "Connect a wallet"}</h2>
          </div>
        </header>

        {acct && address ? (
          <div className="wm-body">
            <div className="wm-acct">
              {acct.icon && <img src={acct.icon} alt="" width={40} height={40} />}
              <div>
                <b className="num">{short(address)}</b>
                <span className="mu">Connected with {acct.name}</span>
              </div>
              <span className="wm-live" aria-hidden="true"><i />Live</span>
            </div>
            <div className="wm-row">
              <button type="button" className="wm-primary" onClick={() => { navigator.clipboard?.writeText(address).then(() => setCopied(true), () => {}); }}>{copied ? "Copied ✓" : "Copy address"}</button>
              <button type="button" className="wm-ghost" onClick={() => { disconnect(); closeWalletModal(); }}>Disconnect</button>
            </div>
          </div>
        ) : (
          <div className="wm-body">
            <p className="wm-sub">{reason ?? "Pick the Solana wallet you want to create and launch with."}</p>
            {wallets === null ? (
              <div className="wm-loading" aria-live="polite"><span className="wm-spin" />Looking for wallets…</div>
            ) : wallets.length ? (
              <ul className="wm-list" aria-label="Wallets in this browser">
                {wallets.map((w, i) => (
                  <li key={w.name} style={{ animationDelay: `${0.05 * i}s` }}>
                    <button type="button" className={`wm-wallet${busy === w.name ? " busy" : ""}${address && busy === w.name ? " done" : ""}`} onClick={() => pick(w)} disabled={!!busy}>
                      <span className="wm-icon">{w.icon ? <img src={w.icon} alt="" width={36} height={36} /> : w.name.slice(0, 1)}</span>
                      <span className="wm-name">{w.name}</span>
                      <span className="wm-tag num">{address && busy === w.name ? "Connected ✓" : busy === w.name ? "Approve in wallet…" : w.name === last ? "Last used" : "Detected"}</span>
                      {busy === w.name && !address && <span className="wm-ring" aria-hidden="true" />}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="wm-none">
                <p>No Solana wallet found in this browser. Install one, then reload this page.</p>
                <div className="wm-install">
                  {INSTALL.map((x) => <a key={x.name} href={x.url} target="_blank" rel="noopener noreferrer">{x.name} ↗</a>)}
                </div>
              </div>
            )}
            {error && <p className="wm-error" role="alert">{error}</p>}
          </div>
        )}

        <footer className="wm-foot">
          <span><i className="wm-lock" aria-hidden="true" />Yume never sees your keys. Your wallet shows every transaction before you sign.</span>
          <span className="num">Solana mainnet · Pump.fun</span>
        </footer>
      </div>
    </div>
  );
}
