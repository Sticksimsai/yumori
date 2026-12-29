import { useEffect, type CSSProperties, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { api, media, type Character } from "../lib/data";
import { openWalletModal, short, useWallet } from "../lib/wallet";
import { WalletModal } from "./wallet-modal";
import { Crane } from "./crane";
import { useRemote } from "../lib/remote";
import { useUnread } from "../lib/news";

const paths = {
  home: <><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></>,
  cross: <path d="M4 4l16 16M20 4L4 20" />,
  download: <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />,
  plus: <path d="M12 5v14M5 12h14" />,
  back: <path d="M19 12H5M11 6l-6 6 6 6" />,
  next: <path d="M9 5l7 7-7 7" />,
  reply: <path d="M21 12a8 8 0 0 1-12 7l-5 1 1.4-4.4A8 8 0 1 1 21 12z" />,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  sound: <><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M16.5 8.5a5 5 0 0 1 0 7" /></>,
  muted: <><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M17 9l5 6M22 9l-5 6" /></>,
  share: <><path d="M12 15V3M8 7l4-4 4 4" /><path d="M6 11H5v10h14V11h-1" /></>,
  cut: <><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M8.5 8L20 18M8.5 16L20 6" /></>,
  film: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 9h18M8 5v4M16 5v4M10 12.5v4l4-2z" /></>,
  chart: <><path d="M4 20V10" /><path d="M10 20V4" /><path d="M16 20v-7" /><path d="M21 20H3" /></>,
  doc: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 13h7M9 17h7" /></>,
  bell: <><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" /><path d="M10 21h4" /></>,
  wallet: <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M16 12h2" /></>,
};

export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}

export function Logo() {
  return <span className="logo" role="img" aria-label="Yume"><Crane size={34} fold /><span className="lg-a" aria-hidden="true">YUME</span></span>;
}

export function Tick() {
  return (
    <svg role="img" aria-label="Verified" width="16" height="16" viewBox="0 0 24 24" style={{ flex: "0 0 auto" }}>
      <circle cx="12" cy="12" r="10" fill="var(--info)" />
      <path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="var(--bg)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Avatar({ c, size = 40 }: { c: Pick<Character, "id" | "kanji" | "tint">; size?: number }) {
  return (
    <span className="avatar" aria-hidden="true" style={{ width: size, height: size, fontSize: size / 2, color: c.tint }}>
      {c.kanji}
      <img src={media(c.id).avatar} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; }} />
    </span>
  );
}

export function Bar({ pct, height = 6 }: { pct: number; height?: number }) {
  return (
    <div className="bar" style={{ height }} role="img" aria-label={`${pct}%`}>
      <i style={{ width: `${Math.min(100, pct)}%` }} />
    </div>
  );
}

/** Placeholder scene art until real frames exist: halftone in the character's colour. */
export function Tile({ glyph, tint, tl, br, ratio = "16 / 9", size = 96, className = "", muted = false }: {
  glyph: string; tint: string; tl?: string; br?: string; ratio?: string; size?: number; className?: string; muted?: boolean;
}) {
  const dot = muted ? "#3a3b40" : tint;
  const style: CSSProperties = {
    aspectRatio: ratio,
    backgroundImage: `radial-gradient(color-mix(in oklab, ${dot} 28%, transparent) 1.5px, transparent 1.7px)`,
  };
  return (
    <div className={`tile ${className}`} style={style}>
      <span className="glyph" aria-hidden="true" style={{ fontSize: size, color: muted ? "var(--mu)" : tint }}>{glyph}</span>
      {tl && <span className="tag tl">{tl}</span>}
      {br && <span className="tag br">{br}</span>}
    </div>
  );
}

/** Post text with @handles turned into links to that character. */
export function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(@[a-z0-9_]+)/gi).map((part, i) => {
        const c = part.startsWith("@") ? api.character(part.slice(1).toLowerCase()) : undefined;
        return c ? <Link key={i} to={`/c/${c.id}`} className="mention">{part}</Link> : part;
      })}
    </>
  );
}

export const Sample = () => <span className="sample">Yume Originals</span>;

export function Head({ title, jp, back, children }: { title: string; jp?: string; back?: boolean; children?: ReactNode }) {
  // The browser tab, history and shared links say which page this is.
  useEffect(() => { document.title = `${title} · Yume`; }, [title]);
  return (
    <header className={`head${back ? " has-back" : ""}`}>
      {back && (
        <Link to="/" className="icon-btn" aria-label="Back to feed"><Icon name="back" /></Link>
      )}
      <h1>{title}</h1>
      {jp && <span className="mu" style={{ fontSize: 12 }}>{jp}</span>}
      {children && <span className="right row">{children}</span>}
    </header>
  );
}

export function RailCard({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="rail-card">
      <h2>{title}{right}</h2>
      {children}
    </section>
  );
}

export function CharRow({ c, value }: { c: Character; value?: string }) {
  return (
    <Link to={`/c/${c.id}`} className="list-row">
      <Avatar c={c} size={32} />
      <span className="grow col" style={{ gap: 0 }}>
        <span className="row" style={{ gap: 4, fontSize: 14, fontWeight: 500 }}>{c.name}<Tick /></span>
        <span className="mu" style={{ fontSize: 11 }}>{c.ticker ? <span className="num lime">${c.ticker}</span> : c.world}</span>
      </span>
      {value && <span className="num lime" style={{ fontSize: 12 }}>{value}</span>}
    </Link>
  );
}

/** Connect a Solana wallet. It is only ever asked to sign a launch the creator starts. */
export function WalletButton() {
  const wallet = useWallet();
  return (
    <button type="button" className={`btn ghost wallet-btn${wallet ? " on" : ""}`} onClick={() => openWalletModal()} aria-haspopup="dialog">
      {wallet ? <span className="wallet-dot" aria-hidden="true" /> : <Icon name="wallet" size={16} />}
      {wallet ? <span className="num">{short(wallet)}</span> : "Connect wallet"}
    </button>
  );
}

const nav = [
  { to: "/", icon: "home", en: "Home", jp: "ホーム" },
  { to: "/studio", icon: "film", en: "Studio", jp: "制作" },
  { to: "/explore", icon: "search", en: "Explore", jp: "探索" },
  { to: "/alerts", icon: "bell", en: "Alerts", jp: "通知" },
  { to: "/clip", icon: "cut", en: "Clip", jp: "切抜" },
  { to: "/stats", icon: "chart", en: "Stats", jp: "統計" },
  { to: "/docs", icon: "doc", en: "Docs", jp: "資料" },
] as const;

const X_URL = "https://x.com/UseYumeStudios";

const XMark = ({ size }: { size: number }) => <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ fill: "currentColor", stroke: "none" }}><path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z" /></svg>;

/** The page frame: menu, page, side column. */
export function Shell({ children, rail, wide }: { children: ReactNode; rail?: ReactNode; wide?: boolean }) {
  // Clip joins the menu once clipping is open.
  const { config } = useRemote(), unread = useUnread();
  const items = nav.filter((n) => n.to !== "/clip" || config?.clips).map((n) => ({ ...n, soon: n.to === "/studio" && !config?.studio }));
  const badge = unread > 0 && <i className="nav-n num">{unread > 9 ? "9+" : unread}</i>;
  return (
    <div className={`shell${wide ? " wide" : ""}`}>
      <header className="side">
        <Link to="/" className="brand" aria-label="Yume, home"><Crane size={36} fold /></Link>
        <nav aria-label="Main navigation" className="side-nav">
          {items.map((n) => n.soon ? (
            <span key={n.to} className="nav-item soon" aria-disabled="true"><span className="nav-ic"><Icon name={n.icon} size={26} /></span><span className="nav-t">{n.en}<small>Soon</small></span></span>
          ) : (
            <NavLink key={n.to} to={n.to} end aria-label={n.to === "/alerts" && unread ? `Alerts, ${unread} new` : n.en} className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}>
              <span className="nav-ic"><Icon name={n.icon} size={26} />{n.to === "/alerts" && badge}</span><span className="nav-t">{n.en}</span>
            </NavLink>
          ))}
          <a href={X_URL} target="_blank" rel="noreferrer" className="nav-item" aria-label="Yume on X, opens in a new tab"><span className="nav-ic"><XMark size={23} /></span><span className="nav-t">Follow us</span></a>
        </nav>
        <Link to="/launch" className="btn side-cta" aria-label="Create character"><Icon name="plus" size={20} /><span>Create</span></Link>
        <div className="side-foot"><WalletButton /></div>
      </header>
      <main className="canvas">
        <div className="mobile-brand"><Link to="/" aria-label="Yume, home"><Crane size={30} /></Link><span><Link to="/alerts" className="mb-bell" aria-label={unread ? `Alerts, ${unread} new` : "Alerts"}><Icon name="bell" size={22} />{badge}</Link><a href={X_URL} target="_blank" rel="noreferrer" className="mb-bell" aria-label="Yume on X, opens in a new tab"><XMark size={18} /></a><WalletButton /></span></div>
        {children}
      </main>
      {rail && <aside className="rail">{rail}<p className="rail-ft"><Link to="/docs">Docs</Link><Link to="/stats">Stats</Link><a href={X_URL} target="_blank" rel="noreferrer">X</a><span>Original characters only</span><span>Yume 2026</span></p></aside>}
      <WalletModal />
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {items.filter((n) => !n.soon && n.to !== "/alerts").map((n) => (
          <NavLink key={n.to} to={n.to} end aria-label={n.en} className={({ isActive }) => (isActive ? "active" : "")}><Icon name={n.icon} size={24} /></NavLink>
        ))}
      </nav>
      <Link to="/launch" aria-label="Create character" className="fab"><Icon name="plus" size={24} /></Link>
    </div>
  );
}
