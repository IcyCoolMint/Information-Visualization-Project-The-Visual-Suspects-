# Information Visualization Project - The Visual Suspects

## Milestone - III

This repository contains processed data files, scripts used for processing, figures used in milestone II and all milestone reports. Follow the instructions to recreate all steps till Milestone II.

See `data/q1-q4 (data processing)/README_data_processing.md` for data processing technique used in visualizing Q1-Q4. (Portion of work done by Aman)

See `data/q5-q8 (data processing)/README.md` for data sources used in visualizing Q5-Q8, generated tables, and instructions to rebuild the processed datasets. (Portion of work done by Dheeraj)

The observable notebook for Q1-Q4 had `q1_landscape.csv`, `q2_hotspots.csv`, `q3_airline_performance.csv` and `q4_seasonality_airlines.csv` uploaded to create the visualizations. 

Both Observable notebook links are mentioned in `Milestone reports/Milestone-III.pdf` report file.
To access them download the report and click on the hyperlinks (Github does not render hyperlinks natively)

## Milestone - IV

The team created separate dashboards for Q1-Q4 and Q5-Q8. For Q1-Q4, follow the [Q1-Q4 dashboard instructions](Milestone-4_dashboard_Q1-Q4_Aman/README.md).

### Run the Q5-Q8 dashboard

1. Make sure Python 3.7 or later, the repository's `data/processed` folder, and the Q5-Q8 dashboard's `vendor` folder are available.
2. Open a terminal in the repository root: the inner folder containing `scripts`, `data`, and `Milestone-4_dashboard_Q5-Q8_Dheeraj`. Extracted downloads may contain an outer folder with the same name; change into the inner folder before running:

```bash
python -m scripts.serve_q5_q8
```

3. Keep the terminal open and visit the printed URL, [http://127.0.0.1:8000/](http://127.0.0.1:8000/). It redirects to [the direct dashboard address](http://127.0.0.1:8000/Milestone-4_dashboard_Q5-Q8_Dheeraj/); either link works with this server. Press `Ctrl+C` in the terminal to stop it.

The dashboard works offline once the repository files are present. If the dashboard URL shows **404 - File not found**, another or outdated server may be running on port 8000. From the repository root, run `python -m scripts.serve_q5_q8 --port 8001` and open its printed URL. Alternatively, stop the old server only if you own it, then restart the dashboard server.

Previously, the dashboard loaded chart libraries and map data from the internet; it could fail when those resources were unavailable. Starting a server inside the dashboard folder could also hide the required data files. The current server serves the repository and uses local dependencies. See the [Q5-Q8 README](Milestone-4_dashboard_Q5-Q8_Dheeraj/README.md) for detailed troubleshooting.

# AI Disclosures for Entire Project

## 1. Milestone-II Report
AI tools such as Gemini were used only to improve the report's grammar and wording. The underlying concepts, diagrams, design choices, data sources, and data curation code were all developed and implemented by us.

---

## 2. Milestone-III Observable Notebook (Aman)
AI Model (Gemini) was used throughout for the sole purpose of debugging. 

* **Q1 and Q2:** Code was implemented by me and only debugging was performed.
* **Q3:** AI Model (Claude) was used in Q3 & Q4 for implementing certain tricky interactivity. Specifically: The Q3 bar chart was implemented by me as in the data preparation, scales, bars, axes, labels, colors, the airport-average reference line, and the legend. I had difficulty making the view update when the reader changes the airport dropdown or the airline checkboxes so Claude was used in that section to understand the errors and the logic was implemented.
* **Q4:** I used AI in Q4 for implementing more visual flair: Formatting dropdowns better, adding airport info into dropdown menu. Line graphs and view updates were done by me.

---

## 3. Milestone-III Observable Notebook (Dheeraj)
AI (Claude, Anthropic) was used for limited assistance with coding, visualizations, and proofreading for Q5-Q8.

* **Q5 (Time of Day):** AI helped with the D3 chart layout and some coding for comparing the best and worst months by arrival hour, including the hourly averages and tooltip.
* **Q6 (Routes):** AI helped with coding the route map, curved lines, and visual representation of arrival delays across airports.
* **Q7 (Volume vs. Delay):** AI helped create the scatterplot and add features to show the relationship between route volume and arrival delays.
* **Q8 (Failures):** AI helped with the scatterplots comparing delays, cancellations, and diversions, as well as some chart calculations and formatting.
* **Other:** AI provided limited help with the delay-cause chart, explanatory text, and proofreading.

The research questions, data selection, analysis, and design decisions were made by the team. We reviewed the code, checked the charts against the data tables, and verified the results before submission.

---

## 4. Milestone-III Report
No AI was used in making of the report.

---

## 5. Milestone-IV Dashboard (Aman)
AI Model Claude was used throughout to assist in building the dashboards. The report, interpretations, and the narrative was created solely by me. The model was used only for programming the frontend in Javascript XML, which is unfamiliar to me and was used for compatibility in shifting the created d3 visualizations into the dashboard.

---

## 6. Milestone-IV Dashboard (Dheeraj)
Claude (Anthropic) and GitHub Copilot assisted with parts of the Q5–Q8 dashboard, including frontend code, statistical summaries, wording, and checks. The team supplied the research questions, data, and findings.

---

## 7. Milestone-IV Report
No AI was used in the making of the report.
