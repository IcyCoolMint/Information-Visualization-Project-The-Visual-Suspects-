import * as d3 from "d3";
import { Link } from "react-router-dom";
import { DataGate } from "../components.jsx";
import { fmt, getTop50, useData } from "../data.js";
import { useTrip } from "../trip.jsx";
import AIDisclosure from "../AIDisclosure.jsx";

const SUSPECTS = [
  { path: "/volume", tag: "The scene", q: "How crowded is the sky you are flying into?", note: "Map the 50 busiest airports." },
  { path: "/size", tag: "Suspect 1", q: "Is your airport just too busy?", note: "Test traffic against delay, airport by airport." },
  { path: "/airlines", tag: "Suspect 2", q: "Is it your airline?", note: "Split an airport by carrier and compare." },
  { path: "/seasons", tag: "Suspect 3", q: "Did you pick the wrong month?", note: "Find the months when delays pile up." },
  { path: "/hours", tag: "Clue 1", q: "Does the hour you land matter?", note: "Compare arrival hours at your airport." },
  { path: "/routes", tag: "Clue 2", q: "Is it your route?", note: "Map the most delayed routes across the network." },
  { path: "/busy", tag: "Clue 3", q: "Do busy routes run later?", note: "Plot route volume against mean delay." },
  { path: "/failures", tag: "Clue 4", q: "What kind of failure is it?", note: "Compare cancellations, diversions, and delay causes." }
];

function Board() {
  return (
    <div className="board" role="img" aria-label="Departure board: your flight to vacation changes from on time to delayed">
      <div className="board-head"><span>Flight</span><span>To</span><span>Gate</span><span>Status</span></div>
      <div className="board-row">
        <span>YOU 101</span><span>VACATION</span><span>B12</span>
        <span className="status"><i className="ok">ON TIME</i><i className="late">DELAYED</i></span>
      </div>
    </div>
  );
}

function Odds({ row, all }) {
  const oneIn = Math.round(100 / row.share_delayed);
  const diff = row.share_delayed - all;
  const med = row.median_arr_delay;
  return (
    <div className="odds">
      <h3>{row.name} ({row.iata})</h3>
      <p>
        The median arrival here lands <b>{Math.abs(med).toFixed(0)} min {med < 0 ? "early" : "late"}</b>. But roughly <b>1 in {oneIn}</b> arrivals
        ({row.share_delayed.toFixed(0)}%) lands 15 or more minutes late, {Math.abs(diff) < 0.5 ? "about the same as" : diff > 0 ? "worse than" : "better than"} the {all.toFixed(0)}% across all 50 airports.
      </p>
    </div>
  );
}

export default function Intro() {
  const { airport, setAirport } = useTrip();
  const state = useData(["q1_landscape.csv", "q2_hotspots.csv"]);
  return (
    <article className="chapter intro">
      <section className="hero">
        <Board />
        <h1>You have been planning this trip for months.</h1>
        <p className="lede">
          The bags are packed. The hotel is booked. You are at the gate, a little giddy, when the board flips. Your flight is delayed. You sigh, look around, and ask the question everyone asks: <em>whose fault is this?</em>
        </p>
      </section>

      <section className="story">
        <p>
          We went looking for an answer. We took three years of arrivals at the 50 busiest US airports, about <b>every flight that decides whether your vacation starts on time</b>, and put three suspects in the room: <b>the airport, the airline, and the calendar</b>.
        </p>
        <p>You will interview each one. First, tell us where your trip lands. You can change your airport on any chapter, and every chart follows it.</p>
      </section>

      <DataGate state={state}>
        {([q1, q2]) => <Pick q1={q1} q2={q2} airport={airport} setAirport={setAirport} />}
      </DataGate>

      <section className="story">
        <h2>The investigation</h2>
        <p>Each stop answers a question and hands you the next one. The order is deliberate: crowd, airport, airline, month, then the hour, the route, the traffic on it, and the type of failure.</p>
      </section>
      <ol className="roadmap">
        {SUSPECTS.map((st, i) => (
          <li key={st.path}>
            <Link to={st.path}>
              <span className="num">{i + 1}</span>
              <span className="body">
                <small>{st.tag}</small>
                <b>{st.q}</b>
                <span>{st.note}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <Link className="start" to="/volume">Start the investigation →</Link>
      <AIDisclosure />
    </article>
  );
}

function Pick({ q1, q2, airport, setAirport }) {
  const top = getTop50(q1);
  const ids = new Set(top.map(d => d.iata));
  const rows = q2.filter(d => ids.has(d.iata));
  const all = d3.sum(rows, d => d.share_delayed * d.n_arrived) / d3.sum(rows, d => d.n_arrived);
  const code = airport ?? top[0].iata;
  const row = rows.find(d => d.iata === code);
  const info = top.find(d => d.iata === code);
  return (
    <section className="pick">
      <label>
        <span>Where is your trip landing?</span>
        <select value={code} onChange={e => setAirport(e.target.value)}>
          {[...top].sort((a, b) => a.iata.localeCompare(b.iata)).map(d => (
            <option key={d.iata} value={d.iata}>{d.iata} ({d.name})</option>
          ))}
        </select>
      </label>
      {row && info && (
        <>
          <Odds row={{ ...row, name: info.name }} all={all} />
          <p className="dim">{info.name} is #{info.rank} of 50 for traffic ({fmt(info.total_flights)} scheduled flights). We will follow it through every chapter.</p>
        </>
      )}
    </section>
  );
}