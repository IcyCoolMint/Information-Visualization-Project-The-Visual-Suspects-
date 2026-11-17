import glob
import pandas as pd
import numpy as np

print("--- Step 0: Loading Metadata and BTS Files ---")
# Load Airport Metadata (T0)
airports_df = pd.read_csv("airport.csv")
t0 = airports_df[["iata_code", "name", "iso_region", "latitude_deg", "longitude_deg"]].copy()
t0.columns = ["iata", "name", "state", "lat", "lon"]
t0["state"] = t0["state"].apply(lambda x: x.split("-")[-1] if pd.notnull(x) and "-" in x else x)

# Load BTS Files
bts_files = glob.glob("**/*.csv", recursive=True)
bts_files = [f for f in bts_files if "On_Time_Reporting_Carrier" in f]

if not bts_files:
    raise ValueError("No BTS CSV files found! Check your directory path.")

print(f"Found {len(bts_files)} monthly datasets. Reading and combining...")

cols = [
    "Year", "Month", "Reporting_Airline", "Origin", "Dest", 
    "CRSDepTime", "DepDelay", "ArrDelay", "ArrDel15", 
    "Cancelled", "Diverted", "Flights", "ArrTime"
]

all_months_data = []
for filepath in bts_files:
    df = pd.read_csv(filepath, usecols=cols, low_memory=False)
    all_months_data.append(df)

bts_full = pd.concat(all_months_data, ignore_index=True)

# Clean/Fill default fields
bts_full["ArrDel15"] = bts_full["ArrDel15"].fillna(0)
bts_full["Cancelled"] = bts_full["Cancelled"].fillna(0)
bts_full["Diverted"] = bts_full["Diverted"].fillna(0)
bts_full["ArrDelay"] = bts_full["ArrDelay"].fillna(0)
bts_full["DepDelay"] = bts_full["DepDelay"].fillna(0)
bts_full["Flights"] = bts_full["Flights"].fillna(1)
bts_full["CRSDepTime"] = bts_full["CRSDepTime"].fillna(0)
bts_full["arr_hour"] = (bts_full["CRSDepTime"] // 100) % 24

print("Generating Q2: Hotspots...")

completed = bts_full[bts_full["ArrDelay"].notna()]

q2_table = completed.groupby("Dest").agg(
    n_arrived=("Flights", "sum"),
    n_delayed15=("ArrDel15", "sum"),
    sum_arr_delay=("ArrDelay", "sum"),
    median_arr_delay=("ArrDelay", "median")
).reset_index().rename(columns={"Dest": "iata"})

q2_table["mean_arr_delay"] = q2_table["sum_arr_delay"] / q2_table["n_arrived"]
q2_table["share_delayed"] = (q2_table["n_delayed15"] / q2_table["n_arrived"]) * 100
q2_table = q2_table.sort_values("n_arrived", ascending=False)
q2_table[["iata", "n_arrived", "n_delayed15", "share_delayed", "mean_arr_delay", "median_arr_delay"]].to_csv("q2_hotspots.csv", index=False)