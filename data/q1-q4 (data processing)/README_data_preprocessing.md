# Data Processing

This document describes how the CSV files used by the visualizations are produced from the raw BTS data by `process_flight_data.py`.

## Raw data is not in this repository

The raw BTS monthly files (36 files, January 2023 to December 2025, about 20 million flight rows) are too large for GitHub and are excluded (`2023/`, `2024/`, `2025/` are in `.gitignore`). Only the processed CSV files and `airport.csv` are included. To reproduce the processed files, download the raw data as follows.

1. Go to the BTS TranStats table **On-Time: Reporting Carrier On-Time Performance (1987-present)**:
   https://www.transtats.bts.gov/DL_SelectFields.aspx?gnoyr_VQ=FGJ&QO_fu146_anzr=b0-gvzr
2. Select a year and month, tick the fields listed below, and download. Repeat for each of the 36 months.
3. Unzip each download and place the CSV files in `2023/`, `2024/`, and `2025/` in the project root. File names must contain `On_Time_Reporting_Carrier`, which the default BTS file name does.

Fields required: `Year, Month, Reporting_Airline, Origin, Dest, CRSDepTime, DepDelay, ArrDelay, ArrDel15, Cancelled, Diverted, Flights, ArrTime`.

Airport names, states, and coordinates come from `airport.csv` (OurAirports, https://ourairports.com/data/), which is included.

## Running

Requires Python 3 with `pandas` and `numpy`. Reading all 36 files needs several GB of RAM.

```
pip install pandas numpy
python process_flight_data.py
```

Run it from the project root, the folder that contains `airport.csv` and the year folders. The script finds the BTS files recursively, so no paths need to be set. The output CSV files are written to the working directory.

## Steps

1. Load `airport.csv` and keep `iata, name, state, lat, lon` (the state is taken from the ISO region code, e.g. `US-NY` becomes `NY`).
2. Read the BTS files with the columns above and concatenate them into one flight-level table.
3. Fill missing values (`ArrDel15`, `Cancelled`, `Diverted`, `ArrDelay`, `DepDelay`, `CRSDepTime` with 0; `Flights` with 1) and derive `arr_hour`.
4. Aggregate by the keys in the table below. Means are stored as `sum_arr_delay / n_arrived` over the whole period, not as averages of monthly means.
5. Flag routes that touch a hotspot airport. A hotspot is one of the 10 airports with the highest mean arrival delay among airports with more than 500 arrivals.

## Outputs

| File | One row per | Columns | Used by |
|---|---|---|---|
| `q1_landscape.csv` | airport | iata, name, state, lat, lon, n_sched_arr, n_sched_dep, n_flights, rank | Q1 |
| `q2_hotspots.csv` | airport | iata, n_arrived, n_delayed15, share_delayed, mean_arr_delay, median_arr_delay | Q2 |
| `q3_airline_performance.csv` | airport x airline | airport, airline, n_arrived, n_delayed15, mean_arr_delay, share_delayed | Q3 |
| `q4_seasonality_airports.csv` | airport x year x month | airport, Year, Month, n_arrived, n_delayed15, share_delayed | Q4 |
| `q4_seasonality_airlines.csv` | airline x year x month | airline, Year, Month, n_arrived, n_delayed15, share_delayed | Q4 |
| `q5_time_of_day.csv` | airport x year x month x hour | airport, Year, Month, arr_hour, n_arrived, n_delayed15, sum_arr_delay, mean_arr_delay, share_delayed | Q5 |
| `q6_q7_routes_summary.csv` | origin x destination | Origin, Dest, n_arrived, n_delayed15, sum_arr_delay, mean_arr_delay, share_delayed, touches_hotspot | Q6, Q7 |
| `q8_failures_airports.csv` | airport | airport, n_sched_arr, n_cancelled, n_diverted, cancel_rate, divert_rate | Q8 |
| `q8_failures_airlines.csv` | airline | airline, n_sched_arr, n_cancelled, n_diverted, cancel_rate, divert_rate | Q8 |
| `q8_failures_months.csv` | calendar month | Month, n_sched_arr, n_cancelled, n_diverted, cancel_rate, divert_rate | Q8 |

All airport tables are grouped by destination airport. A flight is delayed if `ArrDel15 = 1` (arrives 15 or more minutes late). Rates and shares are percentages.


