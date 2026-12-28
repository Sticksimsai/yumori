import { lazy, StrictMode, Suspense, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, useLocation, useNavigationType } from "react-router-dom";
import "./styles.css";
import "./fans.css";
import { refreshRemote, useRemote } from "./lib/remote";
import Home from "./routes/Home";
import Explore from "./routes/Explore";
import Character from "./routes/Character";
import Launch from "./routes/Launch";
import Docs from "./routes/Docs";
import Stats from "./routes/Stats";
import PostPage from "./routes/PostPage";
import { useFanAccount } from "./lib/fans";
import "./yume.css";
const Watch = lazy(() => import("./routes/Watch"));
const Alerts = lazy(() => import("./routes/Alerts"));
const Clip = lazy(() => import("./routes/Clip"));
const Studio = lazy(() => import("./routes/StudioEditor"));
const Control = lazy(() => import("./routes/Control"));
const ClipTeam = lazy(() => import("./routes/ClipTeam"));

/** A new page starts at the top; going back returns to where you were. */
const places = new Map<string, number>();
function ScrollToTop() {
  const { pathname, key } = useLocation(), how = useNavigationType();
  useEffect(() => {
    window.history.scrollRestoration = "manual";
    const at = how === "POP" ? places.get(key) ?? 0 : 0;
    window.scrollTo(0, at);
    // Pictures and lists above can still be settling: hold the place for a moment unless the visitor scrolls.
    let tries = at ? 12 : 0, timer = 0;
    const hold = () => { if (tries-- > 0 && Math.abs(window.scrollY - at) > 4) { window.scrollTo(0, at); timer = window.setTimeout(hold, 60); } };
    timer = window.setTimeout(hold, 60);
    const keep = () => { places.set(key, window.scrollY); }, stop = () => { tries = 0; };
    window.addEventListener("scroll", keep, { passive: true }); window.addEventListener("wheel", stop, { passive: true }); window.addEventListener("touchstart", stop, { passive: true });
    return () => { window.clearTimeout(timer); window.removeEventListener("scroll", keep); window.removeEventListener("wheel", stop); window.removeEventListener("touchstart", stop); };
  }, [pathname, key]);
  return null;
}

function App() {
  const { version, config, loaded } = useRemote();
  useEffect(() => { refreshRemote(); }, []);
  useFanAccount();
  // The studio keeps its place when live data arrives: its page isn't remounted.
  const { pathname } = useLocation(), inStudio = pathname === "/studio", watching = pathname.startsWith("/watch/");
  if (inStudio && !loaded) return <div className="page-wait" role="status">Opening the studio…</div>;
  // Launched characters arrive from the API after first paint; the key remounts the pages so they pick them up.
  return (
    <Routes key={inStudio ? "studio" : watching ? "watch" : version}>
      <Route path="/" element={<Home />} />
      <Route path="/explore" element={<Explore />} />
      <Route path="/c/:id" element={<Character />} />
      <Route path="/p/:id" element={<PostPage />} />
      <Route path="/watch/:id" element={<Suspense fallback={null}><Watch key={pathname} /></Suspense>} />
      <Route path="/alerts" element={<Suspense fallback={null}><Alerts /></Suspense>} />
      <Route path="/launch" element={<Launch />} />
      <Route path="/docs" element={<Docs />} />
      <Route path="/studio" element={config?.studio ? <Suspense fallback={<div className="page-wait" role="status">Opening the studio…</div>}><Studio /></Suspense> : <Home />} />
      <Route path="/control" element={<Suspense fallback={null}><Control /></Suspense>} />
      <Route path="/clip" element={<Suspense fallback={null}><Clip /></Suspense>} />
      <Route path="/clip/team" element={<Suspense fallback={null}><ClipTeam /></Suspense>} />
      <Route path="/stats" element={<Stats />} />
      <Route path="*" element={<Home />} />
    </Routes>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <ScrollToTop />
      <App />
    </BrowserRouter>
  </StrictMode>,
);
