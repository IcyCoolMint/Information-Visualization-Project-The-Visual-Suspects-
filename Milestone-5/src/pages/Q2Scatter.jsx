import { useMemo, useState } from "react";
import * as d3 from "d3";
import { Caveat, Chapter, DataGate, Findings, LegacyDelayWarning, Tip, useTip } from "../components.jsx";
import { corr, fmt, getTop50, useData } from "../data.js";
import { useTrip } from "../trip.jsx";
import AirportPicker from "../AirportPicker.jsx";

const tierOf = n => (n >= 500000 ? "Large" : n >= 200000 ? "Medium" : "Small");
const TIER_COLOR = { Small: "#bfdbfe", Medium: "#60a5fa", Large: "#1e40af" };
const XTICKS = [100000, 200000, 500000, 1000000];
const jitterOf = s => ([...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7) / 997 - 0.5) * 0.5;

function Scatter({ data, yKey, title, yLabel, refValue, refLabel, selected, onSelect, jitter }) {
  const W = 520, H = 450, m = { top: 55, right: 25, bottom: 60, left: 65 };
  const { ref, tip, show, hide } = useTip();
  const [hover, setHover] = useState(null);

  const x = d3.scaleLog()
    .domain([d3.min(data, d => d.n_arrived) * 0.85, d3.max(data, d => d.n_arrived) * 1.15])
    .range([m.left, W - m.right]);
  const [lo, hi] = d3.extent([...data.map(d => d[yKey]), refValue]);
  const pad = jitter ? 0.4 : 0;
  const y = d3.scaleLinear().domain([lo - pad, hi + pad]).nice().range([H - m.bottom, m.top]);
  const [x0, x1] = x.domain();

  const labelled = useMemo(() => new Set([
    ...[...data].sort((a, b) => b.n_arrived - a.n_arrived).slice(0, 8).map(d => d.iata),
    ...[...data].sort((a, b) => b[yKey] - a[yKey]).slice(0, 4).map(d => d.iata),
    ...[...data].sort((a, b) => a[yKey] - b[yKey]).slice(0, 3).map(d => d.iata)
  ]), [data, yKey]);

  const bands = [
    { label: "Small (<200K)", mid: Math.sqrt(x0 * 200000) },
    { label: "Medium (200K-500K)", mid: Math.sqrt(200000 * 500000) },
    { label: "Large (500K+)", mid: Math.sqrt(500000 * x1) }
  ];

  return (
    <div className="chart-card" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart">
        <rect x={x(200000)} y={m.top} width={x(500000) - x(200000)} height={H - m.top - m.bottom} className="band" />
        {y.ticks(6).map(v => (
          <g key={v}>
            <line x1={m.left} x2={W - m.right} y1={y(v)} y2={y(v)} className="grid" />
            <text x={m.left - 8} y={y(v) + 4} textAnchor="end" className="tick">{v}</text>
          </g>
        ))}
        {XTICKS.map(v => (
          <text key={v} x={x(v)} y={H - m.bottom + 18} textAnchor="middle" className="tick">{d3.format("~s")(v).toUpperCase()}</text>
        ))}
        {[200000, 500000].map(v => (
          <line key={v} x1={x(v)} x2={x(v)} y1={m.top} y2={H - m.bottom} className="divider" />
        ))}
        {bands.map(b => (
          <text key={b.label} x={x(b.mid)} y={m.top - 8} textAnchor="middle" className="band-label">{b.label}</text>
        ))}
        <line x1={m.left} x2={W - m.right} y1={H - m.bottom} y2={H - m.bottom} className="axis" />
        <line x1={m.left} x2={m.left} y1={m.top} y2={H - m.bottom} className="axis" />
        <text x={(m.left + W - m.right) / 2} y={H - 18} textAnchor="middle" className="axis-title">Arrivals, 2023-2025 (log scale)</text>
        <text transform="rotate(-90)" x={-(m.top + H - m.bottom) / 2} y={18} textAnchor="middle" className="axis-title">{yLabel}</text>
        <text x={(m.left + W - m.right) / 2} y={28} textAnchor="middle" className="chart-title">{title}</text>

        <line x1={m.left} x2={W - m.right} y1={y(refValue)} y2={y(refValue)} className="refline" />
        <text x={W - m.right - 4} y={y(refValue) - 6} textAnchor="end" className="ref-text">{refLabel}</text>

        {data.map(d => {
          const cy = y(d[yKey] + (jitter ? jitterOf(d.iata) : 0));
          const on = selected === d.iata || hover === d.iata;
          return (
            <g key={d.iata} transform={`translate(${x(d.n_arrived)},${cy})`} className="pt"
               onMouseMove={e => {
                 setHover(d.iata);
                 show(e, <>
                   <b>{d.name} ({d.iata})</b>
                   <div>{fmt(d.n_arrived)} arrivals ({tierOf(d.n_arrived)})</div>
                   <div>Mean delay {d.mean_arr_delay.toFixed(1)} min</div>
                   <div>Median delay {d.median_arr_delay.toFixed(1)} min</div>
                   <div>{d.share_delayed.toFixed(1)}% delayed 15+ min</div>
                   <div className="dim">Click to pin details below</div>
                 </>);
               }}
               onMouseLeave={() => { setHover(null); hide(); }}
               onClick={() => onSelect(d.iata)}>
              <circle r={on ? 7 : 5} fill={TIER_COLOR[tierOf(d.n_arrived)]} className={`dot ${selected === d.iata ? "sel" : ""}`} />
              {(labelled.has(d.iata) || on) && <text x={9} y={3} className="map-label">{d.iata}</text>}
            </g>
          );
        })}
      </svg>
      <Tip tip={tip} />
    </div>
  );
}

export default function Q2Scatter() {
  const state = useData(["q1_landscape.csv", "q2_hotspots.csv"]);
  const { airport: selected, setAirport: setSelected } = useTrip();
  return (
    <Chapter
      n={2}
      why="A theory is only worth keeping if the data lets it live. Size is the cheapest theory to test, so we test it first."
      bridge="Airport size is not the whole picture. Chapter 3 compares observed delay among carriers at the same airport."
      title="Suspect 1: is your airport just too busy?"
      lede="It feels obvious: more planes, more waiting. We put every airport on one chart, traffic against delay, and let you click yours. If size were the culprit, the dots would climb as you move right."
    >
      <LegacyDelayWarning />
      <DataGate state={state}>
        {([q1, q2]) => {
          const info = new Map(getTop50(q1).map(d => [d.iata, d]));
          const data = q2.filter(d => info.has(d.iata) && d.n_arrived >= 1000).map(d => ({ ...d, name: info.get(d.iata).name }));
          const overallMean = d3.sum(data, d => d.mean_arr_delay * d.n_arrived) / d3.sum(data, d => d.n_arrived);
          const overallMedian = d3.median(data, d => d.median_arr_delay);
          const allShare = d3.sum(data, d => d.share_delayed * d.n_arrived) / d3.sum(data, d => d.n_arrived);
          const r = corr(data.map(d => Math.log(d.n_arrived)), data.map(d => d.mean_arr_delay));
          const early = data.filter(d => d.median_arr_delay < 0).length;
          const byMean = [...data].sort((a, b) => b.mean_arr_delay - a.mean_arr_delay);
          const sel = selected && data.find(d => d.iata === selected);
          const meanRank = sel ? byMean.findIndex(d => d.iata === sel.iata) + 1 : null;
          const strengthOf = x => (Math.abs(x) < 0.2 ? "very weak" : Math.abs(x) < 0.4 ? "weak" : Math.abs(x) < 0.6 ? "moderate" : "strong");
          const rShare = corr(data.map(d => Math.log(d.n_arrived)), data.map(d => d.share_delayed));
          const tiers = d3.groups(data, d => tierOf(d.n_arrived)).map(([t, v]) => d3.sum(v, d => d.share_delayed * d.n_arrived) / d3.sum(v, d => d.n_arrived));
          const rankDesc = a => { const o = [...a].map((v, i) => [v, i]).sort((x, y) => y[0] - x[0]); const out = []; o.forEach(([, i], k) => (out[i] = k + 1)); return out; };
          const rMean = rankDesc(data.map(d => d.mean_arr_delay)), rMed = rankDesc(data.map(d => d.median_arr_delay));
          const tail = data.map((d, i) => ({ ...d, gap: rMed[i] - rMean[i] })).sort((a, b) => b.gap - a.gap).slice(0, 3);
          const byShare = [...data].sort((a, b) => b.share_delayed - a.share_delayed);
          return (
            <>
              {sel && <p className="note">At {sel.iata}, the selected outlined dots show a mean arrival delay of {sel.mean_arr_delay.toFixed(1)} minutes and a median of {sel.median_arr_delay.toFixed(1)} minutes. Click another dot or change your airport above.</p>}
              <div className="pair">
                <Scatter data={data} yKey="mean_arr_delay" title="Arrivals vs. mean delay" yLabel="Mean arrival delay (min)"
                         refValue={overallMean} refLabel={`Overall mean (weighted): ${overallMean.toFixed(1)} min`}
                         selected={selected} onSelect={setSelected} />
                <Scatter data={data} yKey="median_arr_delay" title="Arrivals vs. median delay" yLabel="Median arrival delay (min)"
                         refValue={overallMedian} refLabel={`Median of airport medians: ${overallMedian.toFixed(1)} min`}
                         selected={selected} onSelect={setSelected} jitter />
              </div>
              <div className="legend-row">
                {Object.entries(TIER_COLOR).map(([k, c]) => (
                  <span key={k}><i style={{ background: c }} /> {k}</span>
                ))}
              </div>
              <div className="detail">
                {sel ? (
                  <>
                    <h3>{sel.name} ({sel.iata})</h3>
                    <p>
                      {fmt(sel.n_arrived)} arrivals ({tierOf(sel.n_arrived)} tier). Mean delay <b>{sel.mean_arr_delay.toFixed(1)} min</b> (ranked #{meanRank} of {data.length} for mean delay),
                      median <b>{sel.median_arr_delay.toFixed(1)} min</b>, and <b>{sel.share_delayed.toFixed(1)}%</b> of arrivals were 15+ minutes late.
                    </p>
                  </>
                ) : <p className="dim">Click any dot to pin that airport's numbers here.</p>}
              </div>
              <Findings items={[
                ...(sel ? [`At ${sel.iata} (the highlighted dot in both charts), the mean arrival delay is ${sel.mean_arr_delay.toFixed(1)} min (#${meanRank} of ${data.length}), the median is ${sel.median_arr_delay.toFixed(1)} min, and ${sel.share_delayed.toFixed(1)}% of arrivals are 15+ minutes late, against ${allShare.toFixed(1)}% across all airports.`] : []),
                `Across all airports, size is a ${strengthOf(r)} predictor of mean delay (correlation ${r.toFixed(2)} with the log of arrivals) and a ${strengthOf(rShare)} predictor of how often a flight is 15+ minutes late (${rShare.toFixed(2)}). The busiest airports are not reliably the most delayed.`,
                `Size tiers say the same. Large, medium and small airports each land between ${d3.min(tiers).toFixed(1)}% and ${d3.max(tiers).toFixed(1)}% of arrivals 15+ minutes late.`,
                `The median arrival is early at ${early} of ${data.length} airports (median of airport medians ${overallMedian.toFixed(1)} min). This describes airports, not the typical flight in the pooled sample; the arrival-weighted mean across airports is ${overallMean.toFixed(1)} min.`,
                `Some airports have early medians and higher means: ${tail.map(d => `${d.iata} (median ${d.median_arr_delay.toFixed(0)} min, mean ${d.mean_arr_delay.toFixed(1)})`).join(", ")}.`,
                `Which airport is "worst" depends on the ruler. By mean delay it is ${byMean[0].iata} (${byMean[0].mean_arr_delay.toFixed(1)} min); by the share of arrivals 15+ minutes late it is ${byShare[0].iata} (${byShare[0].share_delayed.toFixed(1)}%), while ${byMean[0].iata} sits at ${byMean[0].share_delayed.toFixed(1)}%.`
              ]} />
              <Caveat>
                Median delays are whole minutes, so many airports land on the same value. In the right chart we nudge dots vertically by under half a minute so they do not overlap; hover for the true numbers. Size tiers (under 200K, 200K-500K, 500K+ arrivals) are our own cut-offs. The medians shown are per airport; a median over all flights pooled together would be needed to describe the typical flight in the whole sample.
              </Caveat>
            </>
          );
        }}
      </DataGate>
    </Chapter>
  );
}