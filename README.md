# Information Visualization Project - The Visual Suspects

This repository contains processed data files, scripts used for processing, figures, all milestone reports, and an interactive D3 dashboard for Milestone IV.

## 📊 Milestone IV - Interactive Dashboard

Access the **Q5-Q8 Interactive Dashboard** in the [`Milestone-4 Dashboard Q5-Q8 (dheeraj)/`](./Milestone-4%20Dashboard%20Q5-Q8%20(dheeraj)/) folder.

### Quick Start

**Run locally:**
```bash
# Navigate to repository root
cd path/to/repo

# Start a local web server
python -m http.server 8000

# Open in browser
# http://localhost:8000/Milestone-4%20Dashboard%20Q5-Q8%20(dheeraj)/
```

**Dashboard Features:**
- **Q5:** Time of day distribution with hourly heatmap by airport
- **Q6:** Route network map with interactive selection
- **Q7:** Volume vs. delay scatter plot with linked highlighting
- **Q8:** Failure causes breakdown by airport and month
- Shared filters for year, month, and airport selection
- Linked interactions between Q6 (map) and Q7 (scatter)

**Files in Milestone-4 Dashboard Q5-Q8 (dheeraj)/:
- `index.html` - Main webpage
- `app.js` - Application logic and data loading
- `style.css` - Responsive styling
- `notebook.js` - D3 chart functions

### Observable Notebooks
- **Q1-Q4 Notebook:** https://observablehq.com/@aman-mallik/information-visualization-project-milestone-3
- **Q5-Q8 Notebook:** https://observablehq.com/@dheeraj-pakala/why-is-my-flight-late/2

## Data Processing

See data/q1-q4 (data processing)/README_data_processing.md for data processing technique used in visualizing Q1-Q4. (Portion of work done by Aman)

See data/q5-q8 (data processing)/README.md for data sources used in visualizing Q5-Q8, generated tables, and instructions to rebuild the processed datasets. (Portion of work done by Dheeraj)

## Milestone Reports

- **Milestone II:** Milestone reports/Milestone-II.pdf
- **Milestone III:** Milestone reports/Milestone-III.pdf
- **Milestone IV:** [REPORT.md](./REPORT.md)

The observable notebook for Q1-Q4 had q1_landscape.csv, q2_hotspots.csv, q3_airline_performance.csv and q4_seasonality_airlines.csv uploaded to create the visualizations. 

Both Observable notebook links are mentioned in Milestone reports/Milestone-III.pdf report file.
To access them download the report and click on the hyperlinks (Github does not render hyperlinks natively)

## AI Disclosure

**Milestone IV Dashboard and Report:**
- **Models Used:** Anthropic Claude (3.5 Sonnet), Google Gemini
- **Dashboard:** Claude assisted with D3 chart code adaptation, layout design, and data loading logic
- **Report:** Claude provided data analysis, visualization interpretation, and report structure
- **Verification:** All findings and visualizations verified through manual testing and cross-validation

**Previous Milestones:**
AI disclosures for Milestone-III notebooks and the report are present in their respective files.
