# Why is my flight late? Q5-Q8 Dashboard

D3 dashboard with four interactive visualizations for flight delay analysis (Questions 5-8).

## Run it

The `Milestone-4 Dashboard Q5-Q8 (dheeraj)/` folder in the repository. Run `python -m http.server 8000` from the repository root, and open `http://localhost:8000/Milestone-4%20Dashboard%20Q5-Q8%20%28dheeraj%29/index.html`. The README gives the same steps.

## Visualizations

**Q5 - Time of Day:** Hourly heatmap showing arrival delay patterns
**Q6 - Routes:** Route network map with linked selection
**Q7 - Volume vs. Delay:** Scatter plot with brush selection and linear fit
**Q8 - Failure Causes:** Breakdown of cancellations and diversions

## Interactions

- Brush routes in Q7 to highlight them on Q6 map
- Shared filters (year, month, airport) across all charts
- Hover for details

## AI Disclosure

Claude (Anthropic) was used to assist in building the dashboard. The analysis, findings, and verification were done manually by the team. The model was used for programming the frontend in JavaScript and HTML/CSS, which helped in translating the D3 visualizations from the Observable notebook into this standalone dashboard.
