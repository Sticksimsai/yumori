import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import "./styles.css";
import Home from "./routes/Home";
import Explore from "./routes/Explore";
import Crossovers from "./routes/Crossovers";
import Character from "./routes/Character";
import Launch from "./routes/Launch";
import Docs from "./routes/Docs";

function ScrollToTop() {
  const { pathname } = useLocation();
  // Braces matter: newer Chrome returns a Promise from scrollTo, and React
  // treats any returned value as a cleanup function.
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/crossovers" element={<Crossovers />} />
        <Route path="/c/:id" element={<Character />} />
        <Route path="/launch" element={<Launch />} />
        <Route path="/docs" element={<Docs />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
