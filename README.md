# Information Visualization Project - The Visual Suspects

Team 6: Aman Mallik, Dheeraj Pakala. We use BTS on-time data for the 50 busiest U.S. airports (2023-2025) to ask whether a late flight is the airport's, the airline's or the calendar's fault, and what the hour, route and type of failure add.

## Where to find each milestone

| Milestone | Where |
|---|---|
| Milestone II | `main` branch |
| Milestone III | `main` branch |
| Milestone IV | `main` branch |
| **Milestone V (final)** | **`milestone-5` folder. Open it and follow the instructions in its `README.md`.** |

The final dashboard (Q1-Q8), and poster are in the `milestone-5` folder.

### Poster
- [View the poster (PDF)](Milestone-5/poster/Poster_36x24_vector.pdf)
- A print-ready version (36x24 in, CMYK, 300 dpi) is also in the [`Milestone-5/poster`](Milestone-5/poster/) folder as `Poster_36x24_CMYK_300dpi.pdf`. It's a large file, so GitHub may not preview it. Download it from the folder if needed.

### Milestone III (main branch)
- Observable notebook links for Q1-Q4 and Q5-Q8 are in `Milestone reports/Milestone-III.pdf`. Download the report and click the hyperlinks (GitHub does not render them natively).
- The Q1-Q4 notebook used `q1_landscape.csv`, `q2_hotspots.csv`, `q3_airline_performance.csv` and `q4_seasonality_airlines.csv`.

### Milestone IV (main branch)
- The combined dashboard is in `Milestone-4_dashboard_Q1-Q4_Aman` and contains chapters Q1-Q8. The earlier observable notebooks for M3 are kept as historical material.
- Its build, data and troubleshooting instructions are in `Milestone-4_dashboard_Q1-Q4_Aman/README.md`.

### Milestone V (final, `milestone-5` branch)
- **Live dashboard:** [Delayed: a look at 50 US airports, 2023-2025](https://airport-delay-dashboard.onrender.com/#/). No installation needed.
- **Poster:** [view the PDF](Milestone-5/poster/Poster_36x24_vector.pdf). A print-ready CMYK version is in the same folder.
- The final dashboard (chapters Q1-Q8), report and poster are in the `milestone-5` folder.
- To run the dashboard, open the `milestone-5` folder and follow the instructions in its `README.md`.
- The Milestone V dashboard combines and replaces the 2 seperate Milestone IV dashboards. The earlier dashboards and notebooks on the `main` branch are kept as historical material.

## Data

- **Sources:** Bureau of Transportation Statistics (BTS) On-Time Reporting Carrier Performance (monthly files), and OurAirports for airport coordinates.
- **Data processing:**
  - Q1-Q4: see `data/q1-q4 (data processing)/README_data_processing.md` (work by Aman).
  - Q5-Q8: see `data/q5-q8 (data processing)/README.md` for the sources, the generated tables and how to rebuild them (work by Dheeraj).
- Processed data and processing scripts are in the repository. Access to the raw data is described in the two processing READMEs.

---

# AI Disclosure

AI tools used in the project:

- **Gemini (Google):** Milestone II report wording (team); Milestone III Q1-Q4 notebook debugging (Aman).
- **Claude (Anthropic):** Milestone III Q3, Q4 (Aman) and Q5-Q8 (Dheeraj); Milestone IV dashboard (Aman, Dheeraj); Milestone V dashboard debugging (Aman).
- **GitHub Copilot:** Milestone IV Q5-Q8 dashboard and Milestone V combined dashboard (Dheeraj).

| Area | Tool | What AI did | What the team wrote |
|---|---|---|---|
| Milestone II report | Gemini | Grammar and wording only. | Concepts, diagrams, design choices, data sources, and data curation code. |
| Milestone III notebook, Q1-Q2 (Aman) | Gemini | Debugging only. | All code. |
| Milestone III notebook, Q3 (Aman) | Claude; Gemini for debugging | Helped diagnose errors and implement the logic that updates the view when the airport dropdown or airline checkboxes change. | Data preparation, scales, bars, axes, labels, colors, airport-average reference line, and legend. |
| Milestone III notebook, Q4 (Aman) | Claude; Gemini for debugging | Visual polish: better dropdown formatting and airport information in the dropdown. | Line graphs and view updates. |
| Milestone III notebook, Q5-Q8 (Dheeraj) | Claude | Q5: D3 layout, best-versus-worst-month comparison by arrival hour, hourly averages, tooltip. Q6: route map, curved lines, delay encoding. Q7: scatterplot and volume-delay features. Q8: delay, cancellation and diversion scatterplots, some calculations and formatting; limited help with the delay-cause chart, explanatory text, and proofreading. | Research questions, data selection, analysis, and design decisions. |
| Milestone III report | None | No AI used. | All of it. |
| Milestone IV dashboard, Intro and Q1-Q4 (Aman) | Claude | Assist in building the dashboards. The model was used for programming the frontend in Javascript XML, which was unfamiliar, which was used for compatibility in shifting the created d3 visualizations into the dashboard. | Report, interpretations, narrative, code, frontend design, and embedding the Milestone III visualizations. |
| Milestone IV dashboard, Q5-Q8 (Dheeraj) | Claude; GitHub Copilot | Parts of the frontend code, statistical summaries, wording, and checks. | Research questions, data, and findings. |
| Milestone IV report | None | No AI used. | All of it. |
| Data processing scripts | None | No AI used. | Filtering CSVs, and creating scripts for making datasets specific to each question. |
| Milestone V dashboard (Aman) | Claude | Minor debugging while combining the two dashboards. | Integration and debugging of the Q1-Q4 components into the unified dashboard. |
| Milestone V dashboard (Dheeraj) | GitHub Copilot | Assisted with combining the dashboards, story view, conclusion page, and related code and wording (including Q5-Q8 React port, shared controls, overview, and setup documentation). | Unified dashboard architecture, story flow, synthesis, and final review. |
| Milestone V report | None | No AI used. | The analysis, numbers, figures, and the rest of the findings text, carried over from the Milestone IV report. All observations updated for the single dashboard. |


