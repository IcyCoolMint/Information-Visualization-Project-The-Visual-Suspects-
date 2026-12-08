import { useMemo, useState } from "react";
import * as d3 from "d3";
import * as topojson from "topojson-client";
import states from "us-atlas/states-10m.json";
import { Caveat, Chapter, DataGate, Findings, Tip, useTip } from "../components.jsx";
import { fmt, useData } from "../data.js";
import { routeInference } from "../inference.js";
import { airportStats, delayColor, fmtSigned, hotspotSet, periodFilter, periodText, routeData } from "../q58/analysis.js";
import { Filters, useAirport, useQ58 } from "../q58/shared.jsx";

const W = 1260, H = 610;
const projection = d3.geoAlbersUsa().scale(1300).translate([487.5, 305]);
const geo = d3.geoPath(projection);
const stateShapes = geo(topojson.feature(states, states.objects.states));
const stateBorders = geo(topojson.mesh(states, states.objects.states, (a, b) => a !== b));
const fmt1 = d3.format(".1f");

export default function Q6Routes() {
  const state = useData(["T0_airports.csv", "T1_airport_month.csv", "T4_route_month.csv"]);
  return (
    <Chapter
      n={6}
      title="Which routes carry the delays?"
      lede="Each arc is a route. Its colour is the mean arrival delay and its width is the number of completed arrivals. Hotspot airports are ringed."
      why="Chapter 5 showed when delays build. Next: are they spread evenly across the network, or do they cluster around a few airports?"
      bridge="Clustering on the map does not tell us whether the busiest routes are also the worst. Next we plot every route."
    >
      <DataGate state={state}>{([t0, t1, t4]) => <Body t0={t0} t1={t1} t4={t4} />}</DataGate>
    </Chapter>
  );
}

function Body({ t0, t1, t4 }) {
  const { year, month, minFlights, setMinFlights, topK, setTopK, brushed } = useQ58();
  const { airport } = useAirport();
  const [hover, setHover] = useState(null);
  const { ref, tip, show, hide } = useTip();

  const names = useMemo(() => new Map(t0.map(d => [d.iata, d])), [t0]);
  const inPeriod = useMemo(() => periodFilter(year, month), [year, month]);
  const stats = useMemo(() => airportStats(t1.filter(inPeriod), names), [t1, inPeriod, names]);
  const hotspots = useMemo(() => hotspotSet(stats), [stats]);
  const { eligible } = useMemo(() => routeData(t4, inPeriod, hotspots, minFlights), [t4, inPeriod, hotspots, minFlights]);
  const top = useMemo(() => d3.sort(eligible, d => -d.mean).slice(0, topK), [eligible, topK]);
  const inf = useMemo(() => routeInference(eligible, topK), [eligible, topK]);
  const coords = useMemo(() => new Map(stats.map(d => [d.iata, [d.lon, d.lat]])), [stats]);
  const period = periodText(year, month);

  const arcPath = d => {
    const p0 = projection(coords.get(d.origin)), p1 = projection(coords.get(d.dest));
    if (!p0 || !p1) return null;
    const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
    return `M${p0[0]},${p0[1]}Q${mx - dy * 0.2},${my + dx * 0.2} ${p1[0]},${p1[1]}`;
  };
  const width = d3.scaleSqrt().domain(d3.extent(top, d => d.n_arrived)).range([1.2, 6]);
  const shownAirports = stats.filter(d => projection([d.lon, d.lat]));
  const listed = top.slice(0, 15);
  const hotPct = eligible.length ? d3.format(".0%")(inf.hotCount / eligible.length) : "0%";
  const airportRoutes = eligible.filter(d => d.origin === airport || d.dest === airport);
  const unmapped = top.filter(d => !arcPath(d)).length;

  const findings = [];
  const mineWorst = d3.greatest(airportRoutes, d => d.mean);
  if (mineWorst) findings.push(`${airport}${shownAirports.some(d => d.iata === airport) ? " (gold ring)" : " (outside the map projection)"} appears in ${fmt(airportRoutes.length)} eligible routes. Its most delayed is ${mineWorst.origin} to ${mineWorst.dest}, with a mean of ${fmtSigned(mineWorst.mean)} min over ${fmt(mineWorst.n_arrived)} arrivals.`);
  if (inf.reason) findings.push(inf.reason);
  else {
    findings.push(`${fmt(inf.hotCount)} of ${fmt(eligible.length)} routes (${hotPct}) touch a top-10 hotspot.`);
    findings.push(`${inf.topHotCount} of the ${inf.topCount} most delayed routes touch a hotspot. Chance alone would give about ${inf.expected.toFixed(1)}.`);
    if (inf.lower !== undefined) {
      findings.push(`Hotspot routes average ${fmtSigned(inf.hotMean - inf.otherMean)} min compared with other routes (approximate 95% interval ${fmtSigned(inf.lower)} to ${fmtSigned(inf.upper)} min).`);
    }
  }

  return (
    <>
      <Filters />
      <div className="controls">
        <label>
          Min. completed arrivals per route: {fmt(minFlights)}
          <input type="range" min={50} max={5000} step={50} value={minFlights} onChange={e => setMinFlights(Number(e.target.value))} />
        </label>
        <label>
          Top K routes on the map: {topK}
          <input type="range" min={5} max={60} step={1} value={topK} onChange={e => setTopK(Number(e.target.value))} />
        </label>
      </div>
      <p className="note">{airport} appears in {fmt(airportRoutes.length)} eligible routes in {period}. The gold ring marks it on the map when it is inside the projection; the map and ranking show the most delayed routes across all airports.</p>
      <div className="chart-card" ref={ref}>
        {eligible.length === 0 ? (
          <p className="status">No routes reach the minimum count. Lower the slider above.</p>
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: "100%", height: "auto", fontFamily: "sans-serif" }} role="img"
            aria-label="Map of the most delayed routes">
            <path d={stateShapes} fill="#f2f0ea" />
            <path d={stateBorders} fill="none" stroke="#fff" />
            <text x={10} y={20} fontSize={13} fontWeight="bold">
              {`${top.length} most delayed of ${fmt(eligible.length)} routes with at least ${fmt(minFlights)} arrivals, ${period}`}
            </text>
            {unmapped > 0 && <text x={10} y={37} fontSize={11} fill="#555">{`${unmapped} of these routes involve SJU and appear in the ranking (†) but are not drawn.`}</text>}

            {shownAirports.map(d => {
              const [cx, cy] = projection([d.lon, d.lat]);
              return <circle key={d.iata} cx={cx} cy={cy} r={3} fill="#777" />;
            })}
            {shownAirports.filter(d => hotspots.has(d.iata)).map(d => {
              const [cx, cy] = projection([d.lon, d.lat]);
              return <circle key={`h${d.iata}`} cx={cx} cy={cy} r={9} fill="none" stroke="#000" strokeWidth={1.8} />;
            })}
            {shownAirports.filter(d => d.iata === airport).map(d => {
              const [cx, cy] = projection([d.lon, d.lat]);
              return <circle key={`selected-${d.iata}`} cx={cx} cy={cy} r={13} fill="none" stroke="#f5b301" strokeWidth={3} />;
            })}

            {top.filter(d => brushed.has(d.key)).map(d => (
              <path key={`b${d.key}`} d={arcPath(d)} fill="none" stroke="#000" strokeWidth={width(d.n_arrived) + 3} />
            ))}
            {top.map(d => (
              <path key={d.key} d={arcPath(d)} fill="none" stroke={delayColor(d.mean)} strokeWidth={width(d.n_arrived)}
                opacity={hover == null || hover === d.key ? 0.85 : 0.08} style={{ cursor: "pointer" }}
                onMouseEnter={() => setHover(d.key)}
                onMouseMove={e => show(e, <><b>{d.origin} to {d.dest}</b><br />completed arrivals: {fmt(d.n_arrived)}<br />mean delay: {fmt1(d.mean)} min<br />delayed (15+): {fmt1(d.share)}%</>)}
                onMouseLeave={() => { setHover(null); hide(); }} />
            ))}

            <g transform="translate(1000,40)">
              <text fontWeight="bold" fontSize={12}>Most delayed routes</text>
              {listed.map((d, i) => (
                <g key={d.key} transform={`translate(0,${20 + i * 36})`} style={{ cursor: "pointer" }}
                  onMouseEnter={() => setHover(d.key)} onMouseLeave={() => setHover(null)}>
                  <rect width={250} height={33} fill={hover === d.key ? "#ffe9a8" : "#fff"} stroke="#ddd" />
                  <rect width={8} height={33} fill={delayColor(d.mean)} />
                  <text x={14} y={14} fontSize={12} fontWeight="bold">{`${i + 1}. ${d.origin} to ${d.dest}${d.hot ? "  (touches hotspot)" : ""}${arcPath(d) ? "" : " †"}`}</text>
                  <text x={14} y={28} fontSize={10}>{`mean ${fmtSigned(d.mean)} min | ${fmt1(d.share)}% delayed | n=${fmt(d.n_arrived)}`}</text>
                </g>
              ))}
              {listed.some(d => !arcPath(d)) && <text y={32 + listed.length * 36} fontSize={10} fill="#555">† listed but not drawn: outside the map projection (SJU)</text>}
            </g>

            <defs>
              <linearGradient id="routegrad">
                {d3.range(0, 11).map(i => <stop key={i} offset={`${i * 10}%`} stopColor={delayColor(-10 + i * 3)} />)}
              </linearGradient>
            </defs>
            <text x={20} y={562} fontSize={10}>Mean arrival delay (arc width = arrivals)</text>
            <rect x={20} y={570} width={200} height={10} fill="url(#routegrad)" />
            {[[-10, "-10 min"], [0, "0"], [20, "+20 min"]].map(([v, t]) => (
              <text key={t} x={20 + (v + 10) / 30 * 200} y={594} fontSize={10} textAnchor="middle">{t}</text>
            ))}
          </svg>
        )}
        <Tip tip={tip} />
      </div>
      <p className="footnote">San Juan (SJU) is outside the map projection. Routes involving SJU remain in the ranking and calculations but cannot be drawn as arcs. {unmapped} of the current top {top.length} routes cannot be mapped. Only selected routes that are also in the current top {topK} are outlined.</p>
      {eligible.length > 0 && <Findings title="What the data shows (your airport first, then all eligible routes)" items={findings} />}
      <Caveat>
        Hotspots are the 10 airports with the highest mean arrival delay in the selected period. A route touching a hotspot is a pattern, not proof that the airport causes the delay.
        The interval is approximate and needs at least 30 routes in each group.
      </Caveat>
    </>
  );
}
