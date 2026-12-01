# Why is my flight late? Q5-Q8 Dashboard

A D3 dashboard featuring four interactive visualizations that explore flight delays through Questions 5–8.

## Run the Dashboard

From the repository root (`Information-Visualization-Project-The-Visual-Suspects-`), start a local web server:

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Run this command from the repository root, not from the `Milestone-4_dashboard_Q5-Q8_Dheeraj` folder. Keep the server running, then open [http://127.0.0.1:8000/Milestone-4_dashboard_Q5-Q8_Dheeraj/](http://127.0.0.1:8000/Milestone-4_dashboard_Q5-Q8_Dheeraj/) in your browser.

Press `Ctrl+C` in the terminal to stop the server.

## Visualizations

* **Q5 – Time of Day:** A comparison of hourly arrival delays in the best and worst months.
* **Q6 – Routes:** A route network map with linked selections.
* **Q7 – Volume vs. Delay:** A scatter plot with brush selection and a flight-weighted mean.
* **Q8 – Flight Reliability:** Comparisons of delays with cancellations and diversions, plus a breakdown of delay minutes.

## Interactions

* Brush over routes in Q7 to highlight them on the Q6 map.
* Use the year and month filters to explore the network. The airport filter selects Q5 and the delay-minute breakdown and highlights the airport in Q8. Q5 ignores the month filter, as does Q8 when comparing months.
* Hover over chart elements to view additional details.
* Read the filter-responsive comparisons and approximate correlation intervals below the charts. They are descriptive and rely on assumptions noted on the page; the written data findings remain fixed to the full 2023–2025 period.

## AI Disclosure

Claude (Anthropic) assisted with building the dashboard's JavaScript, HTML, and CSS, including translating the D3 visualizations from the Observable notebook into a standalone dashboard. The team completed the analysis, findings, and verification manually.