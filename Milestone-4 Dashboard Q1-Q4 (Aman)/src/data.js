import { useEffect, useState } from "react";
import * as d3 from "d3";

const cache = {};
export const loadCsv = f =>
  (cache[f] ??= d3.text(`${import.meta.env.BASE_URL}data/${f}`).then(text => {
    // A missing file makes the dev server return index.html instead of a 404
    if (/^\s*<(!doctype|html)/i.test(text))
      throw new Error(`${f} was not found. Put it in public/data/ (exact file name), then restart npm run dev.`);
    return d3.csvParse(text, d3.autoType);
  }));

// Loads several CSVs from /public/data and returns {data: [rows, rows, ...] | null, error}
export function useData(files) {
  const [state, setState] = useState({ data: null, error: null });
  useEffect(() => {
    let live = true;
    Promise.all(files.map(loadCsv))
      .then(data => live && setState({ data, error: null }))
      .catch(error => live && setState({ data: null, error }));
    return () => { live = false; };
    // eslint-disable-next-line
  }, []);
  return state;
}

export const getTop50 = rows =>
  rows
    .map(d => ({ ...d, total_flights: d.n_sched_arr + d.n_sched_dep }))
    .filter(d => d.iata !== "SJU")
    .sort((a, b) => b.total_flights - a.total_flights)
    .slice(0, 50)
    .map((d, i) => ({ ...d, rank: i + 1 }));

export const fmt = d3.format(",");
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const CARRIERS = {
  AA: "American", MQ: "Envoy", OO: "SkyWest", DL: "Delta", OH: "PSA", NK: "Spirit", UA: "United",
  F9: "Frontier", AS: "Alaska", B6: "JetBlue", WN: "Southwest", YX: "Republic", "9E": "Endeavor",
  YV: "Mesa", G4: "Allegiant", HA: "Hawaiian", QX: "Horizon", CP: "Compass", ZW: "Air Wisconsin",
  EV: "ExpressJet", MX: "Breeze", SY: "Sun Country", G7: "GoJet", C5: "CommuteAir", AX: "Trans States"
};
export const carrierName = c => (CARRIERS[c] ? `${CARRIERS[c]} (${c})` : String(c));

export const corr = (a, b) => {
  const ma = d3.mean(a), mb = d3.mean(b);
  return d3.sum(a, (v, i) => (v - ma) * (b[i] - mb)) /
    Math.sqrt(d3.sum(a, v => (v - ma) ** 2) * d3.sum(b, v => (v - mb) ** 2));
};
