# Delayed: 50 US airports, 2023-2025

The combined React + D3 dashboard covers all eight questions: airport traffic, airport size, airlines, seasonality, arrival hour, routes, route volume, and cancellations and diversions.

## Run it

Install Node.js 20 or later and npm. From the repository root, run:

```sh
cd Milestone-4_dashboard_Q1-Q4_Aman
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

## AI disclosure

The team's existing project disclosure identifies Claude assistance with the Q1-Q4 frontend and the original Q5-Q8 charts and wording, and GitHub Copilot assistance with the Q5-Q8 dashboard. Copilot also assisted with combining the dashboards: Q5-Q8 React chart pages, shared filters and analysis, inference helpers, navigation, summaries, documentation, and subsequent feedback-related edits. The team supplied the research questions and data. The build and local browser checks are described in the development history, not a substitute for team review of all results.

The team must confirm the complete breakdown of earlier AI assistance, human authorship and review, including data processing and report sections, before submission. See the repository README for the existing milestone-by-milestone disclosure.
