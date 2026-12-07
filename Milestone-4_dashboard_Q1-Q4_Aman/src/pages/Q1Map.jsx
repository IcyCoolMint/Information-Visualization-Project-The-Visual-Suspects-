import { useEffect, useMemo, useRef, useState } from "react";
import * as d3 from "d3";
import * as topojson from "topojson-client";
import us from "us-atlas/states-10m.json";
import { Caveat, Chapter, DataGate, Findings, Tip, useTip } from "../components.jsx";
import { fmt, getTop50, useData } from "../data.js";
import { useTrip } from "../trip.jsx";
import AirportPicker from "../AirportPicker.jsx";

const W = 975, H = 610;
const LEGEND = [200000, 1000000, 2000000];

function MapChart({ airports, mine }) {
  const svgRef = useRef(null);
  const zoomRef = useRef(null);
  const [t, setT] = useState(d3.zoomIdentity);
  const [hover, setHover] = useState(null);
  const { ref, tip, show, hide } = useTip();
  const k = t.k;

  const projection = useMemo(() => d3.geoAlbersUsa().scale(1300).translate([W / 2, H / 2]), []);
  const path = useMemo(() => d3.geoPath(projection), [projection]);
  const states = useMemo(() => topojson.feature(us, us.objects.states), []);
  const borders = useMemo(() => topojson.mesh(us, us.objects.states, (a, b) => a !== b), []);
  const radius = useMemo(
    () => d3.scaleSqrt().domain([0, d3.max(airports, d => d.total_flights)]).range([2, 20]),
    [airports]
  );
  const ordered = useMemo(() => [...airports].sort((a, b) => b.total_flights - a.total_flights), [airports]);

  useEffect(() => {
    const z = d3.zoom()
      .scaleExtent([1, 12])
      .translateExtent([[0, 0], [W, H]])
      .filter(e => (e.type !== "wheel" || e.ctrlKey || e.metaKey) && !e.button)
      .on("zoom", e => setT(e.transform));
    zoomRef.current = z;
    d3.select(svgRef.current).call(z);
  }, []);

  const zoomBy = f => d3.select(svgRef.current).transition().duration(300).call(zoomRef.current.scaleBy, f);
  const reset = () => d3.select(svgRef.current).transition().duration(400).call(zoomRef.current.transform, d3.zoomIdentity);

  return (
    <div className="chart-card" ref={ref}>
      <div className="chart-tools">
        <span className="hint">Drag to pan. Ctrl or ⌘ + scroll, or the buttons, to zoom. Hover an airport for details.</span>
        <span className="btns">
          <button onClick={() => zoomBy(1.6)} aria-label="Zoom in">+</button>
          <button onClick={() => zoomBy(1 / 1.6)} aria-label="Zoom out">−</button>
          <button onClick={reset}>Reset</button>
        </span>
      </div>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="chart map" role="img"
           aria-label="Map of the 50 busiest US airports, sized by scheduled flights">
        <g transform={t.toString()}>
          <path d={path(states)} className="state-fill" />
          <path d={path(borders)} className="state-line" strokeWidth={0.5 / k} />
          {ordered.map(d => {
            const p = projection([d.lon, d.lat]);
            if (!p) return null;
            const r = radius(d.total_flights) / Math.sqrt(k);
            const labelled = d.rank <= 10 || k >= 3 || hover === d.iata || d.iata === mine;
            return (
              <g key={d.iata} transform={`translate(${p[0]},${p[1]})`}
                 onMouseMove={e => {
                   setHover(d.iata);
                   show(e, <>
                     <b>{d.name} ({d.iata})</b>
                     <div>Rank #{d.rank} by volume</div>
                     <div>{fmt(d.total_flights)} flights, 2023-2025</div>
                     <div className="dim">{fmt(d.n_sched_arr)} arrivals, {fmt(d.n_sched_dep)} departures</div>
                   </>);
                 }}
                 onMouseLeave={() => { setHover(null); hide(); }}>
                <circle r={r} className={`airport ${hover === d.iata ? "on" : ""} ${d.iata === mine ? "mine" : ""}`} strokeWidth={1 / k} />
                {labelled && (
                  <text x={r + 3 / k} y={3 / k} fontSize={10 / k} strokeWidth={3 / k} className="map-label">{d.iata}</text>
                )}
              </g>
            );
          })}
        </g>
        {/* Legend sits outside the zoom group and shrinks with the circles, so it stays accurate at every zoom level */}
        <g transform={`translate(${W - 90},${H - 20})`}>
          {LEGEND.map(v => {
            const r = radius(v) / Math.sqrt(k);
            return (
              <g key={v}>
                <circle cy={-r} r={r} className="legend-ring" />
                <text x={34} y={-2 * r} className="legend-text">{v >= 1e6 ? `${v / 1e6}M` : `${v / 1e3}K`}</text>
              </g>
            );
          })}
          <text x={-26} y={14} className="legend-text">Scheduled flights</text>
        </g>
      </svg>
      <Tip tip={tip} />
    </div>
  );
}

export default function Q1Map() {
  const { airport } = useTrip();
  const state = useData(["q1_landscape.csv"]);
  return (
    <Chapter
      n={1}
      why="Before anyone gets blamed, we need the scene of the crime. Delays happen where flights pile up, so the map comes first."
      bridge="Now you know the crowd. A tempting suspect walks in: the airport is simply too busy. Chapter 2 puts that theory on trial."
      title="Meet the crowd you are flying into"
      lede="Your plane is not the only one in the sky. These are the 50 busiest US airports, and one of them is where your trip lands. Find yours on the map, then notice how few airports carry how much of the traffic."
    >
      <DataGate state={state}>
        {([raw]) => {
          const airports = getTop50(raw);
          const total = d3.sum(airports, d => d.total_flights);
          const topN = n => d3.sum(airports.slice(0, n), d => d.total_flights) / total;
          const east = d3.sum(airports.filter(d => d.lon > -100), d => d.total_flights) / total;
          const eastCount = airports.filter(d => d.lon > -100).length;
          const half = d3.cumsum(airports.map(d => d.total_flights)).findIndex(c => c >= total / 2) + 1;
          const mineRow = airports.find(d => d.iata === airport);
          const first = airports[0], last = airports[airports.length - 1];
          return (
            <>
              <AirportPicker q1={raw} />
              {mineRow && <p className="note">{mineRow.iata} ranks #{mineRow.rank} of 50 with {fmt(mineRow.total_flights)} scheduled flights. {mineRow.iata === "SJU" ? "San Juan is outside the map projection." : "Look for its gold circle on the map."}</p>}
              <MapChart airports={airports} mine={airport} />
              <p className="footnote">San Juan (SJU) is included in the statistics but lies outside this map projection.</p>
              <Findings items={[
                ...(mineRow ? [`Your airport, ${mineRow.name} (${mineRow.iata}), is #${mineRow.rank} of 50 with ${fmt(mineRow.total_flights)} scheduled flights. ${mineRow.iata === "SJU" ? "It is counted in the statistics but not drawn on the map." : "It is the gold circle on the map; circle area shows its flight volume."}`] : []),
                `Context for all 50 airports follows.`,
                `Traffic is lopsided. Just ${half} of the 50 airports handle half of all ${(total / 1e6).toFixed(1)} million scheduled flights, and the 10 busiest handle ${(topN(10) * 100).toFixed(0)}% (the top 5 alone, ${(topN(5) * 100).toFixed(0)}%).`,
                `${first.name} (${first.iata}) leads with ${fmt(first.total_flights)} flights. The 50th airport, ${last.iata}, has ${fmt(last.total_flights)}, ${(first.total_flights / last.total_flights).toFixed(1)}× fewer, so "top 50" hides a huge range in how crowded these airports are.`,
                `The country splits east and west. ${eastCount} of the 50 airports lie east of 100°W and carry ${(east * 100).toFixed(0)}% of the flights. Zoom into the Northeast corridor to see EWR, JFK, LGA and PHL packed into one region.`
              ]} />
              <Caveat>
                Volume counts scheduled arrivals plus departures, so a connecting hub is counted for both legs of every trip. Circle area, not width, encodes volume.
              </Caveat>
            </>
          );
        }}
      </DataGate>
    </Chapter>
  );
}