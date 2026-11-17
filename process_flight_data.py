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

# ==========================================
# Q1: Landscape (Airport Totals + Coordinates)
# ==========================================
print("Generating Q1: Landscape...")
arr_q1 = bts_full.groupby(["Dest"]).agg(n_sched_arr=("Flights", "sum")).reset_index().rename(columns={"Dest": "airport"})
dep_q1 = bts_full.groupby(["Origin"]).agg(n_sched_dep=("Flights", "sum")).reset_index().rename(columns={"Origin": "airport"})
q1_base = pd.merge(arr_q1, dep_q1, on="airport", how="outer").fillna(0)
q1_base["n_flights"] = q1_base["n_sched_arr"] + q1_base["n_sched_dep"]
q1_base["rank"] = q1_base["n_flights"].rank(ascending=False, method="min").astype(int)

q1_table = pd.merge(q1_base, t0, left_on="airport", right_on="iata", how="inner")
q1_table = q1_table[["iata", "name", "state", "lat", "lon", "n_sched_arr", "n_sched_dep", "n_flights", "rank"]]
q1_table.sort_values("rank").to_csv("q1_landscape.csv", index=False)


# ==========================================
# Q2: Hotspots (Airport Delay Summary)
# ==========================================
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

top_hotspots = q2_table[q2_table["n_arrived"] > 500].sort_values("mean_arr_delay", ascending=False).head(10)["iata"].tolist()


# ==========================================
# Q3: Airport or Airline (Carrier breakdown at airports)
# ==========================================
print("Generating Q3: Airport or Airline...")
q3_table = bts_full.groupby(["Dest", "Reporting_Airline"]).agg(
    n_arrived=("Flights", "sum"),
    n_delayed15=("ArrDel15", "sum"),
    sum_arr_delay=("ArrDelay", "sum")
).reset_index().rename(columns={"Dest": "airport", "Reporting_Airline": "airline"})

q3_table["mean_arr_delay"] = q3_table["sum_arr_delay"] / q3_table["n_arrived"]
q3_table["share_delayed"] = (q3_table["n_delayed15"] / q3_table["n_arrived"]) * 100
q3_table[["airport", "airline", "n_arrived", "n_delayed15", "mean_arr_delay", "share_delayed"]].to_csv("q3_airline_performance.csv", index=False)


# ==========================================
# Q4: Seasonality (Monthly trends)
# ==========================================
print("Generating Q4: Seasonality...")
# Airports view monthly
q4_airports = bts_full.groupby(["Dest", "Year", "Month"]).agg(
    n_arrived=("Flights", "sum"),
    n_delayed15=("ArrDel15", "sum")
).reset_index().rename(columns={"Dest": "airport"})
q4_airports["share_delayed"] = (q4_airports["n_delayed15"] / q4_airports["n_arrived"]) * 100
q4_airports.to_csv("q4_seasonality_airports.csv", index=False)

# Airlines view monthly
q4_airlines = bts_full.groupby(["Reporting_Airline", "Year", "Month"]).agg(
    n_arrived=("Flights", "sum"),
    n_delayed15=("ArrDel15", "sum")
).reset_index().rename(columns={"Reporting_Airline": "airline"})
q4_airlines["share_delayed"] = (q4_airlines["n_delayed15"] / q4_airlines["n_arrived"]) * 100
q4_airlines.to_csv("q4_seasonality_airlines.csv", index=False)


# ==========================================
# Q5: Time of Day (Hourly Profile)
# ==========================================
print("Generating Q5: Time of Day...")
q5_table = bts_full.groupby(["Dest", "Year", "Month", "arr_hour"]).agg(
    n_arrived=("Flights", "sum"),
    n_delayed15=("ArrDel15", "sum"),
    sum_arr_delay=("ArrDelay", "sum")
).reset_index().rename(columns={"Dest": "airport"})
q5_table["mean_arr_delay"] = q5_table["sum_arr_delay"] / q5_table["n_arrived"]
q5_table["share_delayed"] = (q5_table["n_delayed15"] / q5_table["n_arrived"]) * 100
q5_table.to_csv("q5_time_of_day.csv", index=False)


# ==========================================
# Q6 & Q7: Routes & Volume vs Delay
# ==========================================
print("Generating Q6 & Q7: Routes...")
q6_routes = bts_full.groupby(["Origin", "Dest"]).agg(
    n_arrived=("Flights", "sum"),
    n_delayed15=("ArrDel15", "sum"),
    sum_arr_delay=("ArrDelay", "sum")
).reset_index().rename(columns={"origin": "origin", "dest": "dest"})

q6_routes["mean_arr_delay"] = q6_routes["sum_arr_delay"] / q6_routes["n_arrived"]
q6_routes["share_delayed"] = (q6_routes["n_delayed15"] / q6_routes["n_arrived"]) * 100
q6_routes["touches_hotspot"] = q6_routes.apply(
    lambda r: "yes" if (r["Origin"] in top_hotspots or r["Dest"] in top_hotspots) else "no", axis=1
)
q6_routes.to_csv("q6_q7_routes_summary.csv", index=False)


# ==========================================
# Q8: Breakdown (Cancellations & Diversions)
# ==========================================
print("Generating Q8: Breakdowns (Cancellations/Diversions)...")
# Airport breakdown
q8_airports = bts_full.groupby("Dest").agg(
    n_sched_arr=("Flights", "sum"),
    n_cancelled=("Cancelled", "sum"),
    n_diverted=("Diverted", "sum")
).reset_index().rename(columns={"Dest": "airport"})
q8_airports["cancel_rate"] = (q8_airports["n_cancelled"] / q8_airports["n_sched_arr"]) * 100
q8_airports["divert_rate"] = (q8_airports["n_diverted"] / q8_airports["n_sched_arr"]) * 100
q8_airports.to_csv("q8_failures_airports.csv", index=False)

# Airline breakdown
q8_airlines = bts_full.groupby("Reporting_Airline").agg(
    n_sched_arr=("Flights", "sum"),
    n_cancelled=("Cancelled", "sum"),
    n_diverted=("Diverted", "sum")
).reset_index().rename(columns={"Reporting_Airline": "airline"})
q8_airlines["cancel_rate"] = (q8_airlines["n_cancelled"] / q8_airlines["n_sched_arr"]) * 100
q8_airlines["divert_rate"] = (q8_airlines["n_diverted"] / q8_airlines["n_sched_arr"]) * 100
q8_airlines.to_csv("q8_failures_airlines.csv", index=False)

# Month breakdown
q8_months = bts_full.groupby("Month").agg(
    n_sched_arr=("Flights", "sum"),
    n_cancelled=("Cancelled", "sum"),
    n_diverted=("Diverted", "sum")
).reset_index()
q8_months["cancel_rate"] = (q8_months["n_cancelled"] / q8_months["n_sched_arr"]) * 100
q8_months["divert_rate"] = (q8_months["n_diverted"] / q8_months["n_sched_arr"]) * 100
q8_months.to_csv("q8_failures_months.csv", index=False)

print("\nAll question CSV files generated successfully!")