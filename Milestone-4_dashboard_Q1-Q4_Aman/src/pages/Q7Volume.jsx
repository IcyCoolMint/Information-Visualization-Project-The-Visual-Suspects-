import { useEffect, useMemo, useRef } from "react";
import * as d3 from "d3";
import { Caveat, Chapter, DataGate, Findings, Tip, useTip } from "../components.jsx";
import { fmt, useData } from "../data.js";
import { correlationInference } from "../inference.js";
import { airportStats, fmtSigned, hotspotSet, periodFilter, periodText, routeData } from "../q58/analysis.js";
import { Filters, useAirport, useQ58 } from "../q58/shared.jsx";

const W = 960, H = 520, M = { t: 20, r: 30, b: 60, l: 70 };

export default function Q7Volume() {
  const state = useData(["T0_airports.csv", "T1_airport_month.csv", "T4_route_month.csv"]);
  return (
    <Chapter
      n={7}
      title="Do busy routes run later?"
      lede="Each dot is a route. Do routes with more arrivals have higher or lower mean delay? The x-axis is on a log scale."
      why="Chapter 6 ranked routes by delay but not by volume. This checks whether busy routes are the late ones, so we know what the map was showing."
      bridge="Volume does not explain much of the spread. Next we ask what drives the failures behind those delays: cancellations, diversions, and the five delay causes."
    >
      <DataGate state={state}>{([t0, t1, t4]) => <Body t0={t0} t1={t1} t4={t4} />}</DataGate>
    </Chapter>
  );
}

function Body({ t0, t1, t4 }) {
  const { year, month, minFlights, brushed, setBrushed } = useQ58();
  const { airport } = useAirport();
  const { ref, tip, show, hide } = useTip();
  const gRef = useRef(null);
  const brushRef = useRef(null);

  const names = useMemo(() => new Map(t0.map(d => [d.iata, d])), [t0]);
  const inPeriod = useMemo(() => periodFilter(year, month), [year, month]);
  const hotspots = useMemo(() => hotspotSet(airportStats(t1.filter(inPeriod), names)), [t1, inPeriod, names]);
  const { eligible } = useMemo(() => routeData(t4, inPeriod, hotspots, minFlights), [t4, inPeriod, hotspots, minFlights]);

  const points = useMemo(() => eligible.map(d => ({ ...d, lx: Math.log10(d.n_arrived) })), [eligible]);
  const x = useMemo(() => d3.scaleLog().domain(d3.extent(points, d => d.n_arrived) || [1, 10]).range([M.l, W - M.r]).nice(), [points]);
  const y = useMemo(() => {
    const [lo, hi] = d3.extent(points, d => d.mean);
    return d3.scaleLinear().domain([Math.min(lo ?? 0, 0), Math.max(hi ?? 0, 0)]).range([H - M.b, M.t]).nice();
  }, [points]);

  useEffect(() => {
    const keys = new Set(points.map(p => p.key));
    setBrushed(previous => {
      const current = new Set([...previous].filter(key => keys.has(key)));
      return current.size === previous.size ? previous : current;
    });
  }, [points, setBrushed]);

  useEffect(() => {
    if (!gRef.current || !points.length) return;
    const g = d3.select(gRef.current);
    const brush = d3.brush().extent([[M.l, M.t], [W - M.r, H - M.b]]).on("end", ({ selection }) => {
      if (!selection) return setBrushed(new Set());
      const [[x0, y0], [x1, y1]] = selection;
      setBrushed(new Set(points.filter(p => {
        const px = x(p.n_arrived), py = y(p.mean);
        return px >= x0 && px <= x1 && py >= y0 && py <= y1;
      }).map(p => p.key)));
    });
    brushRef.current = brush;
    g.call(brush);
    g.on("mousemove.tooltip", e => {
      if (e.buttons) return;
      const [px, py] = d3.pointer(e, gRef.current.ownerSVGElement);
      const nearest = d3.least(points, p => (x(p.n_arrived) - px) ** 2 + (y(p.mean) - py) ** 2);
      if (nearest && (x(nearest.n_arrived) - px) ** 2 + (y(nearest.mean) - py) ** 2 <= 64) {
        show(e, <><b>{nearest.origin} to {nearest.dest}</b><br />arrivals: {fmt(nearest.n_arrived)}<br />mean delay: {fmtSigned(nearest.mean)} min</>);
      } else {
        hide();
      }
    }).on("mouseleave.tooltip", hide);
    return () => { g.on(".tooltip", null); g.selectAll("*").remove(); };
  }, [points, x, y, setBrushed, show, hide]);

  const inf = useMemo(() => correlationInference(points.map(p => [p.lx, p.mean])), [points]);
  const meanWeighted = d3.sum(points, p => p.mean * p.n_arrived) / d3.sum(points, p => p.n_arrived);
  const period = periodText(year, month);
  const airportRoutes = points.filter(p => p.origin === airport || p.dest === airport);

  const findings = [];
  if (inf.reason) findings.push(inf.reason);
  else {
    findings.push(`Across ${fmt(inf.n)} routes, the correlation between log arrivals and mean delay is r = ${inf.r.toFixed(2)} (r² = ${(inf.r ** 2).toFixed(2)}).`);
    findings.push(`The approximate 95% interval for r is ${inf.lower.toFixed(2)} to ${inf.upper.toFixed(2)}.`);
  }
  if (points.length) findings.push(`The arrival-weighted mean delay is ${fmtSigned(meanWeighted)} min.`);
  if (airportRoutes.length) findings.unshift(`${airport} appears in ${fmt(airportRoutes.length)} eligible routes (gold outlines). Their arrival-weighted mean delay is ${fmtSigned(d3.sum(airportRoutes, p => p.mean * p.n_arrived) / d3.sum(airportRoutes, p => p.n_arrived))} min, against ${fmtSigned(meanWeighted)} min across all eligible routes.`);

  if (!points.length) return <><Filters /><p className="status">No routes reach the minimum count. Lower it in Chapter 6.</p></>;

  const ticksX = x.ticks(6).filter(t => [1, 2, 5].includes(t / (10 ** Math.floor(Math.log10(t)))));
  return (
    <>
      <Filters />
      <p className="note">{airport} appears in {fmt(airportRoutes.length)} eligible routes, marked by gold outlines. The correlation below uses all eligible routes.</p>
      <p className="note">Drag a box over the dots to select routes. Selected routes are outlined on the Chapter 6 map only if they are in its top K. Currently {fmt(brushed.size)} selected. Period: {period}. Routes with at least {fmt(minFlights)} arrivals.</p>
      <div className="controls"><button type="button" disabled={!brushed.size} onClick={() => d3.select(gRef.current).call(brushRef.current.move, null)}>Clear route selection</button></div>
      <div className="chart-card" ref={ref}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: "100%", height: "auto", fontFamily: "sans-serif" }} role="img"
          aria-label="Scatter of route arrivals against mean delay">
          {y.ticks(6).map(t => (
            <g key={t} transform={`translate(0,${y(t)})`}>
              <line x1={M.l} x2={W - M.r} stroke="#eee" />
              <text x={M.l - 8} dy="0.32em" textAnchor="end" fontSize={11}>{t}</text>
            </g>
          ))}
          {ticksX.map(t => (
            <g key={t} transform={`translate(${x(t)},0)`}>
              <line y1={M.t} y2={H - M.b} stroke="#f4f4f4" />
              <text y={H - M.b + 18} textAnchor="middle" fontSize={11}>{fmt(t)}</text>
            </g>
          ))}
          <line x1={M.l} x2={W - M.r} y1={y(0)} y2={y(0)} stroke="#999" />
          <text x={(M.l + W - M.r) / 2} y={H - 12} textAnchor="middle" fontSize={12}>Completed arrivals per route (log scale)</text>
          <text transform={`translate(18,${(M.t + H - M.b) / 2}) rotate(-90)`} textAnchor="middle" fontSize={12}>Mean arrival delay (min)</text>
          <line x1={M.l} x2={W - M.r} y1={y(meanWeighted)} y2={y(meanWeighted)} stroke="#555" strokeDasharray="6 4" />
          <text x={W - M.r} y={y(meanWeighted) - 6} textAnchor="end" fontSize={11}>arrival-weighted mean</text>

          {points.map(p => {
            const cx = x(p.n_arrived), cy = y(p.mean), sel = brushed.has(p.key);
            const mine = p.origin === airport || p.dest === airport;
            const common = { fill: sel ? "#d62728" : (p.hot ? "#1f4e79" : "#9ab"), fillOpacity: 0.7, stroke: mine ? "#e5a900" : sel ? "#000" : "none", strokeWidth: mine ? 2 : 1 };
            return p.hot
              ? <circle key={p.key} cx={cx} cy={cy} r={sel ? 5 : 3.5} {...common} />
              : <path key={p.key} transform={`translate(${cx},${cy})`} d="M0,-4L4,3L-4,3Z" {...common} />;
          })}
          <g ref={gRef} />
        </svg>
        <Tip tip={tip} />
        <p className="note">Circles are routes touching a hotspot. Triangles are other routes.</p>
      </div>
      <Findings title="What the data shows (your airport first, then all eligible routes)" items={findings} />
      <Caveat>
        The correlation describes all eligible routes in this period, not only brushed routes. It does not show that volume causes delay. The interval is approximate.
      </Caveat>
    </>
  );
}
