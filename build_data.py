#!/usr/bin/env python3
"""
build_data.py  -  Team 6 "The Visual Suspects"
Builds the processed flight tables used by the Observable notebook for Q5-Q8.

Scope : domestic flights, BTS reporting carriers, Jan 2023 - Dec 2025,
        top-50 airports by scheduled arrivals + departures (fixed once).
Output: T0 airports, T1 airport-month, T1p airport-period (medians),
        T2 airport-airline-month, T3 airport-month-hour, T4 route-month,
        plus top50.csv. All CSVs are written to --out.

Usage
  # 1) (optional) download the 36 monthly BTS zips + airports.csv
  python build_data.py --download --raw data/raw --airports data/airports.csv
  # 2) build the tables
  python build_data.py --raw data/raw --airports data/airports.csv \
         --carriers data/L_UNIQUE_CARRIERS.csv --out data/processed

Sources (also list these in your README)
  BTS TranStats table "On-Time: Reporting Carrier On-Time Performance (1987-present)"
     https://www.transtats.bts.gov/DL_SelectFields.aspx?gnoyr_VQ=FGJ&QO_fu146_anzr=b0-gvzr
  OurAirports airports.csv  https://ourairports.com/data/
  BTS carrier lookup (L_UNIQUE_CARRIERS) is linked from the same TranStats download page.

Requires: pandas, numpy
"""
import argparse
import glob
import os
import sys
import urllib.request
import zipfile

import numpy as np
import pandas as pd

YEARS = (2023, 2024, 2025)
TOP_N = 50
BASE_COLS = ["Year", "Month", "Origin", "Dest", "CRSArrTime", "ArrDelay", "ArrDel15",
             "Cancelled", "Diverted", "CarrierDelay", "WeatherDelay", "NASDelay",
             "SecurityDelay", "LateAircraftDelay"]
AIRLINE_PREF = ["Reporting_Airline", "IATA_CODE_Reporting_Airline", "Carrier", "UniqueCarrier"]
CAUSES = {"CarrierDelay": "min_carrier", "WeatherDelay": "min_weather", "NASDelay": "min_nas",
          "SecurityDelay": "min_security", "LateAircraftDelay": "min_late_aircraft"}

# Fallback names if --carriers is not supplied (BTS lookup is preferred).
CARRIER_FALLBACK = {
    "9E": "Endeavor Air", "AA": "American Airlines", "AS": "Alaska Airlines", "B6": "JetBlue Airways",
    "DL": "Delta Air Lines", "F9": "Frontier Airlines", "G4": "Allegiant Air", "G7": "GoJet Airlines",
    "HA": "Hawaiian Airlines", "MQ": "Envoy Air", "NK": "Spirit Airlines", "OH": "PSA Airlines",
    "OO": "SkyWest Airlines", "QX": "Horizon Air", "UA": "United Air Lines", "WN": "Southwest Airlines",
    "YV": "Mesa Airlines", "YX": "Republic Airline", "C5": "CommuteAir", "ZW": "Air Wisconsin",
}
# Hand fixes for the OurAirports join, e.g. {"XXX": (lat, lon, "Name", "City", "ST")}
MANUAL_AIRPORTS = {}


# ----------------------------------------------------------------------------- IO
def _open(path):
    if path.lower().endswith(".zip"):
        z = zipfile.ZipFile(path)
        name = next(n for n in z.namelist() if n.lower().endswith(".csv"))
        return z.open(name)
    return open(path, "rb")


def read_bts(path, cols, airline=False):
    with _open(path) as f:
        header = [c.strip() for c in pd.read_csv(f, nrows=0).columns]
    air = next((c for c in AIRLINE_PREF if c in header), None)
    use = [c for c in cols if c in header]
    missing = set(cols) - set(use)
    if missing - {"CarrierDelay", "WeatherDelay", "NASDelay", "SecurityDelay", "LateAircraftDelay"}:
        sys.exit(f"{path}: missing required columns {sorted(missing)}")
    if airline:
        if not air:
            sys.exit(f"{path}: no reporting-airline column found")
        use.append(air)
    with _open(path) as f:
        df = pd.read_csv(f, usecols=use, low_memory=False)
    if airline:
        df = df.rename(columns={air: "airline"})
    for c in CAUSES:  # cause columns may be absent in some extracts
        if c not in df:
            df[c] = 0.0
    return df


def download(raw_dir, airports_path):
    os.makedirs(raw_dir, exist_ok=True)
    pat = ("https://transtats.bts.gov/PREZIP/"
           "On_Time_Reporting_Carrier_On_Time_Performance_1987_present_{y}_{m}.zip")
    for y in YEARS:
        for m in range(1, 13):
            dest = os.path.join(raw_dir, f"bts_{y}_{m:02d}.zip")
            if os.path.exists(dest):
                continue
            print("downloading", y, m, flush=True)
            urllib.request.urlretrieve(pat.format(y=y, m=m), dest)
    if not os.path.exists(airports_path):
        os.makedirs(os.path.dirname(airports_path) or ".", exist_ok=True)
        urllib.request.urlretrieve(
            "https://davidmegginson.github.io/ourairports-data/airports.csv", airports_path)


# ----------------------------------------------------------------------------- steps
def find_top50(files):
    """Pass 1: count every airport code over Origin + Dest (36 months), keep the 50 largest."""
    counts = pd.Series(dtype="float64")
    for f in files:
        df = read_bts(f, ["Year", "Origin", "Dest"])
        df = df[df.Year.isin(YEARS)]
        counts = counts.add(df.Origin.value_counts(), fill_value=0).add(df.Dest.value_counts(), fill_value=0)
    counts = counts.sort_values(ascending=False)
    return counts.head(TOP_N).index.tolist(), counts


def prep(df):
    """Flight-level derived columns."""
    df = df[df.Year.isin(YEARS)].copy()
    df["Cancelled"] = df.Cancelled.fillna(0).astype(int)
    df["Diverted"] = df.Diverted.fillna(0).astype(int)
    # arrived = not cancelled, not diverted, and has an arrival delay value
    df["arrived"] = ((df.Cancelled == 0) & (df.Diverted == 0) & df.ArrDelay.notna()).astype(int)
    df["arr_delay"] = df.ArrDelay.where(df.arrived == 1)
    df["delayed15"] = ((df.arrived == 1) & (df.ArrDel15 == 1)).astype(int)   # BTS: >= 15 min
    df["delayed30"] = ((df.arrived == 1) & (df.ArrDelay >= 30)).astype(int)
    df["arr_hour"] = (df.CRSArrTime // 100) % 24                                # 2400 -> 0
    for c in CAUSES:
        df[c] = df[c].fillna(0)
    return df


def agg(d, keys):
    return d.groupby(keys, observed=True).agg(
        n_sched_arr=("arrived", "size"), n_arrived=("arrived", "sum"),
        n_delayed15=("delayed15", "sum"), n_delayed30=("delayed30", "sum"),
        sum_arr_delay=("arr_delay", "sum"), n_cancelled=("Cancelled", "sum"),
        n_diverted=("Diverted", "sum"),
        min_carrier=("CarrierDelay", "sum"), min_weather=("WeatherDelay", "sum"),
        min_nas=("NASDelay", "sum"), min_security=("SecurityDelay", "sum"),
        min_late_aircraft=("LateAircraftDelay", "sum"))


def combine(parts, names):
    out = pd.concat(parts).groupby(level=list(range(len(names)))).sum()
    out.index.names = names
    return out


def wmedian(vals, cnts):
    """Exact median from a histogram of integer delays."""
    o = np.argsort(vals)
    v, c = vals[o], cnts[o]
    cum = np.cumsum(c)
    n = cum[-1]
    lo = v[np.searchsorted(cum, (n + 1) // 2)]
    hi = v[np.searchsorted(cum, n // 2 + 1)]
    return (lo + hi) / 2.0


def hist_medians(H, keys):
    rows = []
    for k, g in H.groupby(keys):
        k = k if isinstance(k, tuple) else (k,)
        rows.append((*k, wmedian(g.arr_delay.values.astype(float), g["count"].values)))
    return pd.DataFrame(rows, columns=[*keys, "median_arr_delay"])


def build_t0(top50, counts, airports_csv):
    a = pd.read_csv(airports_csv)
    a = a[a.iso_country.isin(["US", "PR", "GU", "VI"]) & a.iata_code.notna()
          & a["type"].isin(["large_airport", "medium_airport"]) & a.iata_code.isin(top50)].copy()
    dup = a.iata_code[a.iata_code.duplicated(keep=False)].unique()
    if len(dup):
        print("NOTE: duplicate IATA rows in OurAirports, keeping the large_airport row:", list(dup))
    a["pref"] = a["type"].map({"large_airport": 0, "medium_airport": 1})
    a = a.sort_values("pref").drop_duplicates("iata_code")
    t0 = pd.DataFrame({"iata": a.iata_code, "name": a["name"], "city": a.municipality,
                       "state": a.iso_region.str.split("-").str[-1],
                       "lat": a.latitude_deg, "lon": a.longitude_deg})
    for code, (lat, lon, nm, city, st) in MANUAL_AIRPORTS.items():
        t0 = pd.concat([t0[t0.iata != code],
                        pd.DataFrame([dict(iata=code, name=nm, city=city, state=st, lat=lat, lon=lon)])])
    missing = sorted(set(top50) - set(t0.iata))
    if missing:
        sys.exit(f"No coordinate match for {missing}. Add them to MANUAL_AIRPORTS and re-run.")
    t0["n_flights_all_years"] = t0.iata.map(counts).astype(int)
    return t0.sort_values("n_flights_all_years", ascending=False).reset_index(drop=True)


def load_carriers(path):
    names = dict(CARRIER_FALLBACK)
    if path and os.path.exists(path):
        c = pd.read_csv(path)
        names.update(dict(zip(c.iloc[:, 0].astype(str), c.iloc[:, 1].astype(str))))
    return names


# ----------------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", default="data/raw", help="folder with the 36 monthly BTS .csv/.zip files")
    ap.add_argument("--airports", default="data/airports.csv")
    ap.add_argument("--carriers", default="data/L_UNIQUE_CARRIERS.csv")
    ap.add_argument("--out", default="data/processed")
    ap.add_argument("--download", action="store_true", help="download BTS zips + OurAirports first")
    args = ap.parse_args()

    if args.download:
        download(args.raw, args.airports)
    files = sorted(glob.glob(os.path.join(args.raw, "*.csv")) + glob.glob(os.path.join(args.raw, "*.zip")))
    if not files:
        sys.exit(f"No BTS files found in {args.raw}")
    os.makedirs(args.out, exist_ok=True)

    print("Pass 1: top-50 airports ...")
    top50, counts = find_top50(files)
    top = set(top50)

    print("Pass 2: aggregating", len(files), "files ...")
    t1, dep, t2, t3, t4, hist = [], [], [], [], [], []
    months_seen = set()
    for f in files:
        df = prep(read_bts(f, BASE_COLS, airline=True))
        months_seen |= set(zip(df.Year, df.Month))
        arr = df[df.Dest.isin(top)]
        t1.append(agg(arr, ["Dest", "Year", "Month"]))
        dep.append(df[df.Origin.isin(top)].groupby(["Origin", "Year", "Month"]).size().rename("n_sched_dep"))
        t2.append(agg(arr, ["Dest", "airline", "Year", "Month"]))
        t3.append(agg(arr[arr.arrived == 1], ["Dest", "Year", "Month", "arr_hour"])
                  [["n_arrived", "n_delayed15", "sum_arr_delay"]])
        both = arr[arr.Origin.isin(top)]
        t4.append(agg(both, ["Origin", "Dest", "Year", "Month"])
                  [["n_sched_arr", "n_arrived", "n_delayed15", "sum_arr_delay", "n_cancelled", "n_diverted"]])
        hist.append(arr[arr.arrived == 1].groupby(["Dest", "Year", "Month", "arr_delay"]).size().rename("count"))
        print("  ", os.path.basename(f), len(df), "rows")

    expected = {(y, m) for y in YEARS for m in range(1, 13)}
    if expected - months_seen:
        print("WARNING: months with no data:", sorted(expected - months_seen))

    # --- T1 airport x year x month, joined to a full grid so gaps are explicit
    t1 = combine(t1, ["airport", "year", "month"])
    dep = pd.concat(dep).groupby(level=[0, 1, 2]).sum()
    dep.index.names = ["airport", "year", "month"]
    t1["n_sched_dep"] = dep
    grid = pd.MultiIndex.from_product([top50, YEARS, range(1, 13)], names=["airport", "year", "month"])
    t1 = t1.reindex(grid)
    t1["missing"] = t1.n_sched_arr.isna().astype(int)
    t1 = t1.fillna(0)

    H = pd.concat(hist).groupby(level=[0, 1, 2, 3]).sum().reset_index()
    H.columns = ["airport", "year", "month", "arr_delay", "count"]
    med_m = hist_medians(H, ["airport", "year", "month"])
    t1 = t1.reset_index().merge(med_m, on=["airport", "year", "month"], how="left")
    cols = ["airport", "year", "month", "n_sched_arr", "n_sched_dep", "n_arrived", "n_delayed15",
            "n_delayed30", "sum_arr_delay", "n_cancelled", "n_diverted", "min_carrier", "min_weather",
            "min_nas", "min_security", "min_late_aircraft", "median_arr_delay", "missing"]
    t1 = t1[cols]

    # --- T1p airport x period medians (exact, from the delay histogram). NaN = not computed.
    H_all = H.groupby(["airport", "arr_delay"], as_index=False)["count"].sum()
    p_all = hist_medians(H_all, ["airport"]).assign(period="all")
    H_y = H.groupby(["airport", "year", "arr_delay"], as_index=False)["count"].sum()
    p_y = hist_medians(H_y, ["airport", "year"]).assign(period=lambda d: d.year.astype(int).astype(str)).drop(columns="year")
    t1p = pd.concat([p_all, p_y])[["airport", "period", "median_arr_delay"]]

    # --- T2 airport x airline x year x month
    t2 = combine(t2, ["airport", "airline", "year", "month"]).reset_index()
    names = load_carriers(args.carriers)
    t2["airline_name"] = t2.airline.map(names).fillna(t2.airline)
    # --- T3 airport x year x month x scheduled arrival hour
    t3 = combine(t3, ["airport", "year", "month", "arr_hour"]).reset_index()
    t3["arr_hour"] = t3.arr_hour.astype(int)
    # --- T4 route (both endpoints in top 50) x year x month
    t4 = combine(t4, ["origin", "dest", "year", "month"]).reset_index()
    t4 = t4.rename(columns={"n_sched_arr": "n_sched"})
    # --- T0 airports
    t0 = build_t0(top50, counts, args.airports)

    # --- integers where counts, write
    for df in (t1, t2, t3, t4):
        for c in df.columns:
            if c.startswith("n_") or c.startswith("min_") or c in ("year", "month"):
                df[c] = df[c].round().astype(int)
        for c in df.columns:
            if c.startswith("sum_") or c.startswith("median_"):
                df[c] = df[c].round(1)
    out = {"T0_airports": t0, "T1_airport_month": t1, "T1p_airport_period": t1p,
           "T2_airport_airline_month": t2, "T3_airport_month_hour": t3, "T4_route_month": t4,
           "top50": pd.DataFrame({"rank": range(1, len(top50) + 1), "iata": top50,
                                  "n_flights_all_years": [int(counts[a]) for a in top50]})}
    for name, df in out.items():
        df.to_csv(os.path.join(args.out, name + ".csv"), index=False)
        print(f"wrote {name}.csv  {len(df):>7,} rows")

    # --- threshold audit (what survives the reliability rules)
    air = t2.groupby(["airport", "airline"]).n_arrived.sum()
    rte = t4.groupby(["origin", "dest"]).n_arrived.sum()
    hr = t3.groupby(["airport", "year", "month", "arr_hour"]).n_arrived.sum()
    print("\nAudit: airport-airline pairs >= 1000 arrivals:", int((air >= 1000).sum()), "of", len(air))
    print("Audit: routes >= 1000 flights:", int((rte >= 1000).sum()), "of", len(rte))
    print("Audit: airport-month-hour cells >= 30 arrivals:", int((hr >= 30).sum()), "of", len(hr))
    print("Medians are exact (from delay histograms); NaN means not computed for that key.")


if __name__ == "__main__":
    main()
