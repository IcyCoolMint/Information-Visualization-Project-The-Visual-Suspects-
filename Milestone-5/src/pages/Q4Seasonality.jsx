import { useMemo, useState } from "react";
import * as d3 from "d3";
import { Caveat, Chapter, DataGate, Findings, LegacyDelayWarning, Tip, useTip } from "../components.jsx";
import { MONTHS, carrierName, fmt, getTop50, useData } from "../data.js";
import { useTrip } from "../trip.jsx";
import AirportPicker from "../AirportPicker.jsx";

const YEARS = [2023, 2024, 2025];
const YEAR_COLOR = { 2023: "#94a3b8", 2024: "#2563eb", 2025: "#c8352b" };
const MAX_ROWS = 5, W = 975, M = { top: 80, right: 30, left: 110 }, CELL_H = 38, GAP = 14, LINE_H = 200;

export default function Q4Seasonality() {
  const state = useData(["q1_landscape.csv", "q4_seasonality_airports.csv", "q4_seasonality_airlines.csv"]);
  return (
    <Chapter
      n={4}
      why="So far we treated three years as one number. Splitting by month shows whether delay is always there or arrives with the season."
      bridge="Next, examine how delay varies with the scheduled hour of arrival."
      title="Suspect 3: did you pick the wrong month?"
      lede="Same airport, same airline, different month, very different odds. The heatmap shows which months are worst. Switch between airports and airlines, and click a row to see all three years."
    >
      <LegacyDelayWarning />
      <DataGate state={state}>{([q1, airports, airlines]) => (
        <>
          <Body q1={q1} airports={airports} airlines={airlines} />
        </>
      )}</DataGate>
    </Chapter>
  );
}

export function Body({ q1, airports, airlines }) {
  const [mode, setMode] = useState("airport");
  const { airport } = useTrip();
  const airportInfo = useMemo(() => new Map(getTop50(q1).map(d => [d.iata, d])), [q1]);

  const airportRows = useMemo(() => airports.filter(d => airportInfo.has(d.airport)), [airports, airportInfo]);
  const airlineRows = useMemo(() => airlines.filter(d => d.airline != null).map(d => ({ ...d, airport: d.airline })), [airlines]);
  const airlineInfo = useMemo(
    () => new Map([...new Set(airlineRows.map(d => d.airport))].map(c => [c, { iata: c, name: carrierName(c).replace(/ \(.+\)$/, "") }])),
    [airlineRows]
  );

  const rowsData = mode === "airport" ? airportRows : airlineRows;
  const info = mode === "airport" ? airportInfo : airlineInfo;
  const file = mode === "airport" ? "q4_seasonality_airports.csv" : "q4_seasonality_airlines.csv";
  const sample = mode === "airport" ? airports : airlines;

  return (
    <>
      <div className="controls">
        <div className="chips">
          <span className="lab">Compare</span>
          {[["airport", "Airports"], ["airline", "Airlines"]].map(([m, label]) => (
            <button key={m} className={`year ${m === mode ? "on" : ""}`} onClick={() => setMode(m)}>{label}</button>
          ))}
        </div>
        {mode === "airline" && <p className="note"><b>Airline mode does not use your airport.</b> It pools each airline's arrivals across all airports, so {airport} does not change this view. Switch to Airports to see {airport}.</p>}
      </div>
      {rowsData.length === 0 ? (
        <p className="status err">
          No usable rows in {file}. Expected columns: {mode === "airport" ? "airport" : "airline"}, Year, Month, n_arrived, n_delayed15, share_delayed.
          Found columns: {sample.length ? Object.keys(sample[0]).join(", ") : "(empty file)"}.
          {sample.length ? ` First value: ${String(Object.values(sample[0])[0])}.` : ""}
        </p>
      ) : (
        <HeatBody key={mode === "airport" ? `${mode}-${airport}` : mode} info={info} rowsData={rowsData} noun={mode} />
      )}
    </>
  );
}

function HeatBody({ info, rowsData, noun }) {
  const MIN_ARR = noun === "airline" ? 20000 : 0; // keep tiny carriers out of the default picks
  const lookup = useMemo(() => new Map(rowsData.map(d => [`${d.airport}|${d.Year}|${d.Month}`, d])), [rowsData]);
  const baseline = useMemo(() => d3.rollup(rowsData, v => {
    const n_arrived = d3.sum(v, d => d.n_arrived), n_delayed15 = d3.sum(v, d => d.n_delayed15);
    return { n_arrived, n_delayed15, share_delayed: (n_delayed15 / n_arrived) * 100 };
  }, d => `${d.Year}|${d.Month}`), [rowsData]);
  const get = (key, y, m) => (key === "ALL" ? baseline.get(`${y}|${m}`) : lookup.get(`${key}|${y}|${m}`));

  const defaults = useMemo(() => {
    const r = d3.rollups(rowsData, v => ({ rate: d3.sum(v, d => d.n_delayed15) / d3.sum(v, d => d.n_arrived), n: d3.sum(v, d => d.n_arrived) }), d => d.airport);
    const ok = r.filter(d => d[1].n >= MIN_ARR);
    return (ok.length >= MAX_ROWS ? ok : r).sort((a, b) => b[1].rate - a[1].rate).slice(0, MAX_ROWS).map(d => d[0]);
  }, [rowsData, MIN_ARR]);
  const color = useMemo(() => d3.scaleSequential(d3.interpolateYlOrRd).domain(d3.extent(rowsData, d => d.share_delayed)), [rowsData]);

  const { airport: mine } = useTrip();
  const start = useMemo(() => noun === "airport" && info.has(mine) && !defaults.includes(mine) ? [...defaults.slice(0, MAX_ROWS - 1), mine] : defaults, [noun, mine, info, defaults]);
  const [rows, setRows] = useState(start);
  const [year, setYear] = useState(2024);
  const [focus, setFocus] = useState(noun === "airport" && start.includes(mine) ? mine : start[0]);
  const { ref, tip, show, hide } = useTip();

  const removeRow = a => { const n = rows.filter(r => r !== a); setRows(n); if (focus === a) setFocus(n[0] ?? "ALL"); };
  const nameOf = k => (k === "ALL" ? `All ${noun}s` : k);
  const fullName = k => (k === "ALL" ? `All ${noun}s` : `${info.get(k).name} (${k})`);

  const keys = [...rows, "ALL"];
  const cellW = (W - M.left - M.right) / 12;
  const rowY = i => M.top + i * CELL_H + (i === keys.length - 1 ? GAP : 0);
  const heatBottom = rowY(keys.length - 1) + CELL_H;
  const lineTop = heatBottom + 85;
  const H = lineTop + LINE_H + 50;
  const [cMin, cMax] = color.domain();

  const shown = [...new Set([...rows, focus])];
  const lineMax = d3.max(shown.flatMap(k => YEARS.flatMap(y => d3.range(1, 13).map(m => get(k, y, m)?.share_delayed))));
  const lx = d3.scalePoint().domain(d3.range(1, 13)).range([M.left + cellW / 2, W - M.right - cellW / 2]);
  const ly = d3.scaleLinear().domain([0, lineMax]).nice().range([lineTop + LINE_H, lineTop]);
  const line = d3.line().defined(d => d.v != null).x(d => lx(d.m)).y(d => ly(d.v));

  const series = k => d3.range(1, 13).map(m => ({ m, v: get(k, year, m)?.share_delayed })).filter(d => d.v != null);
  const base = series("ALL");
  const bPeak = d3.greatest(base, d => d.v), bLow = d3.least(base, d => d.v);
  const fSeries = series(focus);
  const fPeak = d3.greatest(fSeries, d => d.v);
  const above = fSeries.filter(d => d.v > (get("ALL", year, d.m)?.share_delayed ?? Infinity)).length;
  const share = v => (d3.sum(v, d => d.n_delayed15) / d3.sum(v, d => d.n_arrived)) * 100;
  const mineOk = noun === "airport" && info.has(mine);
  const mineSeries = mineOk ? series(mine) : [];
  const mPeak = d3.greatest(mineSeries, d => d.v);
  const mAbove = mineSeries.filter(d => d.v > (get("ALL", year, d.m)?.share_delayed ?? Infinity)).length;
  const summer = rowsData.filter(d => d.Month >= 6 && d.Month <= 8);
  const summerArr = (d3.sum(summer, d => d.n_arrived) / d3.sum(rowsData, d => d.n_arrived)) * 100;
  const summerDel = (d3.sum(summer, d => d.n_delayed15) / d3.sum(rowsData, d => d.n_delayed15)) * 100;
  const autumn = YEARS.map(y => share(rowsData.filter(d => d.Year === y && d.Month >= 10)));
  const swings = d3.groups(rowsData, d => d.airport)
    .map(([k, v]) => { const mm = [...d3.rollup(v, share, d => d.Month).values()]; return { k, gap: d3.max(mm) - d3.min(mm), n: d3.sum(v, d => d.n_arrived) }; })
    .filter(d => d.n >= MIN_ARR).sort((a, b) => b.gap - a.gap);

  return (
    <>
      <div className="controls">
        <div className="chips">
          <span className="lab">Rows ({noun}s)</span>
          {rows.map(r => <button key={r} className="chip" onClick={() => removeRow(r)} aria-label={`Remove ${r}`}>{r} ×</button>)}
          <select value="" disabled={rows.length >= MAX_ROWS} onChange={e => e.target.value && setRows([...rows, e.target.value])}>
            <option value="">{rows.length >= MAX_ROWS ? `Max ${MAX_ROWS} ${noun}s` : `+ add ${noun}`}</option>
            {[...info.values()].filter(d => !rows.includes(d.iata)).sort((a, b) => a.iata.localeCompare(b.iata))
              .map(d => <option key={d.iata} value={d.iata}>{d.iata} ({d.name})</option>)}
          </select>
          <button onClick={() => { setRows(start); setFocus(noun === "airport" && start.includes(mine) ? mine : start[0]); }}>Reset rows</button>
        </div>
        <div className="chips">
          <span className="lab">Year</span>
          {YEARS.map(y => (
            <button key={y} className={`year ${y === year ? "on" : ""}`} onClick={() => setYear(y)}>{y}</button>
          ))}
        </div>
        <p className="note">Default rows show high-delay {noun}s{noun === "airport" ? ` and your selected airport (${mine})` : " among airlines with at least 20,000 arrivals"}. Cell colors show the share delayed 15+ minutes.</p>
      </div>

      {fPeak && <p className="note">The highlighted {nameOf(focus)} row peaks in {MONTHS[fPeak.m - 1]} {year}, with {fPeak.v.toFixed(0)}% of arrivals delayed at least 15 minutes. Click a row to change the line chart.</p>}
      <div className="chart-card" ref={ref}>
        <svg viewBox={`0 0 ${W} ${H}`} className="chart">
          <text x={W / 2} y={26} textAnchor="middle" className="chart-title big">When are delays worst? Share of arrivals delayed 15+ min, {year}</text>
          <text x={W / 2} y={46} textAnchor="middle" className="sub">Click a row to see its monthly line graph for all three years. The bottom row is the baseline (all {noun}s pooled).</text>
          <g transform={`translate(${W - M.right - 180},56)`}>
            {d3.range(0, 1.01, 0.1).map(t => (
              <rect key={t} x={t * 150} width={15} height={8} fill={color(cMin + t * (cMax - cMin))} />
            ))}
            <text y={20} className="tick left">{cMin.toFixed(0)}%</text>
            <text x={165} y={20} textAnchor="end" className="tick">{cMax.toFixed(0)}% delayed</text>
          </g>

          {keys.map((k, i) => (
            <g key={k} transform={`translate(0,${rowY(i)})`} className="heat-row" onClick={() => setFocus(k)}>
              <text x={M.left - 10} y={CELL_H / 2 + 4} textAnchor="end" className={`row-name ${k === focus ? "strong" : ""}`}>{nameOf(k)}{noun === "airport" && k === mine ? " ★" : ""}</text>
              {d3.range(1, 13).map(m => {
                const v = get(k, year, m);
                const fill = v ? color(v.share_delayed) : "#e5e7eb";
                return (
                  <g key={m} transform={`translate(${M.left + (m - 1) * cellW},0)`}
                     onMouseMove={e => v && show(e, <>
                       <b>{fullName(k)}</b>
                       <div>{MONTHS[m - 1]} {year}</div>
                       <div>Delayed 15+ min: {v.share_delayed.toFixed(1)}%</div>
                       <div className="dim">{fmt(v.n_delayed15)} of {fmt(v.n_arrived)} arrivals</div>
                     </>)}
                     onMouseLeave={hide}>
                    <rect width={cellW} height={CELL_H} fill={fill} className="cell" />
                    {v && <text x={cellW / 2} y={CELL_H / 2 + 4} textAnchor="middle" className="cell-text"
                                fill={d3.hsl(fill).l < 0.55 ? "#fff" : "#111827"}>{v.share_delayed.toFixed(0)}</text>}
                  </g>
                );
              })}
              {k === focus && <rect x={M.left} width={cellW * 12} height={CELL_H} className="focus-box" />}
            </g>
          ))}
          <line x1={M.left} x2={W - M.right} y1={heatBottom - CELL_H - GAP / 2} y2={heatBottom - CELL_H - GAP / 2} className="axis" />
          {MONTHS.map((n, i) => (
            <text key={n} x={M.left + i * cellW + cellW / 2} y={heatBottom + 16} textAnchor="middle" className="tick">{n}</text>
          ))}

          <text x={M.left} y={lineTop - 22} className="chart-title left">
            {nameOf(focus)}{focus !== "ALL" && ` (${info.get(focus).name})`}: share delayed by month
          </text>
          {ly.ticks(5).map(v => (
            <g key={v}>
              <line x1={M.left} x2={W - M.right} y1={ly(v)} y2={ly(v)} className="grid" />
              <text x={M.left - 8} y={ly(v) + 4} textAnchor="end" className="tick">{v}%</text>
            </g>
          ))}
          <line x1={M.left} x2={W - M.right} y1={lineTop + LINE_H} y2={lineTop + LINE_H} className="axis" />
          {MONTHS.map((n, i) => <text key={n} x={lx(i + 1)} y={lineTop + LINE_H + 18} textAnchor="middle" className="tick">{n}</text>)}
          {YEARS.map(y => (
            <g key={y}>
              <path d={line(d3.range(1, 13).map(m => ({ m, v: get(focus, y, m)?.share_delayed })))} fill="none"
                    stroke={YEAR_COLOR[y]} strokeWidth={y === year ? 3 : 1.5} strokeOpacity={y === year ? 1 : 0.8} />
              {y === year && d3.range(1, 13).map(m => {
                const v = get(focus, y, m);
                return v && (
                  <circle key={m} cx={lx(m)} cy={ly(v.share_delayed)} r={4} fill={YEAR_COLOR[y]}
                          onMouseMove={e => show(e, <><b>{MONTHS[m - 1]} {y}</b><div>{v.share_delayed.toFixed(1)}% delayed</div></>)}
                          onMouseLeave={hide} />
                );
              })}
            </g>
          ))}
          <g transform={`translate(${W - M.right - 200},${lineTop - 24})`}>
            {YEARS.map((y, i) => (
              <g key={y} transform={`translate(${i * 70},0)`}>
                <line x2={18} y1={6} y2={6} stroke={YEAR_COLOR[y]} strokeWidth={y === year ? 3 : 1.5} />
                <text x={24} y={10} className="legend-text">{y}</text>
              </g>
            ))}
          </g>
        </svg>
        <Tip tip={tip} />
      </div>
      <p className="footnote">Cell values are % of arrivals delayed 15+ min (hover for counts). The baseline is weighted by arrivals across all {noun}s.{noun === "airport" ? ` ★ marks your airport (${mine}).` : ""}</p>

      {bPeak && fPeak && (
        <Findings title={`What the data shows in ${year}`} items={[
          mineOk && mPeak ? `At ${mine} (${rows.includes(mine) ? "the ★ row" : "not currently a row, add it above to see it"}), delay peaks in ${MONTHS[mPeak.m - 1]} ${year} at ${mPeak.v.toFixed(0)}% and runs above the all-airport baseline in ${mAbove} of ${mineSeries.length} months.` : null,
          noun === "airline" ? `Airline view: ${mine} does not change these results, which pool each airline across all airports.` : null,
          `${nameOf(focus)} peaks in ${MONTHS[fPeak.m - 1]} at ${fPeak.v.toFixed(0)}%${focus !== "ALL" ? `, and runs above the all-${noun} baseline in ${above} of ${fSeries.length} months` : ""}.`,
          `Across all ${noun}s, delay rates peak in ${MONTHS[bPeak.m - 1]} (${bPeak.v.toFixed(0)}%) and bottom out in ${MONTHS[bLow.m - 1]} (${bLow.v.toFixed(0)}%).`,
          `Summer carries more than its share: June to August hold ${summerArr.toFixed(0)}% of arrivals but ${summerDel.toFixed(0)}% of all delayed arrivals.`,
          `The quiet autumn is not guaranteed. The share of arrivals delayed in October to December was ${autumn.map((v, i) => `${v.toFixed(0)}% in ${YEARS[i]}`).join(", ")}.`,
          swings.length > 1 ? `Most seasonal: ${nameOf(swings[0].k)}, with a ${swings[0].gap.toFixed(0)}-point swing between its best and worst month. Least seasonal: ${nameOf(swings[swings.length - 1].k)}, at ${swings[swings.length - 1].gap.toFixed(0)} points.` : null,
          `Change the year to see whether high-delay months repeat. Three years alone do not establish the cause of a pattern.`
        ].filter(Boolean)} />
      )}
      <Caveat>
        The share delayed counts every flight 15+ minutes late the same, whether it is 16 minutes or three hours. Weather and traffic are plausible explanations for the seasonal shape, but this data does not show causes.
      </Caveat>
    </>
  );
}