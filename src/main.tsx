import { lazy, StrictMode, Suspense, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import "./styles.css";
import { refreshRemote, useRemote } from "./lib/remote";
import Home from "./routes/Home";
import Explore from "./routes/Explore";
import Character from "./routes/Character";
import Launch from "./routes/Launch";
import Docs from "./routes/Docs";
import Studio from "./routes/StudioEditor";

// YUME 1.0 is "coming soon" on the live site: the editor opens only on the private preview and locally.
const STUDIO_OPEN = /studio-preview|localhost|127\.0\.0\.1/.test(window.location.hostname);
import Stats from "./routes/Stats";
const Clip = lazy(() => import("./routes/Clip"));
const ClipTeam = lazy(() => import("./routes/ClipTeam"));

function ScrollToTop() {
  const { pathname } = useLocation();
  // Braces matter: newer Chrome returns a Promise from scrollTo, and React
  // treats any returned value as a cleanup function.
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function App() {
  const { version } = useRemote();
  useEffect(() => { refreshRemote(); }, []);
  // Launched characters arrive from the API after first paint; the key remounts the pages so they pick them up.
  return (
    <Routes key={version}>
      <Route path="/" element={<Home />} />
      <Route path="/explore" element={<Explore />} />
      <Route path="/c/:id" element={<Character />} />
      <Route path="/launch" element={<Launch />} />
      <Route path="/docs" element={<Docs />} />
      <Route path="/studio" element={STUDIO_OPEN ? <Studio /> : <Home />} />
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
