import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import { PAGES } from "./components.jsx";
import Intro from "./pages/Intro.jsx";
import Q1Map from "./pages/Q1Map.jsx";
import Q2Scatter from "./pages/Q2Scatter.jsx";
import Q3Airlines from "./pages/Q3Airlines.jsx";
import Q4Seasonality from "./pages/Q4Seasonality.jsx";

export default function App() {
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">Delayed <span>50 US airports, 2023-2025</span></div>
        <nav>
          <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>Overview</NavLink>
          {PAGES.map((p, i) => (
            <NavLink key={p.path} to={p.path} className={({ isActive }) => (isActive ? "active" : "")}>
              <b>{i + 1}</b> {p.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Intro />} />
          <Route path="*" element={<Navigate to="/" replace />} />
          <Route path="/volume" element={<Q1Map />} />
          <Route path="/size" element={<Q2Scatter />} />
          <Route path="/airlines" element={<Q3Airlines />} />
          <Route path="/seasons" element={<Q4Seasonality />} />
        </Routes>
      </main>
      <footer className="foot">
        Data: US scheduled-flight records, 2023-2025, top 50 airports by scheduled volume. A delay is an arrival 15+ minutes late.
      </footer>
    </div>
  );
}
