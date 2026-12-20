import { StrictMode, useEffect } from "react";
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
import Stats from "./routes/Stats";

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
      <Route path="/studio" element={<Studio />} />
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
