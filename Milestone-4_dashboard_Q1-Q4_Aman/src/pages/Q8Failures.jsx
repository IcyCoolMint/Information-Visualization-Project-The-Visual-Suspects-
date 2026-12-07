import { useMemo } from "react";
import * as d3 from "d3";
import { Caveat, Chapter, DataGate, Findings, Tip, useTip } from "../components.jsx";
import { fmt, useData } from "../data.js";
import { airportStats, CAUSE_COLORS, causeShares, failureData, fitSegment, linearFit, periodFilter, periodText } from "../q58/analysis.js";
import { Filters, useAirport, useQ58 } from "../q58/shared.jsx";

const W = 460, H = 360, M = { t: 16, r: 16, b: 46, l: 56 };
const MODES = ["Airport", "Airline", "Month"];

export default function Q8Failures() {
  const state = useData(["T0_airports.csv", "T1_airport_month.csv", "T2_airport_airline_month.csv"]);
  return (
    <Chapter
      n={8}
      title="What fails, and why?"
      lede="Cancellations and diversions against delay, grouped by airport, airline, or month. Below that, the five causes of delay for your airport compared with all airports together."
      why="Chapters 5 to 7 showed when and where delays happen. This chapter asks whether delay goes with cancellations and diversions, and what kind of delay it is."
      bridge="This is the last chapter. Return to the overview to see the full investigation, or pick another airport to test the pattern."
    >
      <DataGate state={state}>{([t0, t1, t2]) => <Body t0={t0} t1={t1} t2={t2} />}</DataGate>
    </Chapter>
  );
}

function Body({ t0, t1, t2 }) {
  const { year, month, q8mode, setQ8mode } = useQ58();
  const { airport } = useAirport();
  const effectiveMonth = q8mode === "Month" ? "All" : month;
  const inPeriod = useMemo(() => periodFilter(year, effectiveMonth), [year, effectiveMonth]);
  const rows = useMemo(() => failureData(q8mode, { T1: t1, T2: t2, inPeriod, year }), [q8mode, t1, t2, inPeriod, year]);
  const names = useMemo(() => new Map(t0.map(d => [d.iata, d])), [t0]);
  const stats = useMemo(() => airportStats(t1.filter(inPeriod), names), [t1, inPeriod, names]);
  const period = periodText(year, effectiveMonth);

  const cancelFit = useMemo(() => linearFit(rows.map(r => [r.cancel, r.delay])), [rows]);
  const divertFit = useMemo(() => linearFit(rows.map(r => [r.divert, r.delay])), [rows]);

  const me = stats.find(s => s.iata === airport);
  const pooled = useMemo(() => {
    const sum = k => d3.sum(stats, s => s[k]);
    return { min_carrier: sum("min_carrier"), min_weather: sum("min_weather"), min_nas: sum("min_nas"), min_security: sum("min_security"), min_late_aircraft: sum("min_late_aircraft") };
  }, [stats]);
  const mine = me && (me.min_carrier + me.min_weather + me.min_nas + me.min_security + me.min_late_aircraft) > 0 ? causeShares(me) : null;
  const all = causeShares(pooled);
  const label = q8mode === "Airline" ? "airline" : q8mode === "Month" ? "month" : "airport";

  const findings = [
    `Across ${fmt(rows.length)} ${label}s, delay and cancellations are ${cancelFit ? `linked with a slope of ${cancelFit.slope.toFixed(2)} points per point of cancellation (r = ${cancelFit.r.toFixed(2)})` : "not measurable here"}.`,
    `Delay and diversions: ${divertFit ? `slope ${divertFit.slope.toFixed(2)}, r = ${divertFit.r.toFixed(2)}` : "not measurable here"}.`
  ];
  if (mine) {
    const top = d3.greatest(mine, c => c.pct);
    findings.unshift(`At ${airport}, ${top.label.toLowerCase()} accounts for ${top.pct.toFixed(0)}% of reported cause minutes. Across all airports the largest is ${d3.greatest(all, c => c.pct).label.toLowerCase()} (${d3.greatest(all, c => c.pct).pct.toFixed(0)}%).`);
  }

  return (
    <>
      <Filters showMonth={q8mode !== "Month"} />
      <div className="chips">
        <span className="lab">Group by</span>
        {MODES.map(m => (
          <button key={m} className={`year ${m === q8mode ? "on" : ""}`} onClick={() => setQ8mode(m)}>{m}</button>
        ))}
      </div>
      <p className="note">{period}. {q8mode === "Month" ? "Month mode groups by calendar month across the selected year." : q8mode === "Airline" ? "Airlines with fewer than 1,000 scheduled arrivals are excluded." : "Airports with no scheduled arrivals are excluded."}</p>
      {mine && <p className="note">At {airport}, {d3.greatest(mine, c => c.pct).label.toLowerCase()} accounts for {d3.greatest(mine, c => c.pct).pct.toFixed(0)}% of reported cause minutes in the selected period. Compare the solid {airport} bars with the hatched all-airport bars below.</p>}

      <div className="fail-panels" style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
        <Scatter title="Cancellations against delay" rows={rows} xKey="cancel" xLabel="Cancelled (% of scheduled)" fit={cancelFit} highlight={q8mode === "Airport" ? airport : null} label={label} />
        <Scatter title="Diversions against delay" rows={rows} xKey="divert" xLabel="Diverted (% of scheduled)" fit={divertFit} highlight={q8mode === "Airport" ? airport : null} label={label} />
      </div>

      <section className="chart-card" style={{ marginTop: 16 }}>
        <h2>Causes of delay: {airport} against all airports</h2>
        {!mine ? <p className="status">No reported cause minutes for {airport} in this period.</p> : <CauseBars mine={mine} all={all} airport={airport} />}
      </section>

      <Findings title="What the data shows (current selection)" items={findings} />
      <Caveat>
        Delay share uses completed arrivals; cancellation and diversion shares use scheduled arrivals. Cause bars show shares of reported cause minutes, not shares of all flights. The fitted lines show association across groups, not a cause of delay.
        Month mode ignores the month filter.
      </Caveat>
    </>
  );
}

function Scatter({ title, rows, xKey, xLabel, fit, highlight, label }) {
  const { ref, tip, show, hide } = useTip();
  const x = useMemo(() => d3.scaleLinear().domain([0, d3.max(rows, d => d[xKey]) || 1]).nice().range([M.l, W - M.r]), [rows, xKey]);
  const y = useMemo(() => d3.scaleLinear().domain([0, d3.max(rows, d => d.delay) || 1]).nice().range([H - M.b, M.t]), [rows]);
  const seg = fit ? fitSegment(fit, x.domain(), y.domain()) : null;
  return (
    <div className="chart-card" ref={ref} style={{ flex: "1 1 440px", maxWidth: W + 40 }}>
      <h2>{title}</h2>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: "100%", height: "auto", fontFamily: "sans-serif" }} role="img" aria-label={title}>
        {y.ticks(5).map(t => (
          <g key={t} transform={`translate(0,${y(t)})`}>
            <line x1={M.l} x2={W - M.r} stroke="#eee" />
            <text x={M.l - 6} dy="0.32em" textAnchor="end" fontSize={11}>{t}</text>
          </g>
        ))}
        {x.ticks(5).map(t => <text key={t} x={x(t)} y={H - M.b + 16} textAnchor="middle" fontSize={11}>{t}</text>)}
        <text x={(M.l + W - M.r) / 2} y={H - 8} textAnchor="middle" fontSize={12}>{xLabel}</text>
        <text transform={`translate(14,${(M.t + H - M.b) / 2}) rotate(-90)`} textAnchor="middle" fontSize={12}>Delayed 15+ min (%)</text>
        {seg && <line x1={x(seg[0][0])} y1={y(seg[0][1])} x2={x(seg[1][0])} y2={y(seg[1][1])} stroke="#333" strokeDasharray="5 4" />}
        {fit && <text x={W - M.r} y={M.t + 12} textAnchor="end" fontSize={12}>{`r = ${fit.r.toFixed(2)}`}</text>}
        {rows.map(r => {
          const sel = highlight === r.label;
          return (
            <circle key={r.label} cx={x(r[xKey])} cy={y(r.delay)} r={sel ? 6 : 3.5}
              fill={sel ? "#d62728" : "#1f77b4"} fillOpacity={sel ? 1 : 0.55} stroke={sel ? "#000" : "none"}
              onMouseMove={e => show(e, <><b>{r.label}</b><br />{label} delay: {r.delay.toFixed(1)}%<br />{xLabel}: {r[xKey].toFixed(2)}%</>)}
              onMouseLeave={hide} />
          );
        })}
      </svg>
      <Tip tip={tip} />
    </div>
  );
}

function CauseBars({ mine, all, airport }) {
  const x = d3.scaleLinear().domain([0, 100]).range([150, 560]);
  const rowH = 46;
  return (
    <svg viewBox="0 0 640 300" style={{ maxWidth: "100%", height: "auto", fontFamily: "sans-serif" }} role="img" aria-label="Causes of delay">
      <defs>
        {CAUSE_COLORS.map((c, i) => (
          <pattern key={i} id={`cause${i}`} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width={6} height={6} fill="#fff" />
            <line x1={0} y1={0} x2={0} y2={6} stroke={c} strokeWidth={3} />
          </pattern>
        ))}
      </defs>
      <rect x={20} y={14} width={12} height={12} fill="#444" />
      <text x={38} y={24} fontSize={12}>{airport}</text>
      <rect x={120} y={14} width={12} height={12} fill="url(#cause0)" stroke="#444" />
      <text x={138} y={24} fontSize={12}>All airports</text>
      {mine.map((c, i) => {
        const y0 = 40 + i * rowH;
        return (
          <g key={c.key} transform={`translate(0,${y0})`}>
            <text x={140} y={16} textAnchor="end" fontSize={12}>{c.label}</text>
            <rect x={x(0)} y={4} width={x(c.pct) - x(0)} height={16} fill={CAUSE_COLORS[i]} />
            <text x={x(c.pct) + 6} y={17} fontSize={11}>{c.pct.toFixed(1)}%</text>
            <rect x={x(0)} y={24} width={x(all[i].pct) - x(0)} height={12} fill={`url(#cause${i})`} stroke={CAUSE_COLORS[i]} />
            <text x={x(all[i].pct) + 6} y={34} fontSize={10}>{all[i].pct.toFixed(1)}%</text>
          </g>
        );
      })}
    </svg>
  );
}
