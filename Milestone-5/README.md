# Delayed: 50 US airports, 2023-2025

The combined React + D3 dashboard covers all eight questions: airport traffic, airport size, airlines, seasonality, arrival hour, routes, route volume, and cancellations and diversions.

## Run it

Install Node.js 20 or later and npm. From the repository root, run:

```sh
cd Milestone-5
npm ci
npm run dev
```

Open the URL printed in the terminal (usually http://localhost:5173/) and keep the terminal running. `npm run build` only creates the production site in `dist/`; use `npm run preview` afterward to serve that build. Do not open the HTML file directly or run Python's HTTP server for this React dashboard.

The airport selector in each chapter is shared with the other chapters. Q6 and Q7 show network-wide routes; Q5 and Q8 use the chosen airport. Q5 compares the best and worst calendar months within the chosen year. In Q8's Month mode, both the plots and cause bars use all months. The Q7 brush highlights selected routes on the Q6 map only when they are among its current top K. SJU remains in the data and ranked list, but its routes cannot be drawn by the map projection.

### Troubleshooting

- If `npm` is not recognized, install Node.js and reopen the terminal.
- If npm cannot find `package.json`, change into `Milestone-4_dashboard_Q1-Q4_Aman` before running the commands.
- If the usual port is occupied, open the exact URL Vite prints instead.
- If a chart reports missing data, check that the CSV files in `public/data` were included in the repository checkout, then restart Vite. Initial route loading can take a moment.
- If the browser says it cannot connect, start `npm run dev` again and leave the terminal open.

The development server and production build were checked on Windows. Other operating systems and a fresh installation still need team verification.

To check that the airport lists and required chapter data agree, run `node --test scripts/dashboard.test.mjs` from the dashboard folder.

## AI Disclosure (Milestone 5)

### Models used and by whom

| Tool | Used by | Where |
|---|---|---|
| Claude | Aman | Minor debugging while combining the two dashboards|
| GitHub Copilot | Dheeraj | Combining the dashboards, story view, conclusion page, and related code and wording |

### What was AI-aided and what was human-made

| Area | Tool | What AI did | What the team wrote |
|---|---|---|---|
| Combined dashboard (Q1-Q8), Aman | Claude | Minor debugging assistance while combining the Q1-Q4 and Q5-Q8 dashboards. | Aman's dashboard code, design, and narrative. |
| Combined dashboard (Q1-Q8), Dheeraj | GitHub Copilot | Assisted with integrating Q5-Q8 into the React dashboard, shared controls, the scrollable story view, conclusion page, summaries, and related wording and checks. | Dheeraj directed the integration and requested the story and conclusion views; the team supplied the research questions and data. |
| Milestone 5 report | NO AI |  | Reorganized the Milestone 4 report into the final report, drafted the Changes and AI Disclosure sections, and reworded the Q2 and Q3 findings. Updated the analysis, numbers, figures, and the rest of the findings text. |
| Data processing scripts | None | No AI used. | All scripts. |

### Purpose of AI use

Debugging and development while combining the two dashboards, and assistance with dashboard summaries and wording. The research questions, data, analysis, and conclusions were the team's.


