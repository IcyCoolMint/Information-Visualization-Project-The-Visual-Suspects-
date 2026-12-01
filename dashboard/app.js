import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";
import * as topojson from "https://cdn.jsdelivr.net/npm/topojson-client@3/+esm";
import {chartHour, routeData, chartRoutes, chartRouteScatter, failureData, chartFailures, causeDefinitions, chartCauses} from "./notebook.js";

const $ = id => document.getElementById(id);
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtInt = d3.format(",");
const fmt1 = d3.format(".1f");
const MIN = {airline: 1000, hour: 30};
const controls = ["airport", "year", "month", "q5measure", "minimum", "top-routes", "q8mode"];
const status = $("status");

const tooltip = d3.select("body").append("div")
  .attr("role", "tooltip")
  .style("position", "absolute").style("pointer-events", "none")
  .style("background", "white").style("border", "1px solid #718b84")
  .style("padding", "8px 10px").style("font", "12px sans-serif")
  .style("opacity", 0).style("z-index", 10);
const tip = {
  show(event, content) {
    tooltip.html(content).style("opacity", 1).style("left", `${event.pageX + 12}px`).style("top", `${event.pageY + 12}px`);
  },
  hide() { tooltip.style("opacity", 0); }
};

function showChart(id, label, draw) {
  const container = $(id);
  container.replaceChildren();
  draw(node => {
    if (node instanceof SVGElement) node.setAttribute("aria-label", label);
    container.append(node);
  });
}

async function start() {
  const [airports, T1, T2, T3, T4, us] = await Promise.all([
    d3.csv("../../data/processed/T0_airports.csv", d3.autoType),
    d3.csv("../../data/processed/T1_airport_month.csv", d3.autoType),
    d3.csv("../../data/processed/T2_airport_airline_month.csv", d3.autoType),
    d3.csv("../../data/processed/T3_airport_month_hour.csv", d3.autoType),
    d3.csv("../../data/processed/T4_route_month.csv", d3.autoType),
    d3.json("https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json")
  ]);
  if (!airports.length || !T1.length || !T2.length || !T3.length || !T4.length || !us?.objects?.states) {
    throw new Error("One or more required datasets are empty or invalid.");
  }
  const names = new Map(airports.map(d => [d.iata, d]));
  const coords = new Map(airports.map(d => [d.iata, [d.lon, d.lat]]));
  airports.sort((a, b) => d3.ascending(a.iata, b.iata)).forEach(d => {
    $("airport").add(new Option(`${d.iata} â€” ${d.city}`, d.iata));
  });
  $("airport").value = "ATL";
  monthNames.forEach((name, i) => $("month").add(new Option(name, String(i + 1))));
  const projection = d3.geoAlbersUsa().scale(1300).translate([487.5, 305]);
  const delayColor = d3.scaleDiverging().domain([-10, 0, 20]).interpolator(t => d3.interpolateRdBu(1 - t)).clamp(true);
  const causes = causeDefinitions().causes;

  function render() {
    tip.hide();
    const airport = $("airport").value;
    const year = $("year").value === "All" ? "All" : Number($("year").value);
    const month = $("month").value === "All" ? "All" : Number($("month").value);
    const inPeriod = d => (year === "All" || d.year === year) && (month === "All" || d.month === month);
    const periodText = `${year === "All" ? "2023-2025" : year}${month === "All" ? "" : `, ${monthNames[month - 1]} only`}`;
    const t1 = T1.filter(inPeriod);
    const airportStats = Array.from(d3.group(t1, d => d.airport), ([iata, rows]) => {
      const info = names.get(iata);
      if (!info) throw new Error(`Missing airport metadata for ${iata}.`);
      const sum = key => d3.sum(rows, d => d[key]);
      const n = sum("n_arrived");
      return {
        iata, name: info.name, city: info.city, lat: info.lat, lon: info.lon,
        n_arrived: n, mean_delay: n ? sum("sum_arr_delay") / n : null,
        min_carrier: sum("min_carrier"), min_weather: sum("min_weather"),
        min_nas: sum("min_nas"), min_security: sum("min_security"),
        min_late_aircraft: sum("min_late_aircraft")
      };
    });
    const hotspots = new Set(airportStats.filter(d => d.n_arrived > 0)
      .sort((a, b) => d3.descending(a.mean_delay, b.mean_delay)).slice(0, 10).map(d => d.iata));
    const minFlights = Number($("minimum").value);
    const topK = Number($("top-routes").value);
    $("min-output").value = fmtInt(minFlights);
    $("top-output").value = topK;
    const {eligible} = routeData(d3, T4, inPeriod, hotspots, minFlights);

    showChart("chart-q5", "Best and worst months by scheduled arrival hour", display =>
      chartHour(display, $("q5measure").value, year, d3, T1, airport, T3, MIN, monthNames, fmt1, tip, fmtInt));

    function renderMap(brushed) {
      showChart("chart-q6", "Most delayed routes across US airports", display =>
        chartRoutes(display, d3, projection, topojson, us, eligible, topK, fmtInt, minFlights, periodText, airportStats, hotspots, coords, brushed, delayColor, fmt1, tip));
    }

    const html = strings => {
      const p = document.createElement("p");
      p.textContent = strings.join("").replace(/^<p>|<\/p>$/g, "");
      return p;
    };
    const {brushedNode} = chartRouteScatter(eligible, html, d3, fmtInt, periodText, Event, fmt1, tip, node => node.value);
    if (brushedNode instanceof SVGElement) brushedNode.setAttribute("aria-label", "Route volume compared with mean arrival delay");
    $("chart-q7").replaceChildren(brushedNode);
    $("brush-status").textContent = "No routes selected.";
    brushedNode.addEventListener("input", () => {
      const selected = brushedNode.value;
      $("brush-status").textContent = selected.size ? `${fmtInt(selected.size)} routes selected. They are outlined on the map when shown in its top routes.` : "No routes selected.";
      renderMap(selected);
    });
    renderMap(new Set());

    const q8mode = $("q8mode").value;
    const {q8Data, linearFit} = failureData(d3, q8mode, t1, T2, inPeriod, MIN, T1, year, monthNames);
    showChart("chart-q8", "Delay share compared with cancellation and diversion rates", display =>
      chartFailures(display, d3, q8mode, year, periodText, q8Data, linearFit, airport, tip, fmtInt, fmt1));
    const addDefs = svg => {
      const colors = ["#e69f00", "#56b4e9", "#009e73", "#cc79a7", "#999999"];
      const defs = svg.append("defs");
      colors.forEach((color, i) => {
        const pattern = defs.append("pattern").attr("id", `cause${i}`).attr("width", 6).attr("height", 6).attr("patternUnits", "userSpaceOnUse");
        pattern.append("rect").attr("width", 6).attr("height", 6).attr("fill", color);
        if (i === 1 || i === 4) pattern.append("path").attr("d", "M0,6L6,0").attr("stroke", "#000");
        if (i === 2) pattern.append("circle").attr("cx", 3).attr("cy", 3).attr("r", 1.2);
        if (i === 3) pattern.append("path").attr("d", "M0,3L6,3").attr("stroke", "#000");
        if (i === 4) pattern.append("path").attr("d", "M0,0L6,6").attr("stroke", "#000");
      });
    };
    showChart("chart-causes", "Share of delay minutes by cause", display =>
      chartCauses(display, airportStats, airport, causes, d3, addDefs, periodText, tip, fmtInt, fmt1));
    status.textContent = `Showing ${periodText}. Choose a question below or change the shared filters above.`;
    status.classList.remove("error");
  }
  function safeRender() {
    try { render(); }
    catch (error) {
      console.error(error);
      status.classList.add("error");
      status.textContent = `Unable to render the selected view: ${error.message}`;
    }
  }
  controls.forEach(id => $(id).addEventListener("input", safeRender));
  safeRender();
}

start().catch(error => {
  console.error(error);
  status.classList.add("error");
  status.textContent = `Unable to load the dashboard: ${error.message}. Run a local web server from the project root and check your internet connection.`;
});

