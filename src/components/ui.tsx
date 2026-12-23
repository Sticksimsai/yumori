import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { api, MAIN_TOKEN, media, type Character } from "../lib/data";
import { openWalletModal, short, useWallet } from "../lib/wallet";
import { WalletModal } from "./wallet-modal";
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
  return (
    <span className="logo" role="img" aria-label="Yumori">
      <span className="lg-k" aria-hidden="true">{MAIN_TOKEN.kanji}</span>
      <span className="lg-w" aria-hidden="true">
        <span className="lg-a">YUMORI</span>
        <span className="lg-b">ユモリ</span>
        <span className="lg-bar" />
      </span>
    </span>
  );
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

export const Sample = () => <span className="sample">Yumori Originals</span>;

export function Head({ title, jp, back, children }: { title: string; jp?: string; back?: boolean; children?: ReactNode }) {
  // The browser tab, history and shared links say which page this is.
  useEffect(() => { document.title = /yumori/i.test(title) ? "Yumori 夢森 · AI anime studio" : `${title} · Yumori`; }, [title]);
  return (
    <header className="head">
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

/** The studio's own mark: YUME 1.0, the anime studio, over spinning focus lines. */
export function PoweredBy() {
  const open = Boolean(useRemote().config?.studio);
  return (
    <Link className="pwr" to={open ? "/studio" : "/docs#yume"} aria-label={`YUME 1.0, Yumori's anime studio${open ? "" : ", coming soon"}`}>
      <span className="pwr-tile" aria-hidden="true">
        <span className="pwr-burst" />
        <span className="pwr-kanji kj">夢</span>
        <span className="pwr-flash" />
      </span>
      <span className="pwr-text">
        <span className="pwr-by">Anime studio</span>
        <span className="pwr-name">YUME 1.0</span>
      </span>
      <span className="pwr-soon">{open ? "OPEN" : "SOON"}</span>
    </Link>
  );
}

const nav = [
  { to: "/", icon: "home", en: "Home", jp: "ホーム" },
  { to: "/studio", icon: "film", en: "YUME 1.0", jp: "夢" },
  { to: "/explore", icon: "search", en: "Explore", jp: "探索" },
  { to: "/alerts", icon: "bell", en: "Alerts", jp: "通知" },
  { to: "/clip", icon: "cut", en: "Clip", jp: "切抜" },
  { to: "/stats", icon: "chart", en: "Stats", jp: "統計" },
  { to: "/docs", icon: "doc", en: "Docs", jp: "資料" },
] as const;

const X_URL = "https://x.com/YumoriStudios";

/**
 * The studio's X account. The mark is public/brand/x-logo.png (supplied by the studio);
 * until that file is added, a plain lettered tile stands in for it.
 */
function XLink() {
  const [mark, setMark] = useState(true);
  return (
    <a href={X_URL} target="_blank" rel="noreferrer" className="side-x" aria-label="Follow @YumoriStudios on X (opens in a new tab)">
      <span className="x-tile" aria-hidden="true">
        {mark ? <img src="/brand/x-logo.png" alt="" onError={() => setMark(false)} /> : "X"}
      </span>
      <span className="x-txt"><small>Follow on X</small><b>@YumoriStudios</b></span>
      <span className="x-go" aria-hidden="true"><Icon name="plus" size={14} /></span>
    </a>
  );
}

/** Sidebar card: who is in the forest, and whether launches are open. */
function SideStatus() {
  const { config, loaded } = useRemote();
  const cast = api.characters();
  const live = Boolean(config?.launch.live);
  return (
    <Link to="/explore" className="side-card">
      <span className="side-card-top">
        <span className="side-stack">{cast.slice(0, 5).map((c) => <Avatar key={c.id} c={c} size={26} />)}</span>
        <span className="num">{cast.length}</span>
      </span>
      <b>The cast <span className="kj">出演</span></b>
      <span className={`side-live${live ? " on" : ""}`}><i />{!loaded ? "Checking…" : live ? "Launches open" : "Launches open soon"}</span>
    </Link>
  );
}

export function Shell({ children, rail, wide }: { children: ReactNode; rail?: ReactNode; wide?: boolean }) {
  // Clip joins the menu once clipping is open.
  const { config } = useRemote(), unread = useUnread();
  const items = nav.filter((n) => n.to !== "/clip" || config?.clips).map((n) => ({ ...n, soon: n.to === "/studio" && !config?.studio }));
  return (
    <div className={`shell${wide ? " wide" : ""}`}>
      <aside className="side">
        <Link to="/" className="brand"><Logo /></Link>
        <span className="side-lbl"><span className="kj">メニュー</span>Menu</span>
        <nav aria-label="Main navigation" className="side-nav">
          {items.map((n) => n.soon ? (
            <span key={n.to} className="nav-item soon" aria-disabled="true" title="Coming soon">
              <span className="nav-ic"><Icon name={n.icon} /></span><span>{n.en}</span><span className="soon-tag">SOON</span>
            </span>
          ) : (
            <NavLink key={n.to} to={n.to} end className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}>
              <span className="nav-ic"><Icon name={n.icon} /></span><span>{n.en}</span>{n.to === "/alerts" && unread > 0 ? <span className="nav-n num" aria-label={`${unread} new`}>{unread > 9 ? "9+" : unread}</span> : <span className="jp">{n.jp}</span>}
            </NavLink>
          ))}
        </nav>
        <Link to="/launch" className="btn side-cta"><Icon name="plus" size={16} />Create character</Link>
        <SideStatus />
        <div className="side-foot">
          <WalletButton />
          <XLink />
          <PoweredBy />
          <p>Original anime, directed shot by shot. Made in-house at Yumori Studios.</p>
        </div>
      </aside>
      <main className="canvas">
        <div className="mobile-brand"><Link to="/"><Logo /></Link><Link to="/alerts" className="mb-bell" aria-label={unread ? `Alerts, ${unread} new` : "Alerts"}><Icon name="bell" size={22} />{unread > 0 && <i className="num">{unread > 9 ? "9+" : unread}</i>}</Link></div>
        {children}
        <div className="mobile-foot"><XLink /><PoweredBy /></div>
      </main>
      {rail && <aside className="rail">{rail}</aside>}
      <WalletModal />
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {items.filter((n) => !n.soon && n.to !== "/alerts").map((n) => (
          <NavLink key={n.to} to={n.to} end aria-label={n.en} className={({ isActive }) => (isActive ? "active" : "")}>
            <Icon name={n.icon} size={22} />
          </NavLink>
        ))}
        <Link to="/launch" aria-label="Create character" className="create"><Icon name="plus" size={20} /></Link>
      </nav>
    </div>
  );
}
