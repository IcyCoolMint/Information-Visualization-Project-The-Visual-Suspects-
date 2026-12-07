# Information Visualization Project - The Visual Suspects

## Milestone - III

This repository contains processed data files, scripts used for processing, figures used in milestone II and all milestone reports. Follow the instructions to recreate all steps till Milestone II.

See `data/q1-q4 (data processing)/README_data_processing.md` for data processing technique used in visualizing Q1-Q4. (Portion of work done by Aman)

See `data/q5-q8 (data processing)/README.md` for data sources used in visualizing Q5-Q8, generated tables, and instructions to rebuild the processed datasets. (Portion of work done by Dheeraj)

The observable notebook for Q1-Q4 had `q1_landscape.csv`, `q2_hotspots.csv`, `q3_airline_performance.csv` and `q4_seasonality_airlines.csv` uploaded to create the visualizations. 

Both Observable notebook links are mentioned in `Milestone reports/Milestone-III.pdf` report file.
To access them download the report and click on the hyperlinks (Github does not render hyperlinks natively)

## Milestone - IV

The combined dashboard is in `Milestone-4_dashboard_Q1-Q4_Aman` and contains chapters Q1-Q8. The earlier standalone dashboard and notebooks are retained as historical milestone materials.

From the repository root, install Node.js 20 or later, then run:

```sh
cd Milestone-4_dashboard_Q1-Q4_Aman
npm ci
npm run dev
```

Open the URL Vite prints and leave the server running. See `Milestone-4_dashboard_Q1-Q4_Aman/README.md` for build, preview, data and troubleshooting instructions.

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

## Combined dashboard and feedback revisions
GitHub Copilot assisted with porting Q5-Q8 into the React dashboard, including `src/pages/Q5HourOfDay.jsx` through `Q8Failures.jsx`, `src/q58/`, `src/inference.js`, navigation, written summaries and setup documentation. It also assisted with shared airport selection, Q1-Q4 wording and Q5-Q8 feedback revisions. The build and some browser interactions were checked during development. The team needs to confirm the full breakdown of earlier AI use and human review, including processing scripts and report sections, before submission.

---

## 7. Milestone-IV Report
No AI was used in the making of the report.

## Draft disclosure for the next submission

**Draft for team review:** This combines the existing README and report disclosures with the known assistance on the combined dashboard. Replace the bracketed items with the team's actual contributions and checks before submitting; do not treat them as completed work.

- **Reports and documentation:** The Milestone II report states that Gemini was used to improve grammar and wording, while the team developed the concepts, diagrams, design choices, sources and data-curation code. The Milestone III and IV reports state that no AI was used in writing those reports. GitHub Copilot drafted and edited parts of the combined-dashboard setup instructions, explanatory text and this disclosure draft. **[Team: identify any other AI-drafted or AI-edited README and report sections, and distinguish drafting from proofreading.]**
- **Data processing:** The Milestone II report attributes data-curation code to the team. The Q5-Q8 processing guide identifies `build_data.py` and its generated T0-T4 tables. **[Team: confirm whether any tools assisted with this script or other processing files or transformations, and describe retained or revised output and checks.]**
- **Earlier notebooks:** The existing README says Gemini assisted with debugging in Q1-Q4; Claude assisted with Q3 interactivity and Q4 presentation. It also says Claude assisted with Q5 hourly comparisons, Q6 route-map code, Q7 scatterplot features, and Q8 scatterplots, calculations and formatting. The team reports supplying the research questions, data selection, analysis and design decisions and reviewing code and charts against the tables. **[Team: distinguish exploratory mockups from code retained in the submitted charts, controls and layout, and describe substantial human revisions.]**
- **Dashboards:** The existing disclosure credits Claude with Q1-Q4 frontend assistance and Claude and GitHub Copilot with Q5-Q8 frontend code, summaries, wording and checks. GitHub Copilot assisted with the combined dashboard's Q5-Q8 React pages, shared analysis and filters, inference helpers, navigation, summaries, setup documentation and feedback revisions across the chapters. During that work, the build, airport-data consistency and selected browser interactions were checked on Windows. **[Team: identify human-written and substantially revised parts, other checks and any remaining limitations.]**
- **Team review:** **[Team: describe how the source data, transformations, statistical summaries, charts, controls and final write-up were reviewed; include additional operating systems or user testing only if actually performed.]**