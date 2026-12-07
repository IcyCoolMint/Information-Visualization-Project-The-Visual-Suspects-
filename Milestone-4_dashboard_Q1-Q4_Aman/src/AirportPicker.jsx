import { useEffect } from "react";
import { getTop50 } from "./data.js";
import { useTrip } from "./trip.jsx";

// Shared airport selector shown at the top of every chapter, so the choice can be changed anywhere.
export default function AirportPicker({ q1 }) {
  const { airport, setAirport } = useTrip();
  const top = getTop50(q1);
  const code = airport ?? top[0]?.iata;
  useEffect(() => { if (!airport && code) setAirport(code); }, [airport, code, setAirport]);
  const info = top.find(d => d.iata === code);
  return (
    <div className="controls airport-picker" role="group" aria-label="Your airport">
      <label>
        <span>Your airport</span>
        <select value={code} onChange={e => setAirport(e.target.value)}>
          {[...top].sort((a, b) => a.iata.localeCompare(b.iata)).map(d => (
            <option key={d.iata} value={d.iata}>{d.iata} ({d.name})</option>
          ))}
        </select>
      </label>
      <p className="note" aria-live="polite">
        Charts on this page are showing {code}{info ? ` (${info.name})` : ""}. Changing it here updates every chapter.
      </p>
    </div>
  );
}
