import * as d3 from "d3";
import { DataGate, Link } from "../components.jsx";
import { fmt, getTop50, useData } from "../data.js";
import { airportStats } from "../q58/analysis.js";
import { useTrip } from "../trip.jsx";
import AIDisclosure from "../AIDisclosure.jsx";

const QUESTIONS = [
  { path: "/volume", tag: "Traffic", q: "Where do flights go?", note: "Map scheduled arrivals and departures." },
  { path: "/size", tag: "Airport size", q: "Does airport size matter?", note: "Compare airport traffic and arrival delay." },
  { path: "/airlines", tag: "Airlines", q: "How do carriers compare?", note: "Explore observed differences at the same airport." },
  { path: "/seasons", tag: "Seasonality", q: "When are delays most common?", note: "Compare months across airports and airlines." },
  { path: "/hours", tag: "Time of day", q: "Does the hour you land matter?", note: "Compare arrival hours at your airport." },
  { path: "/routes", tag: "Routes", q: "Which routes carry delays?", note: "Map the most delayed routes across the network." },
  { path: "/busy", tag: "Route volume", q: "Do busy routes run later?", note: "Plot route volume against mean arrival delay." },
  { path: "/failures", tag: "Reliability", q: "What happens when flights fail?", note: "Compare cancellations, diversions and reported delay causes." }
];

const CHAPTER_QUESTIONS = [
  { path: "/volume", tag: "The scene", q: "How crowded is the sky you are flying into?", note: "Map the 50 busiest airports." },
  { path: "/size", tag: "Suspect 1", q: "Is your airport just too busy?", note: "Test traffic against delay, airport by airport." },
  { path: "/airlines", tag: "Suspect 2", q: "Is it your airline?", note: "Split an airport by carrier and compare." },
  { path: "/seasons", tag: "Suspect 3", q: "Did you pick the wrong month?", note: "Find the months when delays pile up." },
  { path: "/hours", tag: "Clue 1", q: "Does the hour you land matter?", note: "Compare arrival hours at your airport." },
  { path: "/routes", tag: "Clue 2", q: "Is it your route?", note: "Map the most delayed routes across the network." },
  { path: "/busy", tag: "Clue 3", q: "Do busy routes run later?", note: "Plot route volume against mean delay." },
  { path: "/failures", tag: "Clue 4", q: "What kind of failure is it?", note: "Compare cancellations, diversions, and delay causes." }
];

export default function Intro({ story = false }) {
  const { airport, setAirport } = useTrip();
  const state = useData(["q1_landscape.csv", "T0_airports.csv", "T1_airport_month.csv"]);

  if (!story) {
    return (
      <article className="chapter intro chapter-intro">
        <section className="hero">
          <div className="board" role="img" aria-label="Flight board showing a delayed flight">
            <div className="board-head"><span>Flight</span><span>To</span><span>Gate</span><span>Status</span></div>
            <div className="board-row"><span>YOU 101</span><span>VACATION</span><span>B12</span><span className="board-delayed">DELAYED</span></div>
          </div>
          <h1>You have been planning this trip for months.</h1>
          <p className="lede">The bags are packed. The hotel is booked. You are at the gate, a little giddy, when the board flips. Your flight is delayed. You sigh, look around, and ask the question everyone asks: <em>whose fault is this?</em></p>
        </section>
        <section className="story">
          <p>We went looking for an answer. We took three years of arrivals at the 50 busiest US airports and put three suspects in the room: <b>the airport, the airline, and the calendar</b>. These are observed patterns, not proof of what caused an individual delay.</p>
          <p>You will interview each one. First, tell us where your trip lands. You can change your airport in any chapter; some views also show the wider network.</p>
        </section>
        <DataGate state={state}>
          {([q1, t0, t1]) => <Pick q1={q1} t0={t0} t1={t1} airport={airport} setAirport={setAirport} story={false} />}
        </DataGate>
        <section className="story">
          <h2>The investigation</h2>
          <p>Each stop answers a question and hands you the next one. The order is deliberate: crowd, airport, airline, month, then the hour, the route, the traffic on it, and the type of failure.</p>
        </section>
        <Roadmap questions={CHAPTER_QUESTIONS} />
        <Link className="start" to="/volume">Start the investigation →</Link>
        <Disclosure />
      </article>
    );
  }

  return (
    <article className="chapter intro">
      <section className="overview-hero">
        <div className="overview-hero-copy">
          <p className="overview-eyebrow">A data story · 2023–2025</p>
          <h1>Why is my <em>flight late?</em></h1>
          <p>Explore flight traffic, arrival delays and disruptions across 50 of the busiest U.S. airports.</p>
          <Link className="overview-start" to="/volume">Explore the data →</Link>
        </div>
        <div className="overview-art" aria-hidden="true">
          <span className="overview-orbit overview-orbit-outer" />
          <span className="overview-orbit overview-orbit-middle" />
          <span className="overview-orbit overview-orbit-inner" />
          <span className="overview-plane">✈</span>
          <span className="overview-art-label">50 airports<br /><b>One connected system</b></span>
        </div>
      </section>

      <section className="overview-stats" aria-label="About the dataset">
        <div><strong>50</strong><span>U.S. airports</span></div>
        <div><strong>3 years</strong><span>2023–2025</span></div>
        <div><strong>15+ min</strong><span>Arrival delay threshold</span></div>
        <div><strong>8 questions</strong><span>Traffic, delays and reliability</span></div>
      </section>

      <section className="overview-intro">
        <p className="overview-eyebrow">The big picture</p>
        <h2>A delay is more than a number.</h2>
        <p>Follow the journey from airport traffic and airline comparisons to timing, routes, cancellations and diversions. These charts describe observed patterns, not proof of what caused an individual delay.</p>
      </section>

      <DataGate state={state}>
        {([q1, t0, t1]) => <Pick q1={q1} t0={t0} t1={t1} airport={airport} setAirport={setAirport} story />}
      </DataGate>

      <section className="overview-questions" aria-labelledby="questions-title">
        <p className="overview-eyebrow">The investigation</p>
        <h2 id="questions-title">Eight questions, one journey.</h2>
        <p>Choose a chapter or follow them in order. Change your airport in any chapter; network-wide views explain when they include all airports.</p>
        <Roadmap />
      </section>
      <Disclosure />
    </article>
  );
}

function Roadmap({ questions = QUESTIONS }) {
  return (
    <ol className="roadmap">
      {questions.map((question, i) => (
        <li key={question.path}>
          <Link to={question.path}>
            <span className="num">{i + 1}</span>
            <span className="body"><small>{question.tag}</small><b>{question.q}</b><span>{question.note}</span></span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

function Disclosure() {
  return (
    <details className="overview-disclosure">
      <summary>AI assistance: Claude and GitHub Copilot helped with parts of this project. View the disclosure.</summary>
      <AIDisclosure />
    </details>
  );
}

function Pick({ q1, t0, t1, airport, setAirport, story }) {
  const top = getTop50(q1);
  const ids = new Set(top.map(d => d.iata));
  const names = new Map(t0.map(d => [d.iata, d]));
  const stats = airportStats(t1.filter(d => ids.has(d.airport)), names);
  const allArrivals = d3.sum(stats, d => d.n_arrived);
  const allShare = allArrivals ? d3.sum(stats, d => d.n_delayed15) / allArrivals * 100 : null;
  const row = stats.find(d => d.iata === airport);
  const info = top.find(d => d.iata === airport);

  return (
    <section className={story ? "overview-pick" : "pick"}>
      {story && <div>
        <p className="overview-eyebrow">Your perspective</p>
        <h2>Choose where your trip lands.</h2>
        <p>Your selection is shared across chapters. Route maps and some comparisons also show the wider network.</p>
      </div>}
      <div className="overview-pick-content">
        <label>
          <span>{story ? "Arrival airport" : "Where is your trip landing?"}</span>
          <select value={airport} onChange={e => setAirport(e.target.value)}>
            {[...top].sort((a, b) => a.iata.localeCompare(b.iata)).map(d => (
              <option key={d.iata} value={d.iata}>{d.iata} ({d.name})</option>
            ))}
          </select>
        </label>
        {row && info && row.n_arrived > 0 && allShare !== null ? (
          <div className="overview-airport" aria-live="polite">
            <h3>{info.name} ({airport})</h3>
            <p><b>{row.share.toFixed(1)}%</b> of {fmt(row.n_arrived)} completed arrivals were at least 15 minutes late, compared with {allShare.toFixed(1)}% across the 50 airports, in 2023–2025.</p>
            <p>The Q1 map ranks {airport} #{info.rank} by {fmt(info.total_flights)} scheduled arrivals plus departures. Q2–Q4 use tables that include missing arrival delays as zero, so interpret their delay statistics with caution.</p>
          </div>
        ) : <p className="status err">Completed-arrival data is not available for {airport}.</p>}
      </div>
    </section>
  );
}
