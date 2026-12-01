const _1 = (md) => {
return (
md`# Why is my flight late?
**Team 6 - The Visual Suspects** (Aman Mallik, Dheeraj Pakala)

Domestic flights at the 50 busiest US airports, January 2023 to December 2025 (BTS On-Time Reporting Carrier Performance).
A flight is **delayed** if it arrives 15 or more minutes after its scheduled arrival (BTS definition). A **failure** is a cancelled or diverted flight.
Delay statistics use completed (non-cancelled, non-diverted) flights; failure rates use scheduled arrivals.
This is descriptive only, we do not claim any factor *causes* delays.`
)
};

const _4 = async () => {
const {default: us} = await import("https://esm.sh/us-atlas/states-10m.json", {with: {type: "json"}}).then((module) => {
  if (!("default" in module)) throw new SyntaxError(`export 'default' not found`);
  return module;
});

return {us};
};

const _5 = async (FileAttachment,display) => {
const airports = await FileAttachment("T0_airports.csv").csv({typed: true});
const T1 = await FileAttachment("T1_airport_month.csv").csv({typed: true});
const T1p = await FileAttachment("T1p_airport_period.csv").csv({typed: true});
const T2 = await FileAttachment("T2_airport_airline_month.csv").csv({typed: true});
const T3 = await FileAttachment("T3_airport_month_hour.csv").csv({typed: true});
const T4 = await FileAttachment("T4_route_month.csv").csv({typed: true});
display({airports: airports.length, T1: T1.length, T1p: T1p.length, T2: T2.length, T3: T3.length, T4: T4.length});
display(T1[0]); display(T1p[0]); display(T2[0]); display(T3[0]); display(T4[0]);
return {airports,T1,T1p,T2,T3,T4};
};

const _6 = (d3,airports,T2) => {
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MIN = {airline: 1000, hour: 30};   // reliability rules from Milestone 2
const fmtInt = d3.format(",");
const fmt1 = d3.format(".1f");
const names = new Map(airports.map(d => [d.iata, d]));
const coords = new Map(airports.map(d => [d.iata, [d.lon, d.lat]]));
const airlineNames = new Map(T2.map(d => [d.airline, d.airline_name]));
return {monthNames,MIN,fmtInt,fmt1,names,coords,airlineNames};
};

const _7 = (view,Inputs) => {
const year = view(Inputs.select(["All", 2023, 2024, 2025], {label: "Year", value: "All", format: String}));
return {year};
};

const _8 = (view,Inputs,d3,monthNames) => {
const month = view(Inputs.select(["All", ...d3.range(1, 13)], {
  label: "Month",
  value: "All",
  format: m => m === "All" ? "All months" : monthNames[m - 1]
}));
return {month};
};

const _9 = (Inputs,airports,names,view) => {
const airportInput = Inputs.select(airports.map(d => d.iata).sort(), {
  label: "Airport",
  value: "ATL",
  format: c => c + " - " + names.get(c).city
});
const airport = view(airportInput);
return {airportInput,airport};
};

const _10 = (year,month,monthNames,airportInput,Event) => {
const periodText = (year === "All" ? "2023-2025" : year) + (month === "All" ? "" : ", " + monthNames[month - 1] + " only");
const inPeriod = d => (year === "All" || d.year === year) && (month === "All" || d.month === month);
// click on a circle -> change the airport selector
function pickAirport(code) {
  airportInput.value = code;
  airportInput.dispatchEvent(new Event("input", {bubbles: true}));
}
return {periodText,inPeriod,pickAirport};
};

const _11 = (T1,inPeriod,d3,names,T1p,year) => {
const t1 = T1.filter(inPeriod);

// one row per airport for the selected period (this is what Q1, Q2, Q8 use)
const airportStats = (() => {
  const out = Array.from(d3.group(t1, d => d.airport), ([iata, v]) => {
    const s = k => d3.sum(v, d => d[k]);
    const info = names.get(iata);
    return {
      iata, name: info.name, city: info.city, lat: info.lat, lon: info.lon,
      n_sched_arr: s("n_sched_arr"), n_sched_dep: s("n_sched_dep"),
      n_flights: s("n_sched_arr") + s("n_sched_dep"),
      n_arrived: s("n_arrived"), n_delayed15: s("n_delayed15"),
      sum_delay: s("sum_arr_delay"),
      n_cancelled: s("n_cancelled"), n_diverted: s("n_diverted"),
      min_carrier: s("min_carrier"), min_weather: s("min_weather"), min_nas: s("min_nas"),
      min_security: s("min_security"), min_late_aircraft: s("min_late_aircraft"),
      mean_delay: s("sum_arr_delay") / s("n_arrived"),
      share: s("n_delayed15") / s("n_arrived") * 100
    };
  });
  out.sort((a, b) => d3.descending(a.n_flights, b.n_flights));
  out.forEach((d, i) => d.rank = i + 1);
  return out;
})();

// medians cannot be added up, so they only exist for whole years (T1p)
const medianOf = new Map(
  T1p.filter(d => String(d.period) === (year === "All" ? "all" : String(year)))
     .map(d => [d.airport, d.median_arr_delay])
);

// default "hotspots" = 10 airports with the highest mean arrival delay (Q2)
const hotspots = new Set(
  d3.sort(airportStats, (a, b) => d3.descending(a.mean_delay, b.mean_delay)).slice(0, 10).map(d => d.iata)
);

// same delay colour scale in every view (blue = early, red = late)
const delayColor = d3.scaleDiverging()
  .domain([-10, 0, 20])
  .interpolator(t => d3.interpolateRdBu(1 - t))
  .clamp(true);

const projection = d3.geoAlbersUsa().scale(1300).translate([487.5, 305]);
return {t1,airportStats,medianOf,hotspots,delayColor,projection};
};

const _12 = (d3,invalidation) => {
// tooltip div, removed when the cell is re-run
const tip = (() => {
  const div = d3.select(document.body).append("div")
    .style("position", "absolute")
    .style("pointer-events", "none")
    .style("background", "white")
    .style("border", "1px solid #888")
    .style("padding", "5px 8px")
    .style("font", "12px sans-serif")
    .style("opacity", 0)
    .style("z-index", 10);
  invalidation.then(() => div.remove());
  return {
    show(event, content) {
      div.html(content).style("opacity", 1)
        .style("left", (event.pageX + 12) + "px")
        .style("top", (event.pageY + 12) + "px");
    },
    hide() { div.style("opacity", 0); }
  };
})();

// hatch pattern for "insufficient data" + one fill pattern per delay cause
function addDefs(svg) {
  const defs = svg.append("defs");
  const hatch = defs.append("pattern").attr("id", "hatch")
    .attr("width", 5).attr("height", 5)
    .attr("patternUnits", "userSpaceOnUse").attr("patternTransform", "rotate(45)");
  hatch.append("rect").attr("width", 5).attr("height", 5).attr("fill", "#fff");
  hatch.append("line").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 5)
    .attr("stroke", "#999").attr("stroke-width", 1.5);

  const cols = ["#e69f00", "#56b4e9", "#009e73", "#cc79a7", "#999999"];
  cols.forEach((c, i) => {
    const p = defs.append("pattern").attr("id", "cause" + i)
      .attr("width", 6).attr("height", 6).attr("patternUnits", "userSpaceOnUse");
    p.append("rect").attr("width", 6).attr("height", 6).attr("fill", c);
    if (i === 1) p.append("line").attr("x1", 0).attr("y1", 6).attr("x2", 6).attr("y2", 0).attr("stroke", "#000").attr("stroke-width", 1);
    if (i === 2) p.append("circle").attr("cx", 3).attr("cy", 3).attr("r", 1.2).attr("fill", "#000");
    if (i === 3) p.append("line").attr("x1", 0).attr("y1", 3).attr("x2", 6).attr("y2", 3).attr("stroke", "#000").attr("stroke-width", 1);
    if (i === 4) {
      p.append("line").attr("x1", 0).attr("y1", 0).attr("x2", 6).attr("y2", 6).attr("stroke", "#000").attr("stroke-width", 1);
      p.append("line").attr("x1", 0).attr("y1", 6).attr("x2", 6).attr("y2", 0).attr("stroke", "#000").attr("stroke-width", 1);
    }
  });
}
return {tip,addDefs};
};

const _26 = (md) => {
return (
md`## Q5. At what hour of the day do delays build, and is it different in better months?
For the selected airport, the three months with the highest share delayed ("worst") are compared with the three lowest ("best"). Months are ranked within the selected year (or across all three years). The month selector is not used here.
**The x axis is the *scheduled arrival* hour, not departure.** Hours with fewer than 30 completed arrivals in a group are left as gaps and marked with an x; do not read advice from those.`
)
};

const _27 = (view,Inputs) => {
const q5measure = view(Inputs.radio(["Mean arrival delay (min)", "Share delayed (%)"], {label: "Measure", value: "Mean arrival delay (min)"}));
return {q5measure};
};

function hourProfiles(q5measure, year, d3, T1, airport, T3, MIN) {
  const useShare = q5measure === "Share delayed (%)";
  const yearOk = d => year === "All" || d.year === year;

  const monthly = d3.rollups(T1.filter(d => d.airport === airport && yearOk(d)),
      v => ({n: d3.sum(v, d => d.n_arrived), d: d3.sum(v, d => d.n_delayed15)}), d => d.month)
    .filter(([m, s]) => s.n > 0)
    .map(([m, s]) => ({month: m, share: s.d / s.n}))
    .sort((a, b) => d3.ascending(a.share, b.share));

  const best = monthly.slice(0, 3).map(d => d.month);
  const worst = monthly.slice(-3).map(d => d.month);

  const hourRows = T3.filter(d => d.airport === airport && yearOk(d));
  function profile(months) {
    const byHour = d3.rollup(hourRows.filter(d => months.includes(d.month)),
      v => ({n: d3.sum(v, d => d.n_arrived), d: d3.sum(v, d => d.n_delayed15), s: d3.sum(v, d => d.sum_arr_delay)}), d => d.arr_hour);
    return d3.range(24).map(h => {
      const s = byHour.get(h);
      const n = s ? s.n : 0;
      return {hour: h, n, ok: n >= MIN.hour,
        value: n ? (useShare ? s.d / n * 100 : s.s / n) : null};
    });
  }
  const pw = profile(worst), pb = profile(best);
  return {best, worst, pw, pb};
}

const _28 = (display,q5measure,year,d3,T1,airport,T3,MIN,monthNames,fmt1,tip,fmtInt) => {
display((() => {
  const useShare = q5measure === "Share delayed (%)";
  const {best, worst, pw, pb} = hourProfiles(q5measure, year, d3, T1, airport, T3, MIN);

  const width = 980, height = 430;
  const margin = {top: 75, right: 30, bottom: 60, left: 60};
  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height])
    .style("max-width", "100%").style("height", "auto").style("font-family", "sans-serif");

  const mname = ms => ms.map(m => monthNames[m - 1]).join(", ");
  svg.append("text").attr("x", 10).attr("y", 20).attr("font-size", 13).attr("font-weight", "bold")
    .text(`${airport}: ${useShare ? "share delayed" : "mean arrival delay"} by scheduled arrival hour`);
  svg.append("text").attr("x", 10).attr("y", 40).attr("font-size", 12).attr("fill", "#b2182b").text("Solid: worst 3 months (" + mname(worst) + ")");
  svg.append("text").attr("x", 10).attr("y", 57).attr("font-size", 12).attr("fill", "#2166ac").text("Dashed: best 3 months (" + mname(best) + ")");

  const good = pw.concat(pb).filter(d => d.ok);
  if (!good.length) {
    svg.append("text").attr("x", margin.left).attr("y", 130).text("Not enough flights per hour for this airport.");
    return svg.node();
  }

  const x = d3.scaleLinear().domain([0, 23]).range([margin.left, width - margin.right]);
  const y = d3.scaleLinear().domain(d3.extent(good.map(d => d.value).concat([0]))).nice().range([height - margin.bottom, margin.top]);

  svg.append("g").attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).ticks(12).tickFormat(h => String(h).padStart(2, "0") + ":00"));
  svg.append("g").attr("transform", `translate(${margin.left},0)`).call(d3.axisLeft(y));
  svg.append("text").attr("x", width / 2).attr("y", height - 12).attr("text-anchor", "middle").attr("font-size", 12)
    .text("Scheduled arrival hour (local time)");
  svg.append("text").attr("transform", "rotate(-90)").attr("x", -(height / 2)).attr("y", 16).attr("text-anchor", "middle").attr("font-size", 12)
    .text(useShare ? "Share of arrivals delayed 15+ min (%)" : "Mean arrival delay (minutes)");
  svg.append("line").attr("x1", margin.left).attr("x2", width - margin.right).attr("y1", y(0)).attr("y2", y(0)).attr("stroke", "#bbb");

  const line = d3.line().defined(d => d.ok).x(d => x(d.hour)).y(d => y(d.value));
  svg.append("path").datum(pw).attr("d", line).attr("fill", "none").attr("stroke", "#b2182b").attr("stroke-width", 2.5);
  svg.append("path").datum(pb).attr("d", line).attr("fill", "none").attr("stroke", "#2166ac").attr("stroke-width", 2.5).attr("stroke-dasharray", "6,4");

  svg.append("g").selectAll("circle").data(pw.filter(d => d.ok)).join("circle")
    .attr("cx", d => x(d.hour)).attr("cy", d => y(d.value)).attr("r", 3).attr("fill", "#b2182b");
  svg.append("g").selectAll("rect").data(pb.filter(d => d.ok)).join("rect")
    .attr("x", d => x(d.hour) - 3).attr("y", d => y(d.value) - 3).attr("width", 6).attr("height", 6)
    .attr("fill", "#fff").attr("stroke", "#2166ac").attr("stroke-width", 1.5);

  svg.append("g").attr("font-size", 11).attr("fill", "#888").attr("text-anchor", "middle").selectAll("text")
    .data(d3.range(24).filter(h => !pw[h].ok || !pb[h].ok)).join("text")
    .attr("x", h => x(h)).attr("y", height - margin.bottom - 6).text("x");

  svg.append("g").selectAll("rect").data(d3.range(24)).join("rect")
    .attr("x", h => x(h) - 11).attr("width", 22).attr("y", margin.top).attr("height", height - margin.top - margin.bottom)
    .attr("fill", "transparent")
    .on("mousemove", (event, h) => {
      const f = p => p.ok ? fmt1(p.value) + (useShare ? "%" : " min") : "insufficient data";
      tip.show(event, `<b>${String(h).padStart(2, "0")}:00</b><br>worst: ${f(pw[h])} (n=${fmtInt(pw[h].n)})<br>best: ${f(pb[h])} (n=${fmtInt(pb[h].n)})`);
    })
    .on("mouseleave", () => tip.hide());

  return svg.node();
})());
};

const _29 = (view,Inputs) => {
const minFlights = view(Inputs.range([50, 5000], {label: "Min. completed arrivals per route", value: 1000, step: 50}));
return {minFlights};
};

const _30 = (view,Inputs) => {
const topK = view(Inputs.range([5, 60], {label: "Top K routes on the map", value: 20, step: 1}));
return {topK};
};

const _31 = (d3,T4,inPeriod,hotspots,minFlights) => {
const routeStats = Array.from(d3.group(T4.filter(inPeriod), d => d.origin + "-" + d.dest), ([key, v]) => {
  const s = k => d3.sum(v, d => d[k]);
  const n = s("n_arrived");
  return {
    key, origin: v[0].origin, dest: v[0].dest,
    n_sched: s("n_sched"), n_arrived: n, n_delayed15: s("n_delayed15"), sum_delay: s("sum_arr_delay"),
    n_cancelled: s("n_cancelled"), n_diverted: s("n_diverted"),
    mean: s("sum_arr_delay") / n,
    share: s("n_delayed15") / n * 100,
    hot: hotspots.has(v[0].origin) || hotspots.has(v[0].dest)
  };
}).filter(d => d.n_arrived > 0);

// both endpoints are already in the top 50 because T4 was filtered that way
const eligible = routeStats.filter(d => d.n_arrived >= minFlights);
return {routeStats,eligible};
};

const _32 = (md) => {
return (
md`## Q6. Which routes carry the delays, and do they cluster around hotspot airports?
Arc colour is mean arrival delay (same scale everywhere), arc width is the number of completed arrivals. Black rings are the default hotspot airports from Q2. Hover an arc or a list row to highlight it. Routes brushed in the Q7 scatter get a dark outline.`
)
};

const _33 = (display,d3,projection,topojson,us,eligible,topK,fmtInt,minFlights,periodText,airportStats,hotspots,coords,brushed,delayColor,fmt1,tip) => {
display((() => {
  const width = 1260, height = 610;
  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height])
    .style("max-width", "100%").style("height", "auto").style("font-family", "sans-serif");
  const path = d3.geoPath(projection);

  svg.append("path").datum(topojson.feature(us, us.objects.states)).attr("d", path).attr("fill", "#f2f0ea");
  svg.append("path").datum(topojson.mesh(us, us.objects.states, (a, b) => a !== b))
    .attr("d", path).attr("fill", "none").attr("stroke", "#fff");

  const top = d3.sort(eligible, (a, b) => d3.descending(a.mean, b.mean)).slice(0, topK);

  svg.append("text").attr("x", 10).attr("y", 20).attr("font-size", 13).attr("font-weight", "bold")
    .text(`${top.length} most delayed of ${fmtInt(eligible.length)} routes with at least ${fmtInt(minFlights)} arrivals, ${periodText}`);

  const shown = airportStats.filter(d => projection([d.lon, d.lat]));
  svg.append("g").selectAll("circle").data(shown).join("circle")
    .attr("cx", d => projection([d.lon, d.lat])[0]).attr("cy", d => projection([d.lon, d.lat])[1])
    .attr("r", 3).attr("fill", "#777");
  svg.append("g").selectAll("circle").data(shown.filter(d => hotspots.has(d.iata))).join("circle")
    .attr("cx", d => projection([d.lon, d.lat])[0]).attr("cy", d => projection([d.lon, d.lat])[1])
    .attr("r", 9).attr("fill", "none").attr("stroke", "#000").attr("stroke-width", 1.8);

  function arc(d) {
    const p0 = projection(coords.get(d.origin)), p1 = projection(coords.get(d.dest));
    if (!p0 || !p1) return null;
    const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
    return `M${p0[0]},${p0[1]}Q${mx - dy * 0.2},${my + dx * 0.2} ${p1[0]},${p1[1]}`;
  }

  const w = d3.scaleSqrt().domain(d3.extent(top, d => d.n_arrived)).range([1.2, 6]);

  const brushedTop = top.filter(d => brushed.has(d.key));
  svg.append("g").selectAll("path").data(brushedTop).join("path")
    .attr("d", arc).attr("fill", "none").attr("stroke", "#000").attr("stroke-width", d => w(d.n_arrived) + 3);

  const arcs = svg.append("g").selectAll("path").data(top).join("path")
    .attr("d", arc).attr("fill", "none")
    .attr("stroke", d => delayColor(d.mean)).attr("stroke-width", d => w(d.n_arrived))
    .attr("opacity", 0.8).style("cursor", "pointer");

  const list = svg.append("g").attr("transform", "translate(1000,40)");
  list.append("text").attr("font-weight", "bold").attr("font-size", 12).text("Most delayed routes");
  const shownList = top.slice(0, 15);
  const rowsG = list.selectAll("g").data(shownList).join("g")
    .attr("transform", (d, i) => `translate(0,${20 + i * 36})`).style("cursor", "pointer");
  rowsG.append("rect").attr("class", "bg").attr("width", 250).attr("height", 33).attr("fill", "#fff").attr("stroke", "#ddd");
  rowsG.append("rect").attr("width", 8).attr("height", 33).attr("fill", d => delayColor(d.mean));
  rowsG.append("text").attr("x", 14).attr("y", 14).attr("font-size", 12).attr("font-weight", "bold")
    .text((d, i) => `${i + 1}. ${d.origin} to ${d.dest}${d.hot ? "  (touches hotspot)" : ""}`);
  rowsG.append("text").attr("x", 14).attr("y", 28).attr("font-size", 10)
    .text(d => `mean ${d.mean > 0 ? "+" : ""}${fmt1(d.mean)} min | ${fmt1(d.share)}% delayed | n=${fmtInt(d.n_arrived)}`);

  function highlight(key) {
    arcs.attr("opacity", d => key == null || d.key === key ? 0.9 : 0.08);
    rowsG.select(".bg").attr("fill", d => d.key === key ? "#ffe9a8" : "#fff");
  }
  arcs.on("mouseover", (event, d) => highlight(d.key))
    .on("mousemove", (event, d) => tip.show(event, `<b>${d.origin} to ${d.dest}</b><br>completed arrivals: ${fmtInt(d.n_arrived)}<br>mean delay: ${fmt1(d.mean)} min<br>delayed (15+): ${fmt1(d.share)}%`))
    .on("mouseleave", () => { highlight(null); tip.hide(); });
  rowsG.on("mouseover", (event, d) => highlight(d.key)).on("mouseleave", () => highlight(null));

  const grad = svg.append("defs").append("linearGradient").attr("id", "routegrad");
  d3.range(0, 11).forEach(i => grad.append("stop").attr("offset", i * 10 + "%").attr("stop-color", delayColor(-10 + i * 3)));
  svg.append("rect").attr("x", 20).attr("y", 570).attr("width", 200).attr("height", 10).attr("fill", "url(#routegrad)");
  [[-10, "-10 min"], [0, "0"], [20, "+20 min"]].forEach(([v, t]) => {
    const px = 20 + (v + 10) / 30 * 200;
    svg.append("text").attr("x", px).attr("y", 594).attr("font-size", 10).attr("text-anchor", "middle").text(t);
  });
  svg.append("text").attr("x", 20).attr("y", 562).attr("font-size", 10).text("Mean arrival delay (arc width = arrivals)");

  return svg.node();
})());
};

const _34 = (md) => {
return (
md`## Q7. Are the worst routes also the busiest?
Every route above the minimum count is shown (not only the top K from Q6). Circles are routes touching a hotspot airport, triangles are the others. The dashed line is the flight-weighted mean delay. Drag a box to brush routes, they are outlined on the Q6 map.`
)
};

const _35 = (eligible,html,d3,fmtInt,periodText,Event,fmt1,tip,view) => {
const brushedNode = (() => {
  const width = 980, height = 500;
  const margin = {top: 40, right: 30, bottom: 55, left: 60};

  if (eligible.length === 0) {
    return Object.assign(html`<p>No routes reach the minimum count. Lower the slider above.</p>`, {value: new Set()});
  }

  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height])
    .style("max-width", "100%").style("height", "auto").style("font-family", "sans-serif");
  const node = svg.node();
  node.value = new Set();

  const x = d3.scaleLog().domain(d3.extent(eligible, d => d.n_arrived)).nice().range([margin.left, width - margin.right]);
  const y = d3.scaleLinear().domain(d3.extent(eligible.map(d => d.mean).concat([0]))).nice().range([height - margin.bottom, margin.top]);
  const wMean = d3.sum(eligible, d => d.sum_delay) / d3.sum(eligible, d => d.n_arrived);

  svg.append("text").attr("x", 10).attr("y", 20).attr("font-size", 13).attr("font-weight", "bold")
    .text(`${fmtInt(eligible.length)} routes, ${periodText}`);

  svg.append("g").attr("transform", `translate(0,${height - margin.bottom})`).call(d3.axisBottom(x).ticks(6, "~s"));
  svg.append("g").attr("transform", `translate(${margin.left},0)`).call(d3.axisLeft(y));
  svg.append("text").attr("x", width / 2).attr("y", height - 12).attr("text-anchor", "middle").attr("font-size", 12)
    .text("Completed arrivals on the route (log scale)");
  svg.append("text").attr("transform", "rotate(-90)").attr("x", -(height / 2)).attr("y", 16).attr("text-anchor", "middle").attr("font-size", 12)
    .text("Mean arrival delay (minutes)");

  const brushG = svg.append("g");
  brushG.call(d3.brush()
    .extent([[margin.left, margin.top], [width - margin.right, height - margin.bottom]])
    .on("end", ({selection}) => {
      if (!selection) node.value = new Set();
      else {
        const [[x0, y0], [x1, y1]] = selection;
        node.value = new Set(eligible.filter(d => {
          const px = x(d.n_arrived), py = y(d.mean);
          return px >= x0 && px <= x1 && py >= y0 && py <= y1;
        }).map(d => d.key));
      }
      node.dispatchEvent(new Event("input"));
    }));

  svg.append("line").attr("x1", margin.left).attr("x2", width - margin.right).attr("y1", y(wMean)).attr("y2", y(wMean))
    .attr("stroke", "#444").attr("stroke-dasharray", "5,4").attr("pointer-events", "none");
  svg.append("text").attr("x", width - margin.right).attr("y", y(wMean) - 5).attr("text-anchor", "end").attr("font-size", 10)
    .text("weighted mean " + fmt1(wMean) + " min");

  svg.append("g").selectAll("path").data(eligible).join("path")
    .attr("transform", d => `translate(${x(d.n_arrived)},${y(d.mean)})`)
    .attr("d", d => d3.symbol().type(d.hot ? d3.symbolCircle : d3.symbolTriangle).size(45)())
    .attr("fill", d => d.hot ? "#b2182b" : "none")
    .attr("fill-opacity", 0.7)
    .attr("stroke", d => d.hot ? "#b2182b" : "#555").attr("stroke-width", 1.1)
    .on("mousemove", (event, d) => tip.show(event,
      `<b>${d.origin} to ${d.dest}</b>${d.hot ? " (touches hotspot)" : ""}<br>completed arrivals: ${fmtInt(d.n_arrived)}<br>mean delay: ${fmt1(d.mean)} min<br>delayed (15+): ${fmt1(d.share)}%`))
    .on("mouseleave", () => tip.hide());

  svg.append("g").attr("font-size", 10).selectAll("text")
    .data(d3.sort(eligible, (a, b) => d3.descending(a.mean, b.mean)).slice(0, 6)).join("text")
    .attr("x", d => x(d.n_arrived) + 7).attr("y", d => y(d.mean) + 3).attr("pointer-events", "none")
    .text(d => d.origin + "-" + d.dest);

  svg.append("circle").attr("cx", width - 190).attr("cy", 18).attr("r", 4).attr("fill", "#b2182b");
  svg.append("text").attr("x", width - 180).attr("y", 22).attr("font-size", 11).text("touches hotspot");
  svg.append("path").attr("transform", `translate(${width - 85},18)`).attr("d", d3.symbol().type(d3.symbolTriangle).size(45)())
    .attr("fill", "none").attr("stroke", "#555");
  svg.append("text").attr("x", width - 75).attr("y", 22).attr("font-size", 11).text("other");

  return node;
})();
const brushed = view(brushedNode);
return {brushedNode,brushed};
};

const _36 = (md) => {
return (
md`## Q8. When delays turn into failures, do the same airports, airlines and months show up?
Each dot is one airport, airline or calendar month. X is the share of **completed** arrivals delayed 15+ min. Y is the cancellation (left) or diversion (right) rate as a share of **scheduled** arrivals. The line is a least-squares fit, r is printed on each panel. Airlines need 1,000+ scheduled arrivals. Month mode ignores the month selector.`
)
};

const _37 = (view,Inputs) => {
const q8mode = view(Inputs.radio(["Airport", "Airline", "Month"], {label: "Compare by", value: "Airport"}));
return {q8mode};
};

const _38 = (d3,q8mode,t1,T2,inPeriod,MIN,T1,year,monthNames) => {
const q8Data = (() => {
  function roll(records, keyFn, minSched) {
    return Array.from(d3.group(records, keyFn), ([label, v]) => {
      const s = k => d3.sum(v, d => d[k]);
      const o = {label, n_sched: s("n_sched_arr"), n_arrived: s("n_arrived"), n_del: s("n_delayed15"), n_can: s("n_cancelled"), n_div: s("n_diverted")};
      o.delay = o.n_del / o.n_arrived * 100;
      o.cancel = o.n_can / o.n_sched * 100;
      o.divert = o.n_div / o.n_sched * 100;
      return o;
    }).filter(d => d.n_arrived > 0 && d.n_sched >= minSched);
  }
  if (q8mode === "Airport") return roll(t1, d => d.airport, 1);
  if (q8mode === "Airline") return roll(T2.filter(inPeriod), d => d.airline, MIN.airline);
  const yr = T1.filter(d => year === "All" || d.year === year);
  return roll(yr, d => d.month, 1).map(d => ({...d, label: monthNames[d.label - 1]}));
})();

function linearFit(pts) {
  const mx = d3.mean(pts, p => p[0]), my = d3.mean(pts, p => p[1]);
  const sxx = d3.sum(pts, p => (p[0] - mx) ** 2);
  const syy = d3.sum(pts, p => (p[1] - my) ** 2);
  const sxy = d3.sum(pts, p => (p[0] - mx) * (p[1] - my));
  if (!sxx || !syy) return null;
  const slope = sxy / sxx;
  return {slope, intercept: my - slope * mx, r: sxy / Math.sqrt(sxx * syy)};
}
return {q8Data,linearFit};
};

const _39 = (display,d3,q8mode,year,periodText,q8Data,linearFit,airport,tip,fmtInt,fmt1) => {
display((() => {
  const width = 980, height = 440;
  const margin = {top: 50, bottom: 55};
  const panelW = 400;
  const h = height - margin.top - margin.bottom;
  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height])
    .style("max-width", "100%").style("height", "auto").style("font-family", "sans-serif");

  svg.append("text").attr("x", 10).attr("y", 20).attr("font-size", 13).attr("font-weight", "bold")
    .text(`Failures vs. delays by ${q8mode.toLowerCase()}, ${q8mode === "Month" ? (year === "All" ? "2023-2025" : year) : periodText}`);

  if (q8Data.length < 3) {
    svg.append("text").attr("x", 10).attr("y", 60).text("Too few entities to plot. Widen the period or switch the comparison.");
    return svg.node();
  }

  const x = d3.scaleLinear().domain([0, d3.max(q8Data, d => d.delay)]).nice().range([0, panelW]);

  const panels = [
    {key: "cancel", title: "Delay share vs. cancellation rate", ylab: "Cancelled (% of scheduled arrivals)"},
    {key: "divert", title: "Delay share vs. diversion rate", ylab: "Diverted (% of scheduled arrivals)"}
  ];

  panels.forEach((p, i) => {
    const g = svg.append("g").attr("transform", `translate(${65 + i * 470},${margin.top})`);
    const y = d3.scaleLinear().domain([0, d3.max(q8Data, d => d[p.key])]).nice().range([h, 0]);

    g.append("text").attr("y", -14).attr("font-weight", "bold").attr("font-size", 12).text(p.title);
    g.append("g").attr("transform", `translate(0,${h})`).call(d3.axisBottom(x));
    g.append("g").call(d3.axisLeft(y));
    g.append("text").attr("x", panelW / 2).attr("y", h + 42).attr("text-anchor", "middle").attr("font-size", 12)
      .text("Arrivals delayed 15+ min (% of completed)");
    g.append("text").attr("transform", "rotate(-90)").attr("x", -h / 2).attr("y", -45).attr("text-anchor", "middle").attr("font-size", 12)
      .text(p.ylab);

    const fit = linearFit(q8Data.map(d => [d.delay, d[p.key]]));
    if (fit) {
      const [xa, xb] = x.domain();
      const [ya, yb] = y.domain();
      const candidates = [[xa, fit.intercept + fit.slope * xa], [xb, fit.intercept + fit.slope * xb]];
      if (fit.slope !== 0) candidates.push([(ya - fit.intercept) / fit.slope, ya], [(yb - fit.intercept) / fit.slope, yb]);
      const visible = candidates.filter(([px, py]) => px >= xa && px <= xb && py >= ya && py <= yb)
        .sort((a, b) => d3.ascending(a[0], b[0]));
      if (visible.length >= 2) {
        g.append("line").attr("x1", x(visible[0][0])).attr("x2", x(visible[visible.length - 1][0]))
          .attr("y1", y(visible[0][1])).attr("y2", y(visible[visible.length - 1][1]))
          .attr("stroke", "#444").attr("stroke-dasharray", "5,4");
      }
    }
    g.append("text").attr("x", panelW).attr("y", 10).attr("text-anchor", "end").attr("font-size", 11)
      .text(fit ? "r = " + d3.format(".2f")(fit.r) : "r = n/a");

    g.append("g").selectAll("circle").data(q8Data).join("circle")
      .attr("cx", d => x(d.delay)).attr("cy", d => y(d[p.key]))
      .attr("r", d => q8mode === "Airport" && d.label === airport ? 7 : 5)
      .attr("fill", d => q8mode === "Airport" && d.label === airport ? "#b2182b" : "#4a6fa5")
      .attr("fill-opacity", 0.7).attr("stroke", "#222")
      .on("mousemove", (event, d) => tip.show(event,
        `<b>${d.label}</b><br>scheduled arrivals: ${fmtInt(d.n_sched)}<br>delayed (15+): ${fmt1(d.delay)}% of ${fmtInt(d.n_arrived)} completed<br>cancelled: ${fmtInt(d.n_can)} (${d3.format(".2f")(d.cancel)}%)<br>diverted: ${fmtInt(d.n_div)} (${d3.format(".2f")(d.divert)}%)`))
      .on("mouseleave", () => tip.hide());

    const labelled = q8Data.length <= 15 ? q8Data
      : d3.sort(q8Data, (a, b) => d3.descending(a[p.key], b[p.key])).slice(0, 4)
          .concat(q8Data.filter(d => q8mode === "Airport" && d.label === airport));
    g.append("g").attr("font-size", 10).selectAll("text").data(labelled).join("text")
      .attr("x", d => x(d.delay) + 8).attr("y", d => y(d[p.key]) + 3).attr("pointer-events", "none")
      .text(d => d.label);
  });

  return svg.node();
})());
};

const _40 = (md) => {
return (
md`## Why were flights delayed? Cause minutes at the selected airport
BTS splits delay minutes (of delayed flights) into five categories. Each bar adds up to 100% of the airport's delay minutes in the selected period, the second bar is all 50 airports pooled for comparison. Every cause has its own pattern as well as colour.`
)
};

const _41 = () => {
const causes = [
  {key: "min_carrier", label: "Carrier"},
  {key: "min_weather", label: "Weather"},
  {key: "min_nas", label: "National Aviation System"},
  {key: "min_security", label: "Security"},
  {key: "min_late_aircraft", label: "Late-arriving aircraft"}
];
return {causes};
};

const _42 = (display,airportStats,airport,causes,d3,addDefs,periodText,tip,fmtInt,fmt1) => {
display((() => {
  const me = airportStats.find(d => d.iata === airport);
  const rows = [
    {label: airport, src: me},
    {label: "All 50 airports", src: Object.fromEntries(causes.map(c => [c.key, d3.sum(airportStats, d => d[c.key])]))}
  ];

  const width = 980, height = 230;
  const margin = {top: 50, left: 130, right: 30};
  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height])
    .style("max-width", "100%").style("height", "auto").style("font-family", "sans-serif");
  addDefs(svg);

  svg.append("text").attr("x", 10).attr("y", 20).attr("font-size", 13).attr("font-weight", "bold")
    .text(`Share of delay minutes by cause, ${periodText}`);

  if (!me) {
    svg.append("text").attr("x", 10).attr("y", 60).text("No data for this airport and period.");
    return svg.node();
  }

  const x = d3.scaleLinear().domain([0, 100]).range([margin.left, width - margin.right]);
  svg.append("g").attr("transform", `translate(0,${margin.top + 2 * 44 + 4})`).call(d3.axisBottom(x).ticks(5).tickFormat(v => v + "%"));

  rows.forEach((r, i) => {
    const total = d3.sum(causes, c => r.src[c.key]);
    const y0 = margin.top + i * 44;
    svg.append("text").attr("x", margin.left - 8).attr("y", y0 + 24).attr("text-anchor", "end").attr("font-size", 12).text(r.label);
    let acc = 0;
    causes.forEach((c, j) => {
      const pct = total ? r.src[c.key] / total * 100 : 0;
      svg.append("rect").attr("x", x(acc)).attr("y", y0).attr("width", x(acc + pct) - x(acc)).attr("height", 34)
        .attr("fill", `url(#cause${j})`).attr("stroke", "#fff")
        .on("mousemove", event => tip.show(event, `<b>${c.label}</b><br>${fmtInt(r.src[c.key])} min (${fmt1(pct)}%)`))
        .on("mouseleave", () => tip.hide());
      if (pct >= 6) {
        svg.append("text").attr("x", x(acc + pct / 2)).attr("y", y0 + 21).attr("text-anchor", "middle").attr("font-size", 11)
          .attr("font-weight", "bold").attr("paint-order", "stroke").attr("stroke", "#fff").attr("stroke-width", 3)
          .attr("pointer-events", "none").text(Math.round(pct) + "%");
      }
      acc += pct;
    });
  });

  causes.forEach((c, j) => {
    const lx = margin.left + j * 160;
    svg.append("rect").attr("x", lx).attr("y", height - 28).attr("width", 14).attr("height", 14).attr("fill", `url(#cause${j})`).attr("stroke", "#666");
    svg.append("text").attr("x", lx + 19).attr("y", height - 17).attr("font-size", 10).text(c.label);
  });

  return svg.node();
})());
};

const _43 = (md) => {
return (
md`### Data and tools
BTS On-Time Reporting Carrier Performance (TranStats), 2023-2025; airport coordinates from OurAirports; maps from us-atlas (TopoJSON); charts hand-built with D3 v7 SVG.
Medians (Q2) come from the offline table T1p and are only shown for whole years. Reliability rules: airline at an airport 1,000+ arrivals, hour cell 30+ arrivals.`
)
};

const _45 = (md) => {
return (
md`## Answers (all airports, 2023–2025 combined, default view)
These are descriptive findings. We make no causal claims.

**Q5. At what hour do delays build?**
Delays build through the day. At ATL, arrivals scheduled 07:00–13:00 are on time or early on average (about −1.5 to +2 min, 9–13% delayed). From 14:00 delays climb steadily, reaching about +11.6 min and 26% delayed by 21:00. Late-night arrivals (22:00–01:00) are worst, with 32–43% delayed. Across all airports the pattern is the same: the morning is best and the evening is worst. This fits delays accumulating as late aircraft ripple downstream. Treat hours with few flights (the marked gaps) with caution. The best-versus-worst-month comparison in the chart shows the whole curve shifts up in bad months.

**Q6. Which routes carry the delays, and do they cluster around hotspots?**
Yes, to a large degree. Of the 1,779 routes with 1,000+ arrivals, 39% touch a top-10 hotspot (SJU, DFW, PHL, MCO, FLL, MIA, BOS, TPA, EWR, ORD). 16 of the 20 most delayed routes touch one. The worst are IAH–JFK (+32 min), SAN–FLL (+31), AUS–PHL (+26.4), SJU–PHL (+26.3) and SJU–DCA (+26.2). Many of the worst routes link to the Northeast corridor or Florida/Puerto Rico.

**Q7. Are the worst routes also the busiest?**
No. The correlation between log route volume and mean delay is about +0.20, which is weak. The most delayed routes are mostly mid-sized (1,000–4,000 arrivals), and the highest-volume routes sit near the average. Hotspot routes (circles) are spread across the whole volume range but sit higher on the delay axis.

**Q8. When delays turn into failures, do the same airports, airlines and months show up?**
It depends on the grouping (r between share delayed and failure rate):

| Compare by | Cancellation r | Diversion r |
|---|---|---|
| Airport | +0.44 | +0.35 |
| Airline | −0.11 | +0.28 |
| Month | +0.66 | +0.92 |

- **Months:** delays and diversions rise and fall together, mainly in the summer storm season.
- **Airports:** the link is moderate. Cancellations are highest at EWR (2.7%), LGA (2.6%), DCA (2.3%) and DFW (2.1%). These are the congested Northeast and storm-prone airports.
- **Airlines:** there is no cancellation link. An airline that is often late is not necessarily the one that cancels more.

**Why were flights delayed?**
Across all airports, delay minutes split into late-arriving aircraft 39.8%, carrier 33.7%, National Aviation System 21.0%, weather 5.3% and security 0.2%. Most delay minutes come from knock-on effects and airline operations, not directly from weather. BTS records only the direct weather category. Weather can also be behind delays logged as NAS or late aircraft.`
)
};

const _13 = (md) => {
return (
md`## Q1. Which airports handle the most flights, and how is traffic spread across the country?
Circle area is scheduled arrivals + departures in the selected period. Click a circle to select that airport.
San Juan (SJU) is outside the Albers USA map so it is not drawn here.`
)
};

const _14 = () => {
// const Q1 = display((() => {
//   const width = 975, height = 610;
//   const svg = d3.create("svg")
//     .attr("viewBox", [0, 0, width, height])
//     .style("max-width", "100%").style("height", "auto")
//     .style("font-family", "sans-serif");

//   const path = d3.geoPath(projection);
//   const states = topojson.feature(us, us.objects.states);

//   svg.append("path").datum(states).attr("d", path).attr("fill", "#f2f0ea");
//   svg.append("path").datum(topojson.mesh(us, us.objects.states, (a, b) => a !== b))
//     .attr("d", path).attr("fill", "none").attr("stroke", "#fff").attr("stroke-width", 0.8);

//   const shown = airportStats.filter(d => projection([d.lon, d.lat]));
//   const maxFlights = d3.max(shown, d => d.n_flights);
//   const r = d3.scaleSqrt().domain([0, maxFlights]).range([0, 36]);

//   // big circles first so small ones stay clickable
//   const sorted = d3.sort(shown, (a, b) => d3.descending(a.n_flights, b.n_flights));

//   svg.append("g").selectAll("circle").data(sorted).join("circle")
//     .attr("cx", d => projection([d.lon, d.lat])[0])
//     .attr("cy", d => projection([d.lon, d.lat])[1])
//     .attr("r", d => r(d.n_flights))
//     .attr("fill", "steelblue").attr("fill-opacity", 0.35)
//     .attr("stroke", d => d.iata === airport ? "#000" : "steelblue")
//     .attr("stroke-width", d => d.iata === airport ? 2.5 : 1)
//     .style("cursor", "pointer")
//     .on("mousemove", (event, d) => tip.show(event,
//       `<b>${d.iata}</b> ${d.name}<br>rank ${d.rank} of 50<br>scheduled arrivals: ${fmtInt(d.n_sched_arr)}<br>scheduled departures: ${fmtInt(d.n_sched_dep)}<br>total: ${fmtInt(d.n_flights)}`))
//     .on("mouseleave", () => tip.hide())
//     .on("click", (event, d) => pickAirport(d.iata));

//   svg.append("g").attr("font-size", 11).selectAll("text")
//     .data(shown.filter(d => d.rank <= 12 || d.iata === airport)).join("text")
//     .attr("x", d => projection([d.lon, d.lat])[0])
//     .attr("y", d => projection([d.lon, d.lat])[1] + 4)
//     .attr("text-anchor", "middle")
//     .attr("font-weight", d => d.iata === airport ? "bold" : "normal")
//     .attr("pointer-events", "none")
//     .text(d => d.iata);

//   const legendVals = [maxFlights, maxFlights / 4, maxFlights / 16];
//   const lx = 880, ly = 580;
//   const lg = svg.append("g").attr("font-size", 10);
//   lg.append("text").attr("x", lx - 40).attr("y", ly - 2 * r(maxFlights) - 8).attr("font-weight", "bold").text("Flights");
//   legendVals.forEach(v => {
//     lg.append("circle").attr("cx", lx).attr("cy", ly - r(v)).attr("r", r(v))
//       .attr("fill", "none").attr("stroke", "#666");
//     lg.append("line").attr("x1", lx).attr("x2", lx + 45).attr("y1", ly - 2 * r(v)).attr("y2", ly - 2 * r(v))
//       .attr("stroke", "#666").attr("stroke-dasharray", "2,2");
//     lg.append("text").attr("x", lx + 48).attr("y", ly - 2 * r(v) + 3).text(d3.format(".2s")(v));
//   });

//   svg.append("text").attr("x", 10).attr("y", 20).attr("font-size", 13).attr("font-weight", "bold")
//     .text(`Scheduled arrivals + departures, ${periodText}`);

//   return svg.node();
// })());
};

const _15 = (md) => {
return (
md`## Q2. Are the busiest airports also the most delayed?
Each dot is an airport (x is on a log scale). Filled dots are the 10 airports with the highest mean arrival delay (default hotspots), the dashed line is the all-airport reference.
Both panels share the same y axis. Medians need flight-level data, so they only exist for whole years (month = "All"); otherwise the right panel is marked pending.`
)
};

const _17 = (md) => {
return (
md`## Q3. At the selected airport, do all airlines perform alike?
Bars are mean arrival delay by reporting carrier, the dashed line is the airport average. Hatched bars have fewer than 1,000 completed arrivals in the period, too few to trust. Counts are printed beside each bar.
(Reporting carrier is shown, not the marketing airline, so regional partners such as OO or MQ appear under their own code.)`
)
};

const _18 = () => {
// display((() => {
//   const rows = Array.from(
//     d3.group(T2.filter(d => d.airport === airport && inPeriod(d)), d => d.airline),
//     ([code, v]) => {
//       const n = d3.sum(v, d => d.n_arrived);
//       return {
//         code, name: v[0].airline_name, n,
//         delayed: d3.sum(v, d => d.n_delayed15),
//         mean: d3.sum(v, d => d.sum_arr_delay) / n,
//         share: d3.sum(v, d => d.n_delayed15) / n * 100,
//         enough: n >= MIN.airline
//       };
//     }
//   ).filter(d => d.n > 0);
//   rows.sort((a, b) => d3.descending(a.mean, b.mean));

//   const airportRow = airportStats.find(d => d.iata === airport);
//   const avg = airportRow ? airportRow.mean_delay : 0;

//   const margin = {top: 50, right: 190, bottom: 45, left: 190};
//   const rowH = 28;
//   const width = 980;
//   const height = margin.top + margin.bottom + Math.max(rows.length, 1) * rowH;

//   const svg = d3.create("svg").attr("viewBox", [0, 0, width, height])
//     .style("max-width", "100%").style("height", "auto").style("font-family", "sans-serif");
//   addDefs(svg);

//   svg.append("text").attr("x", 10).attr("y", 22).attr("font-size", 13).attr("font-weight", "bold")
//     .text(`${airport}: mean arrival delay by airline, ${periodText}`);

//   if (rows.length === 0) {
//     svg.append("text").attr("x", 10).attr("y", 60).text("No flights for this airport and period.");
//     return svg.node();
//   }

//   const x = d3.scaleLinear()
//     .domain(d3.extent(rows.map(d => d.mean).concat([0, avg]))).nice()
//     .range([margin.left, width - margin.right]);
//   const y = d3.scaleBand().domain(rows.map(d => d.code)).range([margin.top, height - margin.bottom]).padding(0.25);

//   svg.append("g").attr("transform", `translate(0,${height - margin.bottom})`).call(d3.axisBottom(x));
//   svg.append("text").attr("x", (margin.left + width - margin.right) / 2).attr("y", height - 8)
//     .attr("text-anchor", "middle").attr("font-size", 12).text("Mean arrival delay (minutes)");

//   svg.append("g").selectAll("rect").data(rows).join("rect")
//     .attr("x", d => Math.min(x(0), x(d.mean)))
//     .attr("width", d => Math.abs(x(d.mean) - x(0)))
//     .attr("y", d => y(d.code)).attr("height", y.bandwidth())
//     .attr("fill", d => d.enough ? "#4a6fa5" : "url(#hatch)")
//     .attr("stroke", d => d.enough ? "none" : "#999")
//     .on("mousemove", (event, d) => tip.show(event,
//       `<b>${d.name}</b> (${d.code})<br>completed arrivals: ${fmtInt(d.n)}<br>delayed (15+ min): ${fmt1(d.share)}%<br>mean delay: ${fmt1(d.mean)} min${d.enough ? "" : "<br><i>below threshold</i>"}`))
//     .on("mouseleave", () => tip.hide());

//   svg.append("g").attr("font-size", 12).attr("text-anchor", "end").selectAll("text").data(rows).join("text")
//     .attr("x", margin.left - 8).attr("y", d => y(d.code) + y.bandwidth() / 2 + 4)
//     .text(d => `${d.name} (${d.code})`);

//   svg.append("g").attr("font-size", 11).selectAll("text").data(rows).join("text")
//     .attr("x", width - margin.right + 10).attr("y", d => y(d.code) + y.bandwidth() / 2 + 4)
//     .text(d => `n = ${fmtInt(d.n)} | ${fmt1(d.share)}% delayed${d.enough ? "" : " | n < 1,000"}`);

//   svg.append("line").attr("x1", x(avg)).attr("x2", x(avg)).attr("y1", margin.top - 8).attr("y2", height - margin.bottom)
//     .attr("stroke", "#222").attr("stroke-dasharray", "5,4");
//   svg.append("text").attr("x", x(avg)).attr("y", margin.top - 12).attr("text-anchor", "middle").attr("font-size", 10)
//     .text(`airport average ${fmt1(avg)} min`);

//   return svg.node();
// })());
};

const _19 = (md) => {
return (
md`## Q4. When in the year does the problem occur?
Choose airports or airlines. Defaults are the five worst by share of flights delayed in the selected year(s), but you can pick any rows. The last row is the baseline (all airports, or all airlines in the chosen scope).
Cells with fewer than 30 completed arrivals are hatched.`
)
};

const _20 = () => {
// const q4mode = view(Inputs.radio(["Airports", "Airlines"], {label: "Show", value: "Airports"}));
};

const _21 = () => {
// const q4scope = view(Inputs.radio(["All top-50 airports", "Selected airport"], {label: "Airline scope", value: "All top-50 airports"}));
};

const _22 = () => {
// const q4Records = (() => {
//   if (q4mode === "Airports") {
//     return T1.map(d => ({entity: d.airport, year: d.year, month: d.month, n: d.n_arrived, d: d.n_delayed15}));
//   }
//   const src = q4scope === "Selected airport" ? T2.filter(d => d.airport === airport) : T2;
//   return src.map(d => ({entity: d.airline, year: d.year, month: d.month, n: d.n_arrived, d: d.n_delayed15}));
// })();

// const q4Year = q4Records.filter(d => year === "All" || d.year === year);

// // ranking of every entity, worst share first (airlines need the minimum count)
// const q4Rank = Array.from(d3.group(q4Year, d => d.entity), ([entity, v]) => {
//   const n = d3.sum(v, d => d.n);
//   return {entity, n, share: d3.sum(v, d => d.d) / n * 100};
// }).filter(d => d.n > 0 && (q4mode === "Airports" || d.n >= MIN.airline))
//   .sort((a, b) => d3.descending(a.share, b.share));

// const q4Label = e => q4mode === "Airports" ? e + " - " + names.get(e).city : e + " - " + airlineNames.get(e);
};

const _23 = () => {
// const q4rows = view(Inputs.select(q4Rank.map(d => d.entity), {
//   label: "Rows (max 5)",
//   multiple: true,
//   value: q4Rank.slice(0, 5).map(d => d.entity),
//   format: q4Label
// }));
};

const _24 = () => {
// display((() => {
//   const picked = q4rows.slice(0, 5);
//   const keys = picked.concat(["baseline"]);

//   const byEntity = d3.rollup(q4Year, v => ({n: d3.sum(v, d => d.n), d: d3.sum(v, d => d.d)}), d => d.entity, d => d.month);
//   const base = d3.rollup(q4Year, v => ({n: d3.sum(v, d => d.n), d: d3.sum(v, d => d.d)}), d => d.month);

//   function cell(key, m) {
//     const s = key === "baseline" ? base.get(m) : (byEntity.get(key) || new Map()).get(m);
//     if (!s || s.n === 0) return {n: 0, share: null};
//     return {n: s.n, share: s.d / s.n * 100};
//   }

//   const cw = 58, ch = 36;
//   const margin = {top: 60, left: 200, right: 40, bottom: 20};
//   const width = margin.left + 12 * cw + margin.right;
//   const height = margin.top + keys.length * ch + margin.bottom + 40;

//   const all = keys.flatMap(k => d3.range(1, 13).map(m => cell(k, m).share)).filter(v => v != null);
//   const color = d3.scaleSequential(d3.interpolateYlOrRd).domain([0, d3.max(all) || 1]);

//   const svg = d3.create("svg").attr("viewBox", [0, 0, width, height])
//     .style("max-width", "100%").style("height", "auto").style("font-family", "sans-serif");
//   addDefs(svg);

//   svg.append("text").attr("x", 10).attr("y", 20).attr("font-size", 13).attr("font-weight", "bold")
//     .text(`Share of completed arrivals delayed 15+ min, by month (${year === "All" ? "2023-2025 combined" : year})`);

//   svg.append("g").attr("font-size", 12).attr("text-anchor", "middle").selectAll("text").data(d3.range(1, 13)).join("text")
//     .attr("x", m => margin.left + (m - 1) * cw + cw / 2).attr("y", margin.top - 8).text(m => monthNames[m - 1]);

//   keys.forEach((k, i) => {
//     const y0 = margin.top + i * ch + (k === "baseline" ? 8 : 0);
//     svg.append("text").attr("x", margin.left - 8).attr("y", y0 + ch / 2 + 4).attr("text-anchor", "end").attr("font-size", 12)
//       .attr("font-weight", k === "baseline" ? "bold" : "normal")
//       .text(k === "baseline" ? (q4mode === "Airports" ? "Baseline: all airports" : "Baseline: all airlines") : q4Label(k));

//     d3.range(1, 13).forEach(m => {
//       const c = cell(k, m);
//       const g = svg.append("g").attr("transform", `translate(${margin.left + (m - 1) * cw},${y0})`);
//       const ok = c.share != null && c.n >= MIN.hour;
//       g.append("rect").attr("width", cw - 2).attr("height", ch - 2)
//         .attr("fill", ok ? color(c.share) : "url(#hatch)").attr("stroke", ok ? "none" : "#bbb")
//         .on("mousemove", event => tip.show(event,
//           `<b>${k === "baseline" ? "Baseline" : k}</b>, ${monthNames[m - 1]}<br>completed arrivals: ${fmtInt(c.n)}<br>${c.share == null ? "no flights" : fmt1(c.share) + "% delayed"}${ok ? "" : "<br><i>fewer than 30 flights</i>"}`))
//         .on("mouseleave", () => tip.hide());
//       if (ok) {
//         g.append("text").attr("x", (cw - 2) / 2).attr("y", ch / 2 + 3).attr("text-anchor", "middle").attr("font-size", 11)
//           .attr("fill", c.share > color.domain()[1] * 0.6 ? "#fff" : "#222").attr("pointer-events", "none")
//           .text(Math.round(c.share));
//       }
//     });
//   });

//   const lx = margin.left, ly = height - 28;
//   const grad = svg.select("defs").append("linearGradient").attr("id", "q4grad");
//   d3.range(0, 1.01, 0.25).forEach(t => grad.append("stop").attr("offset", t * 100 + "%").attr("stop-color", d3.interpolateYlOrRd(t)));
//   svg.append("rect").attr("x", lx).attr("y", ly).attr("width", 180).attr("height", 10).attr("fill", "url(#q4grad)");
//   svg.append("text").attr("x", lx).attr("y", ly + 22).attr("font-size", 10).text("0%");
//   svg.append("text").attr("x", lx + 180).attr("y", ly + 22).attr("font-size", 10).attr("text-anchor", "end").text(fmt1(color.domain()[1]) + "% delayed");

//   return svg.node();
// })());
};

const _16 = () => {
// const Q2 = display((() => {
//   const width = 980, height = 440;
//   const svg = d3.create("svg").attr("viewBox", [0, 0, width, height])
//     .style("max-width", "100%").style("height", "auto").style("font-family", "sans-serif");

//   const haveMedian = month === "All";
//   const margin = {top: 55, bottom: 55};
//   const panelW = 400;
//   const h = height - margin.top - margin.bottom;

//   const meanAll = d3.sum(airportStats, d => d.sum_delay) / d3.sum(airportStats, d => d.n_arrived);
//   const medVals = airportStats.map(d => medianOf.get(d.iata)).filter(v => v != null);
//   const medAll = d3.median(medVals);

//   const allY = airportStats.map(d => d.mean_delay).concat(haveMedian ? medVals : []);
//   const y = d3.scaleLinear().domain(d3.extent(allY.concat([0]))).nice().range([h, 0]);
//   const x = d3.scaleLog().domain(d3.extent(airportStats, d => d.n_arrived)).nice().range([0, panelW]);

//   const panels = [
//     {title: "Arrivals vs. mean arrival delay", get: d => d.mean_delay, ref: meanAll, refText: "all-airport mean " + fmt1(meanAll) + " min"},
//     {title: "Arrivals vs. median arrival delay", get: d => medianOf.get(d.iata), ref: medAll, refText: "median of airport medians " + fmt1(medAll) + " min"}
//   ];

//   panels.forEach((p, i) => {
//     const g = svg.append("g").attr("transform", `translate(${60 + i * 470},${margin.top})`);

//     g.append("text").attr("y", -30).attr("font-weight", "bold").attr("font-size", 13).text(p.title);

//     g.append("g").attr("transform", `translate(0,${h})`).call(d3.axisBottom(x).ticks(5, "~s"));
//     g.append("g").call(d3.axisLeft(y));
//     g.append("text").attr("x", panelW / 2).attr("y", h + 42).attr("text-anchor", "middle").attr("font-size", 12)
//       .text("Completed arrivals in period (log scale)");
//     g.append("text").attr("transform", "rotate(-90)").attr("x", -h / 2).attr("y", -42).attr("text-anchor", "middle").attr("font-size", 12)
//       .text("Arrival delay (minutes)");
//     g.append("line").attr("x1", 0).attr("x2", panelW).attr("y1", y(0)).attr("y2", y(0)).attr("stroke", "#ccc");

//     if (i === 1 && !haveMedian) {
//       g.append("text").attr("x", panelW / 2).attr("y", h / 2).attr("text-anchor", "middle").attr("fill", "#666")
//         .text("Median pending: only computed for whole years");
//       return;
//     }

//     g.append("line").attr("x1", 0).attr("x2", panelW).attr("y1", y(p.ref)).attr("y2", y(p.ref))
//       .attr("stroke", "#444").attr("stroke-dasharray", "5,4");
//     g.append("text").attr("x", panelW - 2).attr("y", y(p.ref) - 4).attr("text-anchor", "end").attr("font-size", 10)
//       .text(p.refText);

//     const pts = airportStats.filter(d => p.get(d) != null);

//     g.selectAll("circle").data(pts).join("circle")
//       .attr("cx", d => x(d.n_arrived)).attr("cy", d => y(p.get(d)))
//       .attr("r", d => d.iata === airport ? 7 : 5)
//       .attr("fill", d => hotspots.has(d.iata) ? "#b2182b" : "#fff")
//       .attr("stroke", d => d.iata === airport ? "#000" : "#b2182b")
//       .attr("stroke-width", d => d.iata === airport ? 2.5 : 1.2)
//       .style("cursor", "pointer")
//       .on("mousemove", (event, d) => tip.show(event,
//         `<b>${d.iata}</b> ${d.city}<br>completed arrivals: ${fmtInt(d.n_arrived)}<br>delayed (15+ min): ${fmt1(d.share)}%<br>mean delay: ${fmt1(d.mean_delay)} min<br>median delay: ${medianOf.has(d.iata) && haveMedian ? medianOf.get(d.iata) + " min" : "pending"}`))
//       .on("mouseleave", () => tip.hide())
//       .on("click", (event, d) => pickAirport(d.iata));

//     g.append("g").attr("font-size", 10).selectAll("text")
//       .data(pts.filter(d => hotspots.has(d.iata) || d.iata === airport)).join("text")
//       .attr("x", d => x(d.n_arrived) + 8).attr("y", d => y(p.get(d)) + 3)
//       .attr("pointer-events", "none").text(d => d.iata);
//   });

//   return svg.node();
// })());
};

const _25 = () => {
// // line preview: same rows month by month so years can be compared
// display((() => {
//   const picked = q4rows.slice(0, 5);
//   const width = 980, height = 320;
//   const margin = {top: 40, right: 150, bottom: 40, left: 55};

//   const idx = d => (d.year - 2023) * 12 + d.month - 1;
//   const agg = (rows) => d3.rollups(rows, v => ({n: d3.sum(v, d => d.n), d: d3.sum(v, d => d.d)}), idx)
//     .map(([i, s]) => ({i, n: s.n, share: s.n ? s.d / s.n * 100 : null}))
//     .sort((a, b) => d3.ascending(a.i, b.i));

//   const series = picked.map(e => ({name: e, pts: agg(q4Year.filter(d => d.entity === e))}));
//   series.push({name: "baseline", pts: agg(q4Year)});

//   const allPts = series.flatMap(s => s.pts).filter(p => p.share != null && p.n >= MIN.hour);
//   const svg = d3.create("svg").attr("viewBox", [0, 0, width, height])
//     .style("max-width", "100%").style("height", "auto").style("font-family", "sans-serif");

//   svg.append("text").attr("x", 10).attr("y", 20).attr("font-size", 13).attr("font-weight", "bold")
//     .text("Month by month, share delayed (%)");
//   if (!allPts.length) return svg.node();

//   const x = d3.scaleLinear().domain(d3.extent(allPts, p => p.i)).range([margin.left, width - margin.right]);
//   const y = d3.scaleLinear().domain([0, d3.max(allPts, p => p.share)]).nice().range([height - margin.bottom, margin.top]);

//   const tickIdx = d3.range(x.domain()[0], x.domain()[1] + 1).filter(i => i % 3 === 0);
//   svg.append("g").attr("transform", `translate(0,${height - margin.bottom})`)
//     .call(d3.axisBottom(x).tickValues(tickIdx).tickFormat(i => monthNames[i % 12] + " '" + (23 + Math.floor(i / 12))));
//   svg.append("g").attr("transform", `translate(${margin.left},0)`).call(d3.axisLeft(y));

//   const dashes = ["", "6,3", "2,2", "8,3,2,3", "1,4", ""];
//   const line = d3.line().defined(p => p.share != null && p.n >= MIN.hour).x(p => x(p.i)).y(p => y(p.share));

//   series.forEach((s, i) => {
//     const isBase = s.name === "baseline";
//     svg.append("path").datum(s.pts).attr("d", line).attr("fill", "none")
//       .attr("stroke", isBase ? "#000" : d3.schemeTableau10[i]).attr("stroke-width", isBase ? 3 : 1.8)
//       .attr("stroke-dasharray", isBase ? "" : dashes[i]).attr("opacity", isBase ? 0.55 : 1);
//     const last = s.pts.filter(p => p.share != null && p.n >= MIN.hour).pop();
//     if (last) svg.append("text").attr("x", x(last.i) + 6).attr("y", y(last.share) + 4).attr("font-size", 11)
//       .text(isBase ? "baseline" : s.name);
//   });

//   return svg.node();
// })());
};

export { hourProfiles, _28 as chartHour, _31 as routeData, _33 as chartRoutes, _35 as chartRouteScatter,
  _38 as failureData, _39 as chartFailures, _41 as causeDefinitions, _42 as chartCauses };

export default function define(runtime) {
  const main = runtime.module();
  main.builtin("display", (_) => _);
  main.builtin("view", (_) => _.value);
  const files = [
    {name: "airports.csv", href: "./airports.csv", mimeType: "text/csv", lastModified: 1794884446996, size: 12761821},
    {name: "T0_airports.csv", href: "./T0_airports.csv", mimeType: "text/csv", lastModified: 1794884962378, size: 4263},
    {name: "T1_airport_month.csv", href: "./T1_airport_month.csv", mimeType: "text/csv", lastModified: 1794884962395, size: 153291},
    {name: "T1p_airport_period.csv", href: "./T1p_airport_period.csv", mimeType: "text/csv", lastModified: 1794884962398, size: 2983},
    {name: "T2_airport_airline_month.csv", href: "./T2_airport_airline_month.csv", mimeType: "text/csv", lastModified: 1794884962494, size: 1425019},
    {name: "T3_airport_month_hour.csv", href: "./T3_airport_month_hour.csv", mimeType: "text/csv", lastModified: 1794884962569, size: 1082689},
    {name: "T4_route_month.csv", href: "./T4_route_month.csv", mimeType: "text/csv", lastModified: 1794884962781, size: 2546226},
    {name: "top50.csv", href: "./top50.csv", mimeType: "text/csv", lastModified: 1794884962785, size: 780}
  ];
  main.builtin("FileAttachment", runtime.fileAttachments(files));
  main.define("cell 1", ["md"], _1);
  main.define("cell 4", [], _4);
  main.define("us", ["cell 4"], (_) => _.us);
  main.define("cell 5", ["FileAttachment","display"], _5);
  main.define("airports", ["cell 5"], (_) => _.airports);
  main.define("T1", ["cell 5"], (_) => _.T1);
  main.define("T1p", ["cell 5"], (_) => _.T1p);
  main.define("T2", ["cell 5"], (_) => _.T2);
  main.define("T3", ["cell 5"], (_) => _.T3);
  main.define("T4", ["cell 5"], (_) => _.T4);
  main.define("cell 6", ["d3","airports","T2"], _6);
  main.define("monthNames", ["cell 6"], (_) => _.monthNames);
  main.define("MIN", ["cell 6"], (_) => _.MIN);
  main.define("fmtInt", ["cell 6"], (_) => _.fmtInt);
  main.define("fmt1", ["cell 6"], (_) => _.fmt1);
  main.define("names", ["cell 6"], (_) => _.names);
  main.define("coords", ["cell 6"], (_) => _.coords);
  main.define("airlineNames", ["cell 6"], (_) => _.airlineNames);
  main.define("cell 7", ["view","Inputs"], _7);
  main.define("year", ["cell 7"], (_) => _.year);
  main.define("cell 8", ["view","Inputs","d3","monthNames"], _8);
  main.define("month", ["cell 8"], (_) => _.month);
  main.define("cell 9", ["Inputs","airports","names","view"], _9);
  main.define("airportInput", ["cell 9"], (_) => _.airportInput);
  main.define("airport", ["cell 9"], (_) => _.airport);
  main.define("cell 10", ["year","month","monthNames","airportInput","Event"], _10);
  main.define("periodText", ["cell 10"], (_) => _.periodText);
  main.define("inPeriod", ["cell 10"], (_) => _.inPeriod);
  main.define("pickAirport", ["cell 10"], (_) => _.pickAirport);
  main.define("cell 11", ["T1","inPeriod","d3","names","T1p","year"], _11);
  main.define("t1", ["cell 11"], (_) => _.t1);
  main.define("airportStats", ["cell 11"], (_) => _.airportStats);
  main.define("medianOf", ["cell 11"], (_) => _.medianOf);
  main.define("hotspots", ["cell 11"], (_) => _.hotspots);
  main.define("delayColor", ["cell 11"], (_) => _.delayColor);
  main.define("projection", ["cell 11"], (_) => _.projection);
  main.define("cell 12", ["d3","invalidation"], _12);
  main.define("tip", ["cell 12"], (_) => _.tip);
  main.define("addDefs", ["cell 12"], (_) => _.addDefs);
  main.define("cell 26", ["md"], _26);
  main.define("cell 27", ["view","Inputs"], _27);
  main.define("q5measure", ["cell 27"], (_) => _.q5measure);
  main.define("cell 28", ["display","q5measure","year","d3","T1","airport","T3","MIN","monthNames","fmt1","tip","fmtInt"], _28);
  main.define("cell 29", ["view","Inputs"], _29);
  main.define("minFlights", ["cell 29"], (_) => _.minFlights);
  main.define("cell 30", ["view","Inputs"], _30);
  main.define("topK", ["cell 30"], (_) => _.topK);
  main.define("cell 31", ["d3","T4","inPeriod","hotspots","minFlights"], _31);
  main.define("routeStats", ["cell 31"], (_) => _.routeStats);
  main.define("eligible", ["cell 31"], (_) => _.eligible);
  main.define("cell 32", ["md"], _32);
  main.define("cell 33", ["display","d3","projection","topojson","us","eligible","topK","fmtInt","minFlights","periodText","airportStats","hotspots","coords","brushed","delayColor","fmt1","tip"], _33);
  main.define("cell 34", ["md"], _34);
  main.define("cell 35", ["eligible","html","d3","fmtInt","periodText","Event","fmt1","tip","view"], _35);
  main.define("brushedNode", ["cell 35"], (_) => _.brushedNode);
  main.define("brushed", ["cell 35"], (_) => _.brushed);
  main.define("cell 36", ["md"], _36);
  main.define("cell 37", ["view","Inputs"], _37);
  main.define("q8mode", ["cell 37"], (_) => _.q8mode);
  main.define("cell 38", ["d3","q8mode","t1","T2","inPeriod","MIN","T1","year","monthNames"], _38);
  main.define("q8Data", ["cell 38"], (_) => _.q8Data);
  main.define("linearFit", ["cell 38"], (_) => _.linearFit);
  main.define("cell 39", ["display","d3","q8mode","year","periodText","q8Data","linearFit","airport","tip","fmtInt","fmt1"], _39);
  main.define("cell 40", ["md"], _40);
  main.define("cell 41", [], _41);
  main.define("causes", ["cell 41"], (_) => _.causes);
  main.define("cell 42", ["display","airportStats","airport","causes","d3","addDefs","periodText","tip","fmtInt","fmt1"], _42);
  main.define("cell 43", ["md"], _43);
  main.define("cell 45", ["md"], _45);
  main.define("cell 13", ["md"], _13);
  main.define("cell 14", [], _14);
  main.define("cell 15", ["md"], _15);
  main.define("cell 17", ["md"], _17);
  main.define("cell 18", [], _18);
  main.define("cell 19", ["md"], _19);
  main.define("cell 20", [], _20);
  main.define("cell 21", [], _21);
  main.define("cell 22", [], _22);
  main.define("cell 23", [], _23);
  main.define("cell 24", [], _24);
  main.define("cell 16", [], _16);
  main.define("cell 25", [], _25);
  return main;
}
