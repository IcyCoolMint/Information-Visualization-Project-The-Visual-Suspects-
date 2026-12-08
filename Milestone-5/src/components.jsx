import { useCallback, useRef, useState } from "react";
import { Link as RouterLink, useLocation } from "react-router-dom";
import { getTop50, useData } from "./data.js";
import { useTrip } from "./trip.jsx";

export const PAGES = [
  { path: "/volume", label: "Where flights go", navLabel: "Traffic" },
  { path: "/size", label: "Does size matter?", navLabel: "Airport size" },
  { path: "/airlines", label: "Who is late?", navLabel: "Airlines" },
  { path: "/seasons", label: "When it hurts", navLabel: "Seasons" },
  { path: "/hours", label: "Does the hour matter?", navLabel: "Time of day" },
  { path: "/routes", label: "Which routes?", navLabel: "Routes" },
  { path: "/busy", label: "Do busy routes run late?", navLabel: "Route volume" },
  { path: "/failures", label: "What fails, and why?", navLabel: "Reliability" }
];

export function Link({ to, ...props }) {
  const { pathname } = useLocation();
  const inStory = pathname === "/story" || pathname.startsWith("/story/");
  const destination = inStory && typeof to === "string" && to.startsWith("/")
    ? `/story${to === "/" ? "" : to}` : to;
  return <RouterLink to={destination} {...props} />;
}

export function useTip() {
  const ref = useRef(null);
  const [tip, setTip] = useState(null);
  const show = useCallback((e, content) => {
    const r = ref.current.getBoundingClientRect();
    const x = e.clientX - r.left;
    setTip({ x, y: e.clientY - r.top, flip: x > r.width * 0.6, w: r.width, content });
  }, []);
  const hide = useCallback(() => setTip(null), []);
  return { ref, tip, show, hide };
}

export function Tip({ tip }) {
  if (!tip) return null;
  const pos = tip.flip ? { right: tip.w - tip.x + 14 } : { left: tip.x + 14 };
  return <div className="tip" style={{ ...pos, top: tip.y + 14 }}>{tip.content}</div>;
}

export function DataGate({ state, children }) {
  if (state.error)
    return <p className="status err">Could not load data ({String(state.error.message || state.error)}). Check that the required CSV files are in public/data/ and that the dashboard is served using npm run dev.</p>;
  if (!state.data) return <p className="status">Loading data…</p>;
  return children(state.data);
}

export function Chapter({ n, title, lede, why, bridge, children }) {
  const { airport } = useTrip();
  const prev = n === 1 ? { path: "/", label: "Overview" } : PAGES[n - 2];
  const next = PAGES[n] ?? { path: "/conclusion", label: "Conclusion" };
  return (
    <article className="chapter">
      <header className="chapter-head">
        <p className="chapter-n">Chapter {n} of {PAGES.length}{airport && <span className="mine-chip">✈ Your trip: {airport}</span>}</p>
        <h1>{title}</h1>
        <p className="lede">{lede}</p>
        {why && <p className="why"><b>Why this chart, now. </b>{why}</p>}
      </header>
      <AirportSelector />
      {children}
      {bridge && (
        <aside className="bridge">
          <span>{next ? "The next question" : "The investigation"}</span>
          <p>{bridge}</p>
        </aside>
      )}
      <nav className="pager">
        {prev ? <Link to={prev.path}>← {prev.label}</Link> : <span />}
        {next ? <Link to={next.path}>{next.label} →</Link> : <span />}
      </nav>
    </article>
  );
}

export function AirportSelector() {
  const state = useData(["q1_landscape.csv"]);
  const { airport, setAirport } = useTrip();
  return (
    <DataGate state={state}>
      {([rows]) => (
        <div className="controls">
          <label>
            <span>Your airport (shared across chapters)</span>
            <select value={airport} onChange={e => setAirport(e.target.value)}>
              {getTop50(rows).sort((a, b) => a.iata.localeCompare(b.iata)).map(d => (
                <option key={d.iata} value={d.iata}>{d.iata} - {d.name}</option>
              ))}
            </select>
          </label>
        </div>
      )}
    </DataGate>
  );
}

export function Findings({ title = "What the data shows", items }) {
  return (
    <section className="findings">
      <h2>{title}</h2>
      <ul>{items.map((t, i) => <li key={i}>{t}</li>)}</ul>
    </section>
  );
}

export function Caveat({ children }) {
  return <p className="caveat"><b>Read with care. </b>{children}</p>;
}

export function LegacyDelayWarning() {
  return <p className="caveat"><b>Data limitation. </b>The source table includes flights with missing arrival delays, treated as zero during preprocessing. Delay means, medians and percentages may therefore be biased; interpret this chapter with caution.</p>;
}
