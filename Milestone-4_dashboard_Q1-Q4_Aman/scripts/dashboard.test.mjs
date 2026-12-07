import { readFile } from "node:fs/promises";
import { test } from "node:test";
import assert from "node:assert/strict";
import { autoType, csvParse } from "d3";
import { getTop50 } from "../src/data.js";

const load = async name => csvParse(await readFile(new URL(`../public/data/${name}`, import.meta.url), "utf8"), autoType);

test("the shared airport selector matches the Q5-Q8 airport data", async () => {
  const [q1, t0] = await Promise.all([load("q1_landscape.csv"), load("T0_airports.csv")]);
  const selected = getTop50(q1).map(d => d.iata).sort();
  assert.equal(selected.length, 50);
  assert.ok(selected.includes("SJU"));
  assert.deepEqual(selected, t0.map(d => d.iata).sort());
});

test("each selectable airport has data in the airport-focused chapters", async () => {
  const [q1, q2, q3, q4, t1, t3] = await Promise.all([
    load("q1_landscape.csv"), load("q2_hotspots.csv"), load("q3_airline_performance.csv"),
    load("q4_seasonality_airports.csv"), load("T1_airport_month.csv"), load("T3_airport_month_hour.csv")
  ]);
  const sources = [
    ["Q2", new Set(q2.filter(d => d.n_arrived >= 1000).map(d => d.iata))],
    ["Q3", new Set(q3.filter(d => d.n_arrived >= 1000).map(d => d.airport))],
    ["Q4", new Set(q4.map(d => d.airport))],
    ["Q5/Q8", new Set(t1.map(d => d.airport))],
    ["Q5 hourly", new Set(t3.map(d => d.airport))]
  ];
  for (const airport of getTop50(q1)) {
    for (const [chapter, ids] of sources) {
      assert.ok(ids.has(airport.iata), `${chapter} is missing ${airport.iata}`);
    }
  }
});
