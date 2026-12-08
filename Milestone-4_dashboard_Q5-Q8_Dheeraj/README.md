# Why is my flight late? Q5-Q8 Dashboard

A D3 dashboard featuring four interactive visualizations that explore flight delays through Questions 5–8.

## Run the Dashboard

### Requirements

- Python 3.7 or later; no npm installation is needed for this dashboard.
- A complete repository checkout containing this dashboard and its `vendor` folder, `scripts/serve_q5_q8.py`, and `data/processed`.
- A modern browser. Internet is not required to run the dashboard once these files are present.

### Start the server

1. Open a terminal in the repository root, the folder containing `scripts`, `data`, and `Milestone-4_dashboard_Q5-Q8_Dheeraj`. An extracted download may have an outer folder with the same name: change into the inner folder first. Do not start the command from the dashboard folder.
2. Run:

```bash
python -m scripts.serve_q5_q8
```

3. Keep the terminal open and visit the printed URL, [http://127.0.0.1:8000/](http://127.0.0.1:8000/). The server redirects it to the [direct dashboard address](http://127.0.0.1:8000/Milestone-4_dashboard_Q5-Q8_Dheeraj/); either link works with this server.
4. Press `Ctrl+C` in the terminal to stop the server. Do not open the HTML file directly.

The dashboard's `vendor` folder contains D3 7.9.2, topojson-client 3.1.0, and the us-atlas 3.0.1 state map with their licenses. The dashboard uses local system fonts. Links to the Observable notebooks still require internet access.

### Troubleshooting

- **Python is not recognized:** Install Python 3 and reopen the terminal. On Windows, try `py -3 -m scripts.serve_q5_q8` instead of `python -m scripts.serve_q5_q8`.
- **`No module named scripts.serve_q5_q8`:** Change to the repository root and check that `scripts/serve_q5_q8.py` exists. If using an older checkout, update it to include the server script.
- **Port 8000 is already in use:** Stop the old server with `Ctrl+C` in its terminal, or run `python -m scripts.serve_q5_q8 --port 8001` and open the URL it prints. Do not stop a process you do not own.
- **The dashboard URL shows `404 - File not found`:** An old or different server may be using port 8000 and serving the wrong folder. From the repository root, run `python -m scripts.serve_q5_q8 --port 8001` and open its printed URL. Alternatively, stop the old server if you own it and start the dashboard server again.
- **A directory listing appears instead of the dashboard:** An older `python -m http.server` process may still be serving that port. Stop it and start the Q5-Q8 server above, or use another port.
- **The browser cannot connect:** Confirm the server started without an error, keep its terminal open, and use the exact printed URL and port.
- **The dashboard reports missing code or data:** Make sure the full repository includes the dashboard files and its `vendor` folder, as well as `data/processed`, and start the server from the repository root. Do not open the HTML file using a `file://` address. If you have an older checkout, update it and refresh the browser.
- **The page still shows old behavior:** Restart the server and refresh the browser. Confirm that the address uses the port printed by the new server.

### Why the earlier error occurred

The earlier dashboard imported D3 and TopoJSON and fetched the state map from online services. When an online dependency could not load, the browser could report an error loading `app.js`, even if that file existed. Serving only the dashboard folder could also make its data files unavailable. The error message alone does not identify which of these happened in every case. The current version includes the libraries and map locally, and the Q5-Q8 server serves the repository so the dashboard can reach its data.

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

Claude (Anthropic) and GitHub Copilot assisted with parts of the Q5–Q8 dashboard, including frontend code, statistical summaries, wording, and checks. The team supplied the research questions, data, and findings.
