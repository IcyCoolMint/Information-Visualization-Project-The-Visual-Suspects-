# Information Visualization Project - The Visual Suspects

This repository contains the project data builder and processed flight datasets used by the Observable notebook for Q1-Q8.

## Rebuild the processed data

Install the Python dependencies:

```powershell
python -m pip install pandas numpy
```

Download the BTS on-time flight archives and OurAirports airport lookup, then build the tables:

```powershell
python build_data.py --download
```

The script reads the monthly BTS archives from `data/raw` and writes the generated CSV files to `data/processed`. The BTS source archives are not stored in this repository.

## Data sources

- BTS, *On-Time: Reporting Carrier On-Time Performance (1987-present)*: <https://www.transtats.bts.gov/DL_SelectFields.aspx?gnoyr_VQ=FGJ&QO_fu146_anzr=b0-gvzr>
- OurAirports airport data: <https://ourairports.com/data/>
- BTS carrier lookup (`L_UNIQUE_CARRIERS`): linked from the BTS TranStats download page above.

## Generated tables

`data/processed` contains:

- `T0_airports.csv` and `top50.csv`
- `T1_airport_month.csv` and `T1p_airport_period.csv`
- `T2_airport_airline_month.csv`
- `T3_airport_month_hour.csv`
- `T4_route_month.csv`
