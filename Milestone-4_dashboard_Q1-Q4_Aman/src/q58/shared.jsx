import { createContext, useContext, useMemo, useState } from "react";
import { MONTHS } from "../data.js";
import { useTrip } from "../trip.jsx";

const Ctx = createContext(null);

// Filters and brushed routes are shared across chapters 5-8
export function Q58Provider({ children }) {
  const [year, setYear] = useState("All");
  const [month, setMonth] = useState("All");
  const [measure, setMeasure] = useState("mean");
  const [minFlights, setMinFlights] = useState(1000);
  const [topK, setTopK] = useState(20);
  const [q8mode, setQ8mode] = useState("Airport");
  const [brushed, setBrushed] = useState(() => new Set());
  const value = useMemo(() => ({
    year, setYear, month, setMonth, measure, setMeasure, minFlights, setMinFlights,
    topK, setTopK, q8mode, setQ8mode, brushed, setBrushed
  }), [year, month, measure, minFlights, topK, q8mode, brushed]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useQ58 = () => useContext(Ctx);

// The reader's airport from the trip context, falling back to ATL
export function useAirport() {
  const { airport, setAirport } = useTrip();
  return { airport: airport ?? "ATL", setAirport };
}

// Period controls shared by chapters 5-8
export function Filters({ showMonth = true }) {
  const { year, setYear, month, setMonth } = useQ58();
  return (
    <div className="controls">
      <div className="chips">
        <span className="lab">Year</span>
        {["All", 2023, 2024, 2025].map(y => (
          <button key={y} className={`year ${y === year ? "on" : ""}`} onClick={() => setYear(y)}>{y}</button>
        ))}
      </div>
      {showMonth && (
        <label>
          Month
          <select value={month} onChange={e => setMonth(e.target.value === "All" ? "All" : Number(e.target.value))}>
            <option value="All">All months</option>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}
