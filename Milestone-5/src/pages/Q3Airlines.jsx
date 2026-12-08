import { useMemo, useState } from "react";
import * as d3 from "d3";
import { Caveat, Chapter, DataGate, Findings, LegacyDelayWarning, Tip, useTip } from "../components.jsx";
import { carrierName, fmt, getTop50, useData } from "../data.js";
import { useTrip } from "../trip.jsx";
import AirportPicker from "../AirportPicker.jsx";

const W = 975, M = { top: 95, right: 70, bottom: 65, left: 215 }, BAR = 36;
const RED = "#c8352b", BLUE = "#2563eb";

function AirlineChart({ airport, rows, airportMean }) {
  const { ref, tip, show, hide } = useTip();
  if (rows.length === 0) return <p className="status">Select at least one airline.</p>;
  const H = M.top + rows.length * BAR + M.bottom;
  const x = d3.scaleLinear()
    .domain(d3.extent([0, airportMean, ...rows.map(d => d.mean_arr_delay)])).nice()
    .range([M.left, W - M.right]);
  const y = d3.scaleBand().domain(rows.map(d => d.airline)).range([M.top, H - M.bottom]).padding(0.25);
  const lo = d3.min(rows, d => d.mean_arr_delay), hi = d3.max(rows, d => d.mean_arr_delay);

  return (
    <div className="chart-card" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart">
        <text x={W / 2} y={28} textAnchor="middle" className="chart-title big">Mean arrival delay by airline at {airport}, 2023-2025</text>
        <text x={W / 2} y={49} textAnchor="middle" className="sub">Carrier means range from {lo.toFixed(1)} to {hi.toFixed(1)} min, shown relative to the airport average</text>
        <g transform="translate(0,60)" className="legend-text">
          <rect x={M.left} width={12} height={12} fill={RED} fillOpacity={0.85} />
          <text x={M.left + 18} y={10}>Worse than airport average</text>
          <rect x={M.left + 175} width={12} height={12} fill={BLUE} fillOpacity={0.85} />
          <text x={M.left + 193} y={10}>Better than airport average</text>
        </g>
        {x.ticks(8).map(v => (
          <g key={v}>
            <line x1={x(v)} x2={x(v)} y1={M.top} y2={H - M.bottom} className="grid" />
            <text x={x(v)} y={H - M.bottom + 18} textAnchor="middle" className="tick">{v}</text>
          </g>
        ))}
        <text x={(M.left + W - M.right) / 2} y={H - 28} textAnchor="middle" className="axis-title">Mean arrival delay (min)</text>
        {rows.map(d => {
          const worse = d.mean_arr_delay > airportMean;
          const x0 = x(airportMean), x1 = x(d.mean_arr_delay);
          return (
            <g key={d.airline} transform={`translate(0,${y(d.airline)})`}
               onMouseMove={e => show(e, <>
                 <b>{carrierName(d.airline)} at {airport}</b>
                 <div>{fmt(d.n_arrived)} arrivals ({d.pct_of_airport.toFixed(1)}% of the airport)</div>
                 <div>Delayed 15+ min: {d.share_delayed.toFixed(1)}% ({fmt(d.n_delayed15)})</div>
                 <div>Mean delay: {d.mean_arr_delay.toFixed(1)} min</div>
                 <div className="dim">Airport average: {airportMean.toFixed(1)} min</div>
               </>)}
               onMouseLeave={hide}>
              <rect x={Math.min(x0, x1)} width={Math.abs(x1 - x0)} height={y.bandwidth()} fill={worse ? RED : BLUE} fillOpacity={0.85} className="bar" />
              <text x={worse ? x1 + 5 : x1 - 5} y={y.bandwidth() / 2 + 4} textAnchor={worse ? "start" : "end"} className="val">{d.mean_arr_delay.toFixed(1)}</text>
              <text x={M.left - 10} y={y.bandwidth() / 2 - 1} textAnchor="end" className="row-name">{carrierName(d.airline)}</text>
              <text x={M.left - 10} y={y.bandwidth() / 2 + 11} textAnchor="end" className="row-sub">
                n = {fmt(d.n_arrived)} ({d.pct_of_airport.toFixed(0)}% of flights)
              </text>
            </g>
          );
        })}
        <line x1={x(airportMean)} x2={x(airportMean)} y1={M.top - 8} y2={H - M.bottom} className="refline dark" />
        <text x={x(airportMean)} y={M.top - 14} textAnchor="middle" className="ref-text dark">Airport average (weighted mean): {airportMean.toFixed(1)} min</text>
      </svg>
      <Tip tip={tip} />
    </div>
  );
}

export default function Q3Airlines() {
  const state = useData(["q1_landscape.csv", "q2_hotspots.csv", "q3_airline_performance.csv"]);
  const { airport } = useTrip();
  return (
    <Chapter
      n={3}
      why="Chapter 2 ranked buildings, but you board an airline, not a building. Splitting an airport by carrier shows whether delay is shared evenly or sits with a few airlines."
      bridge="Even at the same airport, delay can vary over time. Chapter 4 checks the calendar."
      title="Suspect 2: is it your airline?"
      lede="You did not just pick an airport, you picked a carrier. Choose an airport, then see how each airline compares with that airport's own average. Bars to the right are later than average, bars to the left beat it."
    >
      <LegacyDelayWarning />
      <DataGate state={state}>
        {([q1, q2, q3]) => (
          <>
            <Body key={airport} q1={q1} q2={q2} q3={q3} />
          </>
        )}
      </DataGate>
    </Chapter>
  );
}

function Body({ q1, q2, q3 }) {
  const top50 = useMemo(() => new Set(getTop50(q1).map(d => d.iata)), [q1]);
  const order = useMemo(
    () => q2.filter(d => top50.has(d.iata)).sort((a, b) => b.mean_arr_delay - a.mean_arr_delay),
    [q2, top50]
  );
  const scoped = useMemo(() => q3.filter(d => top50.has(d.airport)), [q3, top50]);
  const trip = useTrip();
  const across = useMemo(() => {
    const per = d3.groups(scoped.filter(d => d.n_arrived >= 1000), d => d.airport).map(([ap, v]) => {
      const tot = d3.sum(v, d => d.n_arrived), m = d3.sum(v, d => d.mean_arr_delay * d.n_arrived) / tot;
      const big = d3.greatest(v, d => d.n_arrived), worst = d3.greatest(v, d => d.mean_arr_delay), best = d3.least(v, d => d.mean_arr_delay);
      return { ap, big, worst, m, spread: worst.mean_arr_delay - best.mean_arr_delay };
    });
    return {
      n: per.length,
      same: per.filter(d => d.big.airline === d.worst.airline).length,
      bigBetter: per.filter(d => d.big.mean_arr_delay < d.m).length,
      spread: d3.median(per, d => d.spread)
    };
  }, [scoped]);
  const airport = trip.airport;
  const [off, setOff] = useState(new Set());
  const [sort, setSort] = useState("volume");

  const all = scoped.filter(d => d.airport === airport);
  const total = d3.sum(all, d => d.n_arrived);
  const airportMean = d3.sum(all, d => d.mean_arr_delay * d.n_arrived) / total;
  const eligible = all
    .filter(d => d.n_arrived >= 1000)
    .sort((a, b) => b.n_arrived - a.n_arrived)
    .slice(0, 10)
    .map(d => ({ ...d, pct_of_airport: (d.n_arrived / total) * 100 }));
  const hidden = all.filter(d => d.n_arrived < 1000).length;
  const rows = eligible
    .filter(d => !off.has(d.airline))
    .sort(sort === "volume" ? (a, b) => b.n_arrived - a.n_arrived : (a, b) => b.mean_arr_delay - a.mean_arr_delay);

  const biggest = eligible[0];
  const worstRate = [...eligible].sort((a, b) => b.mean_arr_delay - a.mean_arr_delay)[0];
  const best = [...eligible].sort((a, b) => a.mean_arr_delay - b.mean_arr_delay)[0];
  const rank = order.findIndex(d => d.iata === airport) + 1;

  const toggle = a => setOff(prev => { const n = new Set(prev); n.has(a) ? n.delete(a) : n.add(a); return n; });

  return (
    <>
      <div className="controls">
        <label>
          <span>Order bars by</span>
          <select value={sort} onChange={e => setSort(e.target.value)}>
            <option value="volume">Flight volume (steady order)</option>
            <option value="delay">Mean delay (worst first)</option>
          </select>
        </label>
        <fieldset>
          <legend>Filter airlines</legend>
          {eligible.map(d => (
            <label key={d.airline} className="check">
              <input type="checkbox" checked={!off.has(d.airline)} onChange={() => toggle(d.airline)} /> {carrierName(d.airline)}
            </label>
          ))}
        </fieldset>
      </div>

      {biggest && <p className="note">At {airport}, eligible carrier means range from {best.mean_arr_delay.toFixed(1)} to {worstRate.mean_arr_delay.toFixed(1)} minutes. The dashed line marks the airport average; the airline filters can hide bars.</p>}
      <AirlineChart airport={airport} rows={rows} airportMean={airportMean} />
      <p className="footnote">
        Reporting carrier. Up to 10 carriers with at least 1,000 arrivals are shown; {hidden} smaller carrier(s) at {airport} are hidden.
      </p>

      {biggest && (
        <Findings title={`What the data shows at ${airport}`} items={[
          `At ${airport}, the dashed line marks the carrier-weighted mean of ${airportMean.toFixed(1)} min, #${rank} of ${order.length} airports for mean delay. The largest carrier, ${carrierName(biggest.airline)}, has ${biggest.pct_of_airport.toFixed(0)}% of arrivals and a mean of ${biggest.mean_arr_delay.toFixed(1)} min.`,
          worstRate.airline === biggest.airline
            ? `${carrierName(worstRate.airline)} is both the largest carrier and the one with the highest mean delay here, so volume and rate point the same way.`
            : `${carrierName(worstRate.airline)} has the highest mean delay (${worstRate.mean_arr_delay.toFixed(1)} min) but only ${worstRate.pct_of_airport.toFixed(0)}% of flights, so it moves the airport average far less than the bar suggests.`,
          `Observed carrier means differ by ${(worstRate.mean_arr_delay - best.mean_arr_delay).toFixed(1)} minutes, from ${carrierName(best.airline)} (${best.mean_arr_delay.toFixed(1)}) to ${carrierName(worstRate.airline)} (${worstRate.mean_arr_delay.toFixed(1)}). Route mix and scheduled arrival times may differ by carrier, so this does not show what would happen if you switched airlines.`
        ]} />
      )}
      <Findings title="Context: all 50 airports" items={[
        `Inside a single airport, the highest and lowest carrier means differ by ${across.spread.toFixed(0)} minutes (median across airports).`,
        `The largest carrier has the highest observed mean delay at ${across.same} of ${across.n} airports, and is below the airport mean at ${across.bigBetter}.`
      ]} />
      <Caveat>
        These are observed carrier differences, not evidence of what would happen if a traveler switched airlines. Carriers may fly different routes and schedules. Means also hide how many flights arrive early; use the hover details alongside the bars.
      </Caveat>
    </>
  );
}