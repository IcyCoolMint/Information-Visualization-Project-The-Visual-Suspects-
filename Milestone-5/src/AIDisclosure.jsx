// AI-use disclosure for the whole project.
const ROWS = [
  {
    area: "Milestone II report",
    tool: "Gemini",
    use: "Grammar and wording only.",
    wrote: "Concepts, diagrams, design choices, data sources, and data curation code."
  },
  {
    area: "Milestone III notebook, Q1-Q2 (Aman)",
    tool: "Gemini",
    use: "Debugging only.",
    wrote: "All code."
  },
  {
    area: "Milestone III notebook, Q3 (Aman)",
    tool: "Claude; Gemini for debugging",
    use: "Helped diagnose errors and implement the logic that updates the view when the airport dropdown or airline checkboxes change.",
    wrote: "Data preparation, scales, bars, axes, labels, colors, airport-average reference line, and legend."
  },
  {
    area: "Milestone III notebook, Q4 (Aman)",
    tool: "Claude; Gemini for debugging",
    use: "Visual polish: better dropdown formatting and airport information in the dropdown.",
    wrote: "Line graphs and view updates."
  },
  {
    area: "Milestone III notebook, Q5-Q8 (Dheeraj)",
    tool: "Claude",
    use: "Q5: D3 layout, best-versus-worst-month comparison by arrival hour, hourly averages, tooltip. Q6: route map, curved lines, delay encoding. Q7: scatterplot and volume-delay features. Q8: delay, cancellation and diversion scatterplots, some calculations and formatting; limited help with the delay-cause chart, explanatory text, and proofreading.",
    wrote: "Research questions, data selection, analysis, and design decisions."
  },
  {
    area: "Milestone III report",
    tool: "None",
    use: "No AI used.",
    wrote: "All of it."
  },
  {
    area: "Milestone IV dashboard, Intro and Q1-Q4 (Aman)",
    tool: "Claude",
    use: "Assist in building the dashboards. The model was used for programming the frontend in Javascript XML, which was unfamiliar, which was used for compatibility in shifting the created d3 visualizations into the dashboard.",
    wrote: "Report, interpretations, narrative, code, frontend design, and embedding the Milestone III visualizations."
  },
  {
    area: "Milestone IV dashboard, Q5-Q8 (Dheeraj)",
    tool: "Claude; GitHub Copilot",
    use: "Parts of the frontend code, statistical summaries, wording, and checks.",
    wrote: "Research questions, data, and findings."
  },
  {
    area: "Milestone IV report",
    tool: "None",
    use: "No AI used.",
    wrote: "All of it."
  },
  {
    area: "Data processing scripts",
    tool: "None",
    use: "No AI used.",
    wrote: "Filtering CSVs, and creating scripts for making datasets specific to each question."
  },
  {
    area: "Milestone V dashboard (Aman)",
    tool: "Claude",
    use: "Minor debugging while combining the two dashboards.",
    wrote: "Integration and debugging of the Q1-Q4 components into the unified dashboard."
  },
  {
    area: "Milestone V dashboard (Dheeraj)",
    tool: "GitHub Copilot",
    use: "Assisted with combining the dashboards, story view, conclusion page, and related code and wording (including Q5-Q8 React port, shared controls, overview, and setup documentation).",
    wrote: "Unified dashboard architecture, story flow, synthesis, and final review."
  },
  {
    area: "Milestone V report",
    tool: "None",
    use: "No AI used.",
    wrote: "The analysis, numbers, figures, and the rest of the findings text, carried over from the Milestone IV report. All observations updated for the single dashboard."
  }
];

const cell = { border: "1px solid #ddd", padding: "6px 8px", verticalAlign: "top", fontSize: 13, textAlign: "left" };

export default function AIDisclosure() {
  return (
    <section className="story ai-disclosure" aria-label="How we used AI tools">
      <h2>How we used AI tools</h2>
      <p>
        Which parts of the project AI tools helped with, what the team wrote itself, and how the result was checked.
        Amounts are qualitative.
      </p>
      <div style={{ overflowX: "auto" }}>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              {["Area", "Tool", "What AI did", "What the team wrote"].map(h => (
                <th key={h} style={{ ...cell, background: "#f5f5f5" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(r => (
              <tr key={r.area}>
                <th scope="row" style={cell}>{r.area}</th>
                <td style={cell}>{r.tool}</td>
                <td style={cell}>{r.use}</td>
                <td style={cell}>{r.wrote}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}