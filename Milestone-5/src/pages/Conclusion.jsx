import * as d3 from "d3";
import { Link } from "react-router-dom";
import { AirportSelector, Caveat, DataGate, Findings } from "../components.jsx";
import { corr, fmt, getTop50, MONTHS, useData } from "../data.js";
import { correlationInference } from "../inference.js";
import { airportStats, CAUSES, carrierStats, causeShares, fmtSigned, hotspotSet, hourProfiles, periodFilter, routeData } from "../q58/analysis.js";
import { useTrip } from "../trip.jsx";

export default function Conclusion() {
  const state = useData([
    "q1_landscape.csv", "T0_airports.csv", "T1_airport_month.csv",
    "T2_airport_airline_month.csv", "T3_airport_month_hour.csv", "T4_route_month.csv"
  ]);
  const { airport } = useTrip();

  return (
    <article className="chapter">
      <header className="chapter-head">
        <p className="chapter-n">The investigation <span className="mine-chip">✈ Your trip: {airport}</span></p>
        <h1>What did we find?</h1>
        <p className="lede">The eight chapters show different sides of flight delays. Here is what they reveal together, and what they cannot tell us.</p>
      </header>
      <AirportSelector />
      <p className="note">This summary uses the full 2023-2025 period for all 50 airports, regardless of the year and month filters in earlier chapters. Route comparisons include routes with at least 1,000 completed arrivals.</p>
      <p className="note">The summary uses completed arrivals for delay statistics. Chapters 2-4 use older tables that include scheduled flights with missing delay values filled as zero, so their figures can differ.</p>
      <DataGate state={state}>
        {([q1, t0, t1, t2, t3, t4]) => (
          <Summary airport={airport} q1={q1} t0={t0} t1={t1} t2={t2} t3={t3} t4={t4} />
        )}
      </DataGate>
      <Caveat>
        These are observed associations, not proof that an airport, airline, route or time causes a delay. Most charts measure arrival delay; departure airports can also contribute, but departure delay is not measured separately here. In this summary, delay rates use completed arrivals. Cancellation and diversion rates in Chapter 8 use scheduled arrivals. These results do not predict an individual flight.
      </Caveat>
      <nav className="pager">
        <Link to="/failures">← What fails, and why?</Link>
        <Link to="/">Return to overview →</Link>
      </nav>
    </article>
  );
}

function Summary({ airport, q1, t0, t1, t2, t3, t4 }) {
  const airports = getTop50(q1);
  const ids = new Set(airports.map(d => d.iata));
  const selected = airports.find(d => d.iata === airport);
  const names = new Map(t0.map(d => [d.iata, d]));
  const stats = airportStats(t1.filter(d => ids.has(d.airport)), names);
  const airportRows = stats.filter(d => d.n_arrived >= 1000);
  const arrival = stats.find(d => d.iata === airport);
  if (!selected || !arrival) return <p className="status err">No summary data is available for {airport}.</p>;

  const allArrivals = d3.sum(airportRows, d => d.n_arrived);
  const allDelayed = d3.sum(airportRows, d => d.n_delayed15);
  const overallShare = allDelayed / allArrivals * 100;
  const airportCorrelation = corr(airportRows.map(d => Math.log(d.n_arrived)), airportRows.map(d => d.mean_delay));
  const totalFlights = d3.sum(airports, d => d.total_flights);
  const top10Share = d3.sum(airports.slice(0, 10), d => d.total_flights) / totalFlights * 100;
  const carriers = carrierStats(t2, airport);
  const carrierExtent = d3.extent(carriers, d => d.mean_arr_delay);
  const monthly = d3.rollups(t1.filter(d => d.airport === airport), rows => {
    const n = d3.sum(rows, d => d.n_arrived);
    return n ? d3.sum(rows, d => d.n_delayed15) / n * 100 : null;
  }, d => d.month).filter(([, share]) => share !== null);
  const peakMonth = d3.greatest(monthly, ([, share]) => share);
  const profiles = hourProfiles(true, "All", t1, t3, airport);
  const peakHour = d3.greatest(profiles.pw.filter(d => d.ok), d => d.value);
  const selectedStats = stats.find(d => d.iata === airport);
  const hotspots = hotspotSet(stats);
  const { eligible } = routeData(t4, periodFilter("All", "All"), hotspots, 1000);
  const mineRoutes = eligible.filter(d => d.origin === airport || d.dest === airport);
  const worstRoute = d3.greatest(mineRoutes, d => d.mean);
  const routeCorrelation = correlationInference(eligible.map(d => [Math.log(d.n_arrived), d.mean]));
  const hasCauses = selectedStats && d3.sum(CAUSES, c => selectedStats[c.key]) > 0;
  const largestCause = hasCauses ? d3.greatest(causeShares(selectedStats), d => d.pct) : null;

  return (
    <>
      <Findings title={`Your airport: ${selected.name} (${airport})`} items={[
        `${fmt(arrival.n_arrived)} completed arrivals were recorded; ${arrival.share.toFixed(1)}% arrived at least 15 minutes late, compared with ${overallShare.toFixed(1)}% across the 50 airports.`,
        `Its mean arrival delay was ${fmtSigned(arrival.mean_delay)} minutes.`
      ]} />
      <Findings title="The eight questions, together" items={[
        <><Link to="/volume">Traffic:</Link> {airport} ranked #{selected.rank} by scheduled arrivals plus departures. The 10 busiest airports accounted for {top10Share.toFixed(0)}% of scheduled movements among the 50.</>,
        <><Link to="/size">Airport size:</Link> Across airports, the correlation between log completed arrivals and mean arrival delay was {airportCorrelation.toFixed(2)}; volume alone does not establish a cause of delay.</>,
        <><Link to="/airlines">Airlines:</Link> {carriers.length ? `At ${airport}, the means for the ${carriers.length} largest reporting carriers with at least 1,000 completed arrivals ranged from ${fmtSigned(carrierExtent[0])} to ${fmtSigned(carrierExtent[1])} minutes.` : `No eligible carriers were available for ${airport}.`}</>,
        <><Link to="/seasons">Months:</Link> {peakMonth ? `At ${airport}, ${MONTHS[peakMonth[0] - 1]} had the highest delayed-arrival share (${peakMonth[1].toFixed(1)}%) when each calendar month was pooled across the three years.` : `No monthly comparison was available for ${airport}.`}</>,
        <><Link to="/hours">Time of day:</Link> {peakHour ? `In ${airport}'s three worst months by delayed-arrival share, the highest shown hourly share was ${peakHour.value.toFixed(1)}% at ${String(peakHour.hour).padStart(2, "0")}:00 local scheduled arrival time.` : `There were not enough hourly observations for ${airport}.`}</>,
        <><Link to="/routes">Routes:</Link> {worstRoute ? `Of ${fmt(mineRoutes.length)} eligible routes touching ${airport}, ${worstRoute.origin} to ${worstRoute.dest} had the highest mean arrival delay (${fmtSigned(worstRoute.mean)} minutes).` : `No route touching ${airport} met the minimum arrival threshold.`}</>,
        <><Link to="/busy">Route volume:</Link> {Number.isFinite(routeCorrelation.r) ? `Across ${fmt(routeCorrelation.n)} eligible routes, the correlation between log arrivals and mean arrival delay was ${routeCorrelation.r.toFixed(2)}.` : "A route-volume correlation was not available."}</>,
        <><Link to="/failures">Failures and reported causes:</Link> {largestCause ? `At ${airport}, ${largestCause.label.toLowerCase()} delays accounted for ${largestCause.pct.toFixed(1)}% of reported delay-cause minutes. Cancellations and diversions are separate outcomes.` : `No delay-cause minutes were reported for ${airport}.`}</>
      ]} />
    </>
  );
}
