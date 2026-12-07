import * as d3 from "d3";
import { MONTHS } from "../data.js";

// Reliability rules from Milestone 2
export const MIN = { airline: 1000, hour: 30 };

export const CAUSES = [
  { key: "min_carrier", label: "Carrier" },
  { key: "min_weather", label: "Weather" },
  { key: "min_nas", label: "National Aviation System" },
  { key: "min_security", label: "Security" },
  { key: "min_late_aircraft", label: "Late-arriving aircraft" }
];
export const CAUSE_COLORS = ["#e69f00", "#56b4e9", "#009e73", "#cc79a7", "#999999"];

// Same delay colour scale everywhere: blue = early, red = late
export const delayColor = d3.scaleDiverging()
  .domain([-10, 0, 20])
  .interpolator(t => d3.interpolateRdBu(1 - t))
  .clamp(true);

export const periodFilter = (year, month) => d =>
  (year === "All" || d.year === year) && (month === "All" || d.month === month);

export function periodText(year, month) {
  return (year === "All" ? "2023-2025" : year) + (month === "All" ? "" : ", " + MONTHS[month - 1] + " only");
}

export const fmtSigned = v => (v > 0 ? "+" : "") + v.toFixed(1);

// One row per airport for the selected period, ranked by scheduled movements
export function airportStats(rows, names) {
  const out = Array.from(d3.group(rows, d => d.airport), ([iata, v]) => {
    const s = k => d3.sum(v, d => d[k]);
    const info = names.get(iata);
    return {
      iata, name: info.name, city: info.city, lat: info.lat, lon: info.lon,
      n_flights: s("n_sched_arr") + s("n_sched_dep"),
      n_arrived: s("n_arrived"), n_delayed15: s("n_delayed15"),
      n_cancelled: s("n_cancelled"), n_diverted: s("n_diverted"),
      min_carrier: s("min_carrier"), min_weather: s("min_weather"), min_nas: s("min_nas"),
      min_security: s("min_security"), min_late_aircraft: s("min_late_aircraft"),
      mean_delay: s("sum_arr_delay") / s("n_arrived"),
      share: s("n_delayed15") / s("n_arrived") * 100
    };
  });
  return d3.sort(out, d => -d.n_flights);
}

export function carrierStats(rows, airport) {
  return Array.from(d3.group(rows.filter(d => d.airport === airport), d => d.airline), ([airline, records]) => {
    const n = d3.sum(records, d => d.n_arrived);
    return { airline, n_arrived: n, mean_arr_delay: n ? d3.sum(records, d => d.sum_arr_delay) / n : null };
  }).filter(d => d.n_arrived >= MIN.airline)
    .sort((a, b) => b.n_arrived - a.n_arrived).slice(0, 10);
}

// Default hotspots: the 10 airports with the highest mean arrival delay
export function hotspotSet(stats) {
  return new Set(d3.sort(stats, d => -d.mean_delay).slice(0, 10).map(d => d.iata));
}

// Monthly share at one airport picks the best and worst three months; hour profiles compare them
export function hourProfiles(useShare, year, T1, T3, airport) {
  const yearOk = d => year === "All" || d.year === year;
  const monthly = d3.rollups(T1.filter(d => d.airport === airport && yearOk(d)),
      v => ({ n: d3.sum(v, d => d.n_arrived), d: d3.sum(v, d => d.n_delayed15) }), d => d.month)
    .filter(([, s]) => s.n > 0)
    .map(([month, s]) => ({ month, share: s.d / s.n }))
    .sort((a, b) => d3.ascending(a.share, b.share));

  const best = monthly.slice(0, 3).map(d => d.month);
  const worst = monthly.slice(-3).map(d => d.month);
  const hourRows = T3.filter(d => d.airport === airport && yearOk(d));

  function profile(months) {
    const byHour = d3.rollup(hourRows.filter(d => months.includes(d.month)),
      v => ({ n: d3.sum(v, d => d.n_arrived), d: d3.sum(v, d => d.n_delayed15), s: d3.sum(v, d => d.sum_arr_delay) }),
      d => d.arr_hour);
    return d3.range(24).map(hour => {
      const s = byHour.get(hour);
      const n = s ? s.n : 0;
      return { hour, n, ok: n >= MIN.hour, value: n ? (useShare ? s.d / n * 100 : s.s / n) : null };
    });
  }
  return { best, worst, pw: profile(worst), pb: profile(best) };
}

// Route-level stats for the selected period; eligible routes meet the minimum arrival count
export function routeData(T4, inPeriod, hotspots, minFlights) {
  const routes = Array.from(d3.group(T4.filter(inPeriod), d => d.origin + "-" + d.dest), ([key, v]) => {
    const s = k => d3.sum(v, d => d[k]);
    const n = s("n_arrived");
    return {
      key, origin: v[0].origin, dest: v[0].dest,
      n_arrived: n, n_delayed15: s("n_delayed15"), sum_delay: s("sum_arr_delay"),
      mean: s("sum_arr_delay") / n,
      share: s("n_delayed15") / n * 100,
      hot: hotspots.has(v[0].origin) || hotspots.has(v[0].dest)
    };
  }).filter(d => d.n_arrived > 0);
  return { routes, eligible: routes.filter(d => d.n_arrived >= minFlights) };
}

// Delay share uses completed arrivals; cancel and divert shares use scheduled arrivals
export function failureData(mode, { T1, T2, inPeriod, year }) {
  function roll(records, keyFn, minSched) {
    return Array.from(d3.group(records, keyFn), ([label, v]) => {
      const s = k => d3.sum(v, d => d[k]);
      const o = { label, n_sched: s("n_sched_arr"), n_arrived: s("n_arrived"), n_del: s("n_delayed15"), n_can: s("n_cancelled"), n_div: s("n_diverted") };
      o.delay = o.n_del / o.n_arrived * 100;
      o.cancel = o.n_can / o.n_sched * 100;
      o.divert = o.n_div / o.n_sched * 100;
      return o;
    }).filter(d => d.n_arrived > 0 && d.n_sched >= minSched);
  }
  if (mode === "Airport") return roll(T1.filter(inPeriod), d => d.airport, 1);
  if (mode === "Airline") return roll(T2.filter(inPeriod), d => d.airline, MIN.airline);
  const yearRows = T1.filter(d => year === "All" || d.year === year);
  return d3.sort(roll(yearRows, d => d.month, 1).map(d => ({ ...d, label: MONTHS[d.label - 1] })), d => MONTHS.indexOf(d.label));
}

export function linearFit(points) {
  const mx = d3.mean(points, p => p[0]), my = d3.mean(points, p => p[1]);
  const sxx = d3.sum(points, p => (p[0] - mx) ** 2);
  const syy = d3.sum(points, p => (p[1] - my) ** 2);
  const sxy = d3.sum(points, p => (p[0] - mx) * (p[1] - my));
  if (!sxx || !syy) return null;
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx, r: sxy / Math.sqrt(sxx * syy) };
}

// Fitted line clipped to the plot box, returned as two points or null
export function fitSegment(fit, [xa, xb], [ya, yb]) {
  const candidates = [[xa, fit.intercept + fit.slope * xa], [xb, fit.intercept + fit.slope * xb]];
  if (fit.slope !== 0) candidates.push([(ya - fit.intercept) / fit.slope, ya], [(yb - fit.intercept) / fit.slope, yb]);
  const visible = candidates
    .filter(([px, py]) => px >= xa && px <= xb && py >= ya && py <= yb)
    .sort((a, b) => d3.ascending(a[0], b[0]));
  return visible.length >= 2 ? [visible[0], visible[visible.length - 1]] : null;
}

export function causeShares(src) {
  const total = d3.sum(CAUSES, c => src[c.key]);
  return CAUSES.map(c => ({ ...c, minutes: src[c.key], pct: total ? src[c.key] / total * 100 : 0 }));
}
