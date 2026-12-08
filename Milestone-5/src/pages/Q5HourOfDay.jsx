import { useMemo } from "react";
import * as d3 from "d3";
import { Caveat, Chapter, DataGate, Findings, Tip, useTip } from "../components.jsx";
import { MONTHS, fmt, useData } from "../data.js";
import { hourProfiles } from "../q58/analysis.js";
import { Filters, useAirport, useQ58 } from "../q58/shared.jsx";

const W = 980, H = 430, M = { top: 75, right: 30, bottom: 60, left: 60 };
const fmt1 = d3.format(".1f");

export default function Q5HourOfDay() {
  const state = useData(["T1_airport_month.csv", "T3_airport_month_hour.csv"]);
  return (
    <Chapter
      n={5}
      title="Does the hour you land matter?"
      lede="Compare delay by scheduled arrival hour during an airport's three worst months and its three best."
      why="Chapters 1 to 4 looked at airports, airlines and months. The clock is the last obvious lever, and it is one you can plan around."
      bridge="Some routes carry far more delay than others. Next we map them."
    >
      <DataGate state={state}>{([t1, t3]) => <Body t1={t1} t3={t3} />}</DataGate>
    </Chapter>
  );
}

function Body({ t1, t3 }) {
  const { measure, setMeasure, year } = useQ58();
  const { airport } = useAirport();
  const useShare = measure === "share";
  const { best, worst, pw, pb } = useMemo(
    () => hourProfiles(useShare, year, t1, t3, airport),
    [useShare, year, t1, t3, airport]
  );
  const { ref, tip, show, hide } = useTip();
  const unit = useShare ? "%" : " min";
  const mname = ms => ms.map(m => MONTHS[m - 1]).join(", ");
  const good = [...pw, ...pb].filter(d => d.ok);
  const worstPeak = d3.greatest(pw.filter(d => d.ok), d => d.value);
  const bestPeak = d3.greatest(pb.filter(d => d.ok), d => d.value);

  return (
    <>
      <Filters showMonth={false} />
      <div className="controls">
        <div className="chips">
          <span className="lab">Measure</span>
          {[["mean", "Mean arrival delay (min)"], ["share", "Share delayed (%)"]].map(([k, label]) => (
            <button key={k} className={`year ${k === measure ? "on" : ""}`} onClick={() => setMeasure(k)}>{label}</button>
          ))}
        </div>
      </div>
      <p className="note">The month selector is not used here: the chart always compares the best and worst months within the selected year.</p>
      {worstPeak && <p className="note">At {airport}, the solid worst-month line peaks at {String(worstPeak.hour).padStart(2, "0")}:00 with {fmt1(worstPeak.value)}{unit} in the selected period.</p>}
      <div className="chart-card" ref={ref}>
        {good.length === 0 ? (
          <p className="status">Not enough flights per hour at {airport} for this period.</p>
        ) : (
          <HourChart pw={pw} pb={pb} good={good} useShare={useShare} airport={airport} best={best} worst={worst} mname={mname} unit={unit} show={show} hide={hide} />
        )}
        <Tip tip={tip} />
      </div>
      <Findings
        title={`What the data shows at ${airport}`}
        items={[
          `The worst months by delayed-arrival share are ${mname(worst) || "unavailable"}; the best months are ${mname(best) || "unavailable"}.`,
          ...(worstPeak ? [`On the solid worst-month line, the highest shown hour is ${String(worstPeak.hour).padStart(2, "0")}:00 (${fmt1(worstPeak.value)}${unit}, ${fmt(worstPeak.n)} arrivals).`] : []),
          ...(bestPeak ? [`On the dashed best-month line, the highest shown hour is ${String(bestPeak.hour).padStart(2, "0")}:00 (${fmt1(bestPeak.value)}${unit}, ${fmt(bestPeak.n)} arrivals).`] : [])
        ]}
      />
      <Caveat>
        Months are ranked by delayed-arrival share even when the displayed measure is mean delay. The x axis is scheduled arrival hour, not departure. Hours with fewer than 30 completed arrivals in a group are left as gaps and marked with an x. Patterns do not establish causes.
      </Caveat>
    </>
  );
}

function HourChart({ pw, pb, good, useShare, airport, best, worst, mname, unit, show, hide }) {
  const x = d3.scaleLinear().domain([0, 23]).range([M.left, W - M.right]);
  const y = d3.scaleLinear().domain(d3.extent([...good.map(d => d.value), 0])).nice().range([H - M.bottom, M.top]);
  const line = d3.line().defined(d => d.ok).x(d => x(d.hour)).y(d => y(d.value));
  const band = (W - M.left - M.right) / 24;
  const f = p => (p.ok ? fmt1(p.value) + unit : "insufficient data");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: "100%", height: "auto", fontFamily: "sans-serif" }} role="img"
      aria-label={`${airport} delay by scheduled arrival hour, worst and best months`}>
      <text x={10} y={20} fontSize={13} fontWeight="bold">
        {`${airport}: ${useShare ? "share delayed" : "mean arrival delay"} by scheduled arrival hour`}
      </text>
      <text x={10} y={40} fontSize={12} fill="#b2182b">{`Solid: worst 3 months (${mname(worst)})`}</text>
      <text x={10} y={57} fontSize={12} fill="#2166ac">{`Dashed: best 3 months (${mname(best)})`}</text>

      {y.ticks(6).map(t => (
        <g key={t} transform={`translate(0,${y(t)})`}>
          <line x1={M.left} x2={W - M.right} stroke={t === 0 ? "#bbb" : "#eee"} />
          <text x={M.left - 8} dy="0.32em" textAnchor="end" fontSize={11}>{t}</text>
        </g>
      ))}
      {d3.range(0, 24, 2).map(h => (
        <text key={h} x={x(h)} y={H - M.bottom + 18} textAnchor="middle" fontSize={11}>{String(h).padStart(2, "0") + ":00"}</text>
      ))}
      <text x={W / 2} y={H - 12} textAnchor="middle" fontSize={12}>Scheduled arrival hour (local time)</text>
      <text transform="rotate(-90)" x={-(H / 2)} y={16} textAnchor="middle" fontSize={12}>
        {useShare ? "Share of arrivals delayed 15+ min (%)" : "Mean arrival delay (minutes)"}
      </text>

      <path d={line(pw)} fill="none" stroke="#b2182b" strokeWidth={2.5} />
      <path d={line(pb)} fill="none" stroke="#2166ac" strokeWidth={2.5} strokeDasharray="6,4" />
      {pw.filter(d => d.ok).map(d => <circle key={`w${d.hour}`} cx={x(d.hour)} cy={y(d.value)} r={3} fill="#b2182b" />)}
      {pb.filter(d => d.ok).map(d => (
        <rect key={`b${d.hour}`} x={x(d.hour) - 3} y={y(d.value) - 3} width={6} height={6} fill="#fff" stroke="#2166ac" strokeWidth={1.5} />
      ))}
      {d3.range(24).filter(h => !pw[h].ok || !pb[h].ok).map(h => (
        <text key={`x${h}`} x={x(h)} y={H - M.bottom - 6} textAnchor="middle" fontSize={11} fill="#888">x</text>
      ))}

      {d3.range(24).map(h => (
        <rect key={`hit${h}`} x={M.left + h * band} y={M.top} width={band} height={H - M.top - M.bottom} fill="transparent"
          onMouseMove={e => show(e, <><b>{String(h).padStart(2, "0")}:00</b><br />
            worst: {f(pw[h])} (n={fmt(pw[h].n)})<br />
            best: {f(pb[h])} (n={fmt(pb[h].n)})</>)}
          onMouseLeave={hide} />
      ))}
    </svg>
  );
}
