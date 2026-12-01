# Why is my flight late? Q5-Q8 Dashboard

A D3 dashboard featuring four interactive visualizations that explore flight delays through Questions 5–8.

## Run the Dashboard

From the repository root (`Information-Visualization-Project-The-Visual-Suspects-`), start a local web server:

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Run this command from the repository root, not from the `Milestone-4_dashboard_Q5-Q8_Dheeraj` folder. Keep the server running, then open [http://localhost:8000/dashboard/index.html](http://localhost:8000/dashboard/index.html) or http://127.0.0.1:8000/ in your browser either one should work

Press `Ctrl+C` in the terminal to stop the server.

## Visualizations

* **Q5 – Time of Day:** An hourly heatmap of arrival delay patterns.
* **Q6 – Routes:** A route network map with linked selections.
* **Q7 – Volume vs. Delay:** A scatter plot with brush selection and a linear fit.
* **Q8 – Failure Causes:** A breakdown of cancellations and diversions.

## Interactions

* Brush over routes in Q7 to highlight them on the Q6 map.
* Use the shared year, month, and airport filters to update all four visualizations.
* Hover over chart elements to view additional details.

## AI Disclosure

Claude (Anthropic) assisted with building the dashboard's JavaScript, HTML, and CSS, including translating the D3 visualizations from the Observable notebook into a standalone dashboard. The team completed the analysis, findings, and verification manually.