import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTrip } from "./trip.jsx";

export const PAGES = [
  { path: "/volume", label: "Where flights go" },
  { path: "/size", label: "Does size matter?" },
  { path: "/airlines", label: "Who is late?" },
  { path: "/seasons", label: "When it hurts" }
];

export function useTip() {
  const ref = useRef(null);
  const [tip, setTip] = useState(null);
  const show = (e, content) => {
    const r = ref.current.getBoundingClientRect();
    const x = e.clientX - r.left;
    setTip({ x, y: e.clientY - r.top, flip: x > r.width * 0.6, w: r.width, content });
  };
  return { ref, tip, show, hide: () => setTip(null) };
}

export function Tip({ tip }) {
  if (!tip) return null;
  const pos = tip.flip ? { right: tip.w - tip.x + 14 } : { left: tip.x + 14 };
  return <div className="tip" style={{ ...pos, top: tip.y + 14 }}>{tip.content}</div>;
}

export function DataGate({ state, children }) {
  if (state.error)
    return <p className="status err">Could not load data ({String(state.error.message || state.error)}). Check that the four CSV files are in public/data/.</p>;
  if (!state.data) return <p className="status">Loading data…</p>;
  return children(state.data);
}

export function Chapter({ n, title, lede, why, bridge, children }) {
  const { airport } = useTrip();
  const prev = n === 1 ? { path: "/", label: "Overview" } : PAGES[n - 2], next = PAGES[n];
  return (
    <article className="chapter">
      <header className="chapter-head">
        <p className="chapter-n">Chapter {n} of {PAGES.length}{airport && <span className="mine-chip">✈ Your trip: {airport}</span>}</p>
        <h1>{title}</h1>
        <p className="lede">{lede}</p>
        {why && <p className="why"><b>Why this chart, now. </b>{why}</p>}
      </header>
      {children}
      {bridge && (
        <aside className="bridge">
          <span>The next question</span>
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
