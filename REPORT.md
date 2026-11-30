# Milestone 4 draft report: Why is my flight late?

**The Visual Suspects:** Aman Mallik and Dheeraj Pakala

## Introduction

Flight delays affect passengers and the operation of an interconnected air network. We use 2023–2025 BTS on-time records for a fixed set of 50 US airports to investigate volume, delays, time of day, routes and disruptions. A delayed arrival is at least 15 minutes late. Delay statistics use completed arrivals; cancellation and diversion rates use scheduled arrivals. This is descriptive analysis, not a causal model.

The [Q5–Q8 dashboard](dashboard/index.html) contains the D3 visualizations referenced below. Run it as described in the [README](README.md); the links below are relative to the project root. [Q1–Q4](https://observablehq.com/@aman-mallik/information-visualization-project-milestone-3) remain in the companion Observable notebook. This is a draft: the team should verify the companion notebook's current views and confirm individual contributions before submission.

Unless stated otherwise, numbers below use all three years, all months, and the dashboard's default thresholds. Results are derived from the supplied processed data and may change with filters. The notebook and dashboard are interactive; the linked views are the visualizations rather than static screenshots.

## Q1. Which airports handle the most flights, and how is traffic spread across the country?

**Visualization:** [Q1 in the companion D3 notebook](https://observablehq.com/@aman-mallik/information-visualization-project-milestone-3). The airport map uses circle area to represent scheduled arrivals plus departures.

**Answer:** ATL leads the fixed set with approximately 1.99 million scheduled arrivals and departures, followed by DEN and DFW at approximately 1.83 million each. Traffic is distributed across major hubs rather than one region. Volume includes both arriving and departing operations, not unique flights in the entire network.

## Q2. Are the busiest airports also the most delayed?

**Visualization:** [Q2 in the companion D3 notebook](https://observablehq.com/@aman-mallik/information-visualization-project-milestone-3). The scatter compares arrival volume with delay statistics.

**Answer:** Not necessarily. ATL has the most scheduled operations but averages about 4.6 minutes of arrival delay, while SJU has the highest mean at about 13.6 minutes. DFW is both a high-volume airport and a high-delay hotspot. Mean delay includes early arrivals, and a high mean does not imply every arrival is late.

## Q3. At the selected airport, do all airlines perform alike?

**Visualization:** [Q3 in the companion D3 notebook](https://observablehq.com/@aman-mallik/information-visualization-project-milestone-3). Bars compare reporting carriers at a selected airport, with sample sizes.

**Answer:** No. At ATL, among reporting carriers with at least 1,000 completed arrivals, F9 averages about 22.7 minutes versus 17.5 for AA. This comparison is descriptive: route mix, schedules and other conditions differ between carriers.

## Q4. When in the year does the problem occur?

**Visualization:** [Q4 in the companion D3 notebook](https://observablehq.com/@aman-mallik/information-visualization-project-milestone-3). Monthly heatmap colors represent the share of completed arrivals delayed at least 15 minutes; the default hotspot selection is based on mean arrival delay, a different measure.

**Answer:** For the pooled 50 airports, July has the highest delay share (29.1%) and November the lowest (16.3%) across the three years. Monthly shares combine the same calendar month across years; they do not prove that the month itself causes delays.

## Q5. At what hour of the day do delays build, and is it different in better months?

**Visualization:** [Q5: time of day](dashboard/index.html#q5). Lines show mean delay or share delayed by scheduled local arrival hour for the three best and worst months, ranked by delay share at the chosen airport.

**Answer:** At ATL, the best months are October, September and November; the worst are January, June and July. At 09:00 the best-month mean is −3.1 minutes versus 6.5 minutes for the worst months. At 21:00 those means are 1.6 and 25.0 minutes, respectively. Delays tend to rise later in the day, especially in the worse months. Hours with fewer than 30 completed arrivals are marked as insufficient.

## Q6. Which routes carry the delays, and do they cluster around hotspot airports?

**Visualization:** [Q6: route network](dashboard/index.html#q6). Arc color represents mean delay, arc width represents completed arrivals, and rings identify the ten airports with highest mean arrival delay.

**Answer:** At the default 1,000-arrival threshold, 694 of 1,779 eligible directional routes (39%) touch a hotspot, but 16 of the 20 most delayed routes do. IAH–JFK (32.0 minutes) and SAN–FLL (31.0 minutes) lead. This suggests concentration among the worst routes, not proof that the airport caused their delays. The map projection omits SJU; its routes remain eligible and appear in the list and Q7.

## Q7. Are the worst routes also the busiest?

**Visualization:** [Q7: volume versus delay](dashboard/index.html#q7). The scatter uses a logarithmic completed-arrival axis; points distinguish routes touching a hotspot, and the dashed line is the flight-weighted mean.

**Answer:** No. Across the 1,779 eligible routes, the correlation between log volume and mean delay is approximately +0.20, a weak positive association. The worst routes are not simply the highest-volume routes. Brushing the scatter outlines selected routes on the Q6 map when those routes are among the displayed top routes.

## Q8. When delays turn into failures, do the same airports, airlines and months show up?

**Visualization:** [Q8: delays versus disruptions](dashboard/index.html#q8). Two scatterplots compare delay share with cancellation and diversion rates, grouped by airport, reporting carrier or calendar month. The accompanying stacked bars compare reported delay-minute categories.

**Answer:** It depends on the grouping. The full-period notebook reports correlations of +0.66 for monthly delay versus cancellation and +0.92 for monthly delay versus diversion, compared with −0.11 for airline delay versus cancellation. These are associations across groups, not probabilities that a delayed flight is cancelled or diverted. Across the 50 airports, late-arriving aircraft account for 39.8% of classified delay minutes and carrier delay 33.7%. Direct weather accounts for 5.3%; weather can also contribute indirectly to other categories.

## Changes since Milestone 3 and limitations

- Q5–Q8 now have a separate D3 webpage that loads the processed CSVs and places measure and route controls alongside their charts; code is no longer interleaved with the narrative.
- Each chart has a nearby interpretation and explicit notes about denominators, thresholds and filter exceptions. Q7 brushing is linked to Q6.
- The Q1–Q4 notebook is linked rather than rewritten: those chart cells were commented out in the supplied export. Q4's differing hotspot and color measures are clarified here; the team should also verify or update that wording inside the companion visualization.
- The dashboard requires an internet connection for external libraries and map data. Chart tooltips and brushing are pointer-oriented; the written findings and labeled controls provide an alternative, but keyboard-accessible data exploration needs further work. Charts can be scrolled horizontally on small screens. The team should test additional browsers and devices.
- Earlier Milestone 2 materials and the Milestone 3 notebooks are not overwritten. The full Milestone 3 report was not present in the supplied local folder; retain it separately in the repository if available.

## Responsibilities and contributions

The project team is Aman Mallik and Dheeraj Pakala. The provided feedback identifies team responsibility for research, analysis, design decisions and verification, but does not establish a reliable person-by-person breakdown. **Before submission, the team must add who contributed each notebook, data preparation, analysis, dashboard integration and report review.** The current dashboard and report draft were generated/adapted by the AI assistant as described below; human review is still required.

## AI-use disclosure

The Milestone 3 feedback describes Gemini use for debugging and Claude use for selected Q3/Q4 controls and formatting in the first notebook. For Q5–Q8 it describes Claude assistance with D3 chart code, layouts, calculations, tooltips, explanatory text and proofreading. Research, analysis, design decisions and verification were identified as team work. Exact Gemini and Claude versions are not known from the supplied information. The earlier PDF's statement that no AI was used applied to the PDF itself and did not describe the notebooks.

For this new deliverable, an AI assistant using Copilot SDK in VS Code reused and adapted the supplied Q5–Q8 notebook's D3 chart functions, created the dashboard interface and this report draft, and calculated summary figures from the processed CSVs. The model identifier was not available in the session. The assistant used the team's prior work and supplied feedback; the team is responsible for checking the calculations, verifying the companion notebook, completing the individual contribution breakdown, and correcting this disclosure to reflect actual additional use before submission.
