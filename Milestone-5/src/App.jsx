import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import { PAGES } from "./components.jsx";
import Intro from "./pages/Intro.jsx";
import Q1Map from "./pages/Q1Map.jsx";
import Q2Scatter from "./pages/Q2Scatter.jsx";
import Q3Airlines from "./pages/Q3Airlines.jsx";
import Q4Seasonality from "./pages/Q4Seasonality.jsx";
import Q5HourOfDay from "./pages/Q5HourOfDay.jsx";
import Q6Routes from "./pages/Q6Routes.jsx";
import Q7Volume from "./pages/Q7Volume.jsx";
import Q8Failures from "./pages/Q8Failures.jsx";
import Conclusion from "./pages/Conclusion.jsx";
import { Q58Provider } from "./q58/shared.jsx";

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
          <NavLink to="/conclusion" className={({ isActive }) => (isActive ? "active" : "")}>Conclusion</NavLink>
        </nav>
      </header>
      <main>
        <Q58Provider>
          <Routes>
            <Route path="/" element={<Intro />} />
            <Route path="*" element={<Navigate to="/" replace />} />
            <Route path="/volume" element={<Q1Map />} />
            <Route path="/size" element={<Q2Scatter />} />
            <Route path="/airlines" element={<Q3Airlines />} />
            <Route path="/seasons" element={<Q4Seasonality />} />
            <Route path="/hours" element={<Q5HourOfDay />} />
            <Route path="/routes" element={<Q6Routes />} />
            <Route path="/busy" element={<Q7Volume />} />
            <Route path="/failures" element={<Q8Failures />} />
            <Route path="/conclusion" element={<Conclusion />} />
          </Routes>
        </Q58Provider>
      </main>
      <footer className="foot">
        Data: US scheduled-flight records, 2023-2025, top 50 airports by scheduled volume. A delay is an arrival 15+ minutes late.
        <p>AI assistance: Claude and GitHub Copilot assisted with dashboard code; Copilot also assisted with the combined dashboard's summaries and wording.</p>
        <details>
          <summary>AI assistance disclosure</summary>
          <p>As documented by the team, Claude assisted with the Q1-Q4 dashboard frontend and with Q5-Q8 chart code and wording. GitHub Copilot assisted with the Q5-Q8 dashboard. Copilot also helped combine the chapters into this React dashboard, including the Q5-Q8 charts, filters, statistical summaries, explanatory text and feedback-related revisions.</p>
          <p>The team supplied the research questions and data. The dashboard README records the available disclosure; the team still needs to confirm the full breakdown of earlier AI assistance and its own review before submission.</p>
        </details>
      </footer>
    </div>
  );
}
