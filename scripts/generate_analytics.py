"""
Phase 3: Business Analytics & Aggregation Pipeline for UCI Online Retail II.
Reads data/processed/retail_cleaned.csv and generates compact JSON datasets
in data/processed/ and public/dataset/ for the React dashboard, plus a local
QR code linking to the UCI dataset page.
"""

from datetime import datetime, timezone
import json
from pathlib import Path
import shutil
import numpy as np
import pandas as pd
import qrcode

CLEANED_CSV_PATH = Path("data/processed/retail_cleaned.csv")
PROCESSED_DIR = Path("data/processed")
PUBLIC_DATASET_DIR = Path("public/dataset")
UCI_URL = "https://archive.ics.uci.edu/dataset/502/online+retail+ii"

WEEKDAY_ORDER = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
]


def generate_qr_code(output_path: Path) -> None:
    """Generate a local PNG QR code for the UCI dataset URL."""
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=8,
        border=2,
    )
    qr.add_data(UCI_URL)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#0f172a", back_color="#ffffff")
    output_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(output_path)


def generate_analytics() -> None:
    if not CLEANED_CSV_PATH.exists():
        raise FileNotFoundError(
            f"Cleaned dataset not found at {CLEANED_CSV_PATH}. Run scripts/process_data.py first."
        )

    print("Loading cleaned dataset...")
    df = pd.read_csv(
        CLEANED_CSV_PATH,
        dtype={"invoice": str, "stock_code": str, "customer_id": str, "country": str},
        parse_dates=["invoice_date"],
    )
    print(f"Loaded {len(df):,} rows.")

    sales_df = df[df["invoice_type"] == "Sale"]
    cancel_df = df[df["invoice_type"] == "Cancellation"]
    adj_df = df[df["invoice_type"] == "Adjustment / Zero-Price"]
    returns_df = df[df["is_return"]]

    # 1. Overall KPIs
    gross_sales_revenue = float(sales_df["revenue"].sum())
    cancellations_abs_value = float(cancel_df["revenue"].abs().sum())
    returns_abs_value = float(returns_df["revenue"].abs().sum())
    adjustments_value = float(adj_df["revenue"].sum())

    # Net Sales Revenue = Gross Sales - Cancellations/Returns
    net_sales_revenue = gross_sales_revenue - returns_abs_value
    total_orders = int(sales_df["invoice"].nunique())
    cancelled_orders = int(cancel_df["invoice"].nunique())
    total_units_sold = int(sales_df["quantity"].sum())
    returned_units = int(returns_df["quantity"].abs().sum())
    unique_customers_sales = int(sales_df["customer_id"].dropna().nunique())
    unique_customers_all = int(df["customer_id"].dropna().nunique())
    aov = net_sales_revenue / total_orders if total_orders > 0 else 0.0
    revenue_return_rate_pct = (
        (returns_abs_value / gross_sales_revenue) * 100.0 if gross_sales_revenue > 0 else 0.0
    )
    invoice_cancellation_rate_pct = (
        (cancelled_orders / (total_orders + cancelled_orders)) * 100.0
        if (total_orders + cancelled_orders) > 0
        else 0.0
    )

    # Weekday breakdown
    weekday_agg = (
        df.groupby("day_of_week")
        .agg(
            gross_revenue=("revenue", lambda s: float(s[df.loc[s.index, "invoice_type"] == "Sale"].sum())),
            returns_value=("revenue", lambda s: float(s[df.loc[s.index, "is_return"]].abs().sum())),
            orders=("invoice", lambda s: int(s[df.loc[s.index, "invoice_type"] == "Sale"].nunique())),
            units_sold=("quantity", lambda s: int(s[df.loc[s.index, "invoice_type"] == "Sale"].sum())),
        )
        .reindex(WEEKDAY_ORDER)
        .fillna(0)
    )
    weekday_list = []
    for day, row in weekday_agg.iterrows():
        gross = float(row["gross_revenue"])
        ret = float(row["returns_value"])
        weekday_list.append(
            {
                "day": day,
                "gross_revenue": round(gross, 2),
                "returns_value": round(ret, 2),
                "net_revenue": round(gross - ret, 2),
                "orders": int(row["orders"]),
                "units_sold": int(row["units_sold"]),
            }
        )

    # Returns vs Cancellations breakdown
    non_cancel_neg_rows = int(((~df["is_cancelled"]) & (df["quantity"] < 0)).sum())
    cancel_pos_qty_rows = int((df["is_cancelled"] & (df["quantity"] > 0)).sum())

    sales_summary = {
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "date_range": {
            "min": df["invoice_date"].min().strftime("%Y-%m-%d"),
            "max": df["invoice_date"].max().strftime("%Y-%m-%d"),
        },
        "kpis": {
            "gross_sales_revenue": round(gross_sales_revenue, 2),
            "returns_cancellations_value": round(returns_abs_value, 2),
            "cancellations_value": round(cancellations_abs_value, 2),
            "adjustments_value": round(adjustments_value, 2),
            "net_sales_revenue": round(net_sales_revenue, 2),
            "total_orders": total_orders,
            "cancelled_orders": cancelled_orders,
            "total_units_sold": total_units_sold,
            "returned_units": returned_units,
            "net_units_sold": total_units_sold - returned_units,
            "unique_customers": unique_customers_sales,
            "unique_customers_all": unique_customers_all,
            "average_order_value": round(aov, 2),
            "revenue_return_rate_pct": round(revenue_return_rate_pct, 2),
            "invoice_cancellation_rate_pct": round(invoice_cancellation_rate_pct, 2),
        },
        "kpi_definitions": {
            "gross_sales_revenue": "Sum of Quantity * Price for valid Sale rows (non-cancelled, Quantity > 0, Price > 0).",
            "returns_cancellations_value": "Absolute sum of Quantity * Price for return/credit rows (cancelled invoices with Quantity < 0, or non-cancelled Quantity < 0 with Price > 0).",
            "net_sales_revenue": "Gross Sales Revenue minus Returns & Cancellations Value.",
            "total_orders": "Count of distinct Invoice numbers among valid Sale transactions.",
            "total_units_sold": "Sum of Quantity across valid Sale transactions.",
            "unique_customers": "Count of distinct non-null Customer IDs among valid Sale transactions.",
            "average_order_value": "Net Sales Revenue divided by Total Orders.",
            "revenue_return_rate_pct": "(Returns & Cancellations Value / Gross Sales Revenue) * 100.",
            "invoice_cancellation_rate_pct": "(Cancelled Invoices / (Total Orders + Cancelled Invoices)) * 100.",
        },
        "weekday_sales": weekday_list,
        "returns_breakdown": {
            "cancelled_invoices_count": cancelled_orders,
            "cancelled_rows_count": int(len(cancel_df)),
            "return_rows_count": int(len(returns_df)),
            "non_cancelled_negative_qty_zero_price_rows": non_cancel_neg_rows,
            "cancelled_positive_qty_rows": cancel_pos_qty_rows,
            "cancellations_revenue_impact": round(cancellations_abs_value, 2),
            "returns_revenue_impact": round(returns_abs_value, 2),
        },
    }

    # 2. Monthly Sales
    df["is_sale_flag"] = df["invoice_type"] == "Sale"
    df["sale_revenue"] = np.where(df["is_sale_flag"], df["revenue"], 0.0)
    df["return_revenue"] = np.where(df["is_return"], df["revenue"].abs(), 0.0)
    df["sale_units"] = np.where(df["is_sale_flag"], df["quantity"], 0)
    df["return_units"] = np.where(df["is_return"], df["quantity"].abs(), 0)

    monthly_grp = (
        df.groupby(["month_year", "year", "month"], as_index=False)
        .agg(
            gross_revenue=("sale_revenue", "sum"),
            returns_value=("return_revenue", "sum"),
            units_sold=("sale_units", "sum"),
            returned_units=("return_units", "sum"),
            orders=("invoice", lambda s: int(s[df.loc[s.index, "is_sale_flag"]].nunique())),
            cancelled_orders=("invoice", lambda s: int(s[df.loc[s.index, "is_cancelled"]].nunique())),
            unique_customers=("customer_id", lambda s: int(s[df.loc[s.index, "is_sale_flag"]].dropna().nunique())),
        )
        .sort_values("month_year")
    )
    monthly_grp["net_revenue"] = monthly_grp["gross_revenue"] - monthly_grp["returns_value"]
    monthly_grp["mom_growth_pct"] = monthly_grp["net_revenue"].pct_change() * 100.0

    monthly_sales = []
    for _, r in monthly_grp.iterrows():
        monthly_sales.append(
            {
                "month_year": r["month_year"],
                "year": int(r["year"]),
                "month": int(r["month"]),
                "gross_revenue": round(float(r["gross_revenue"]), 2),
                "returns_value": round(float(r["returns_value"]), 2),
                "net_revenue": round(float(r["net_revenue"]), 2),
                "orders": int(r["orders"]),
                "cancelled_orders": int(r["cancelled_orders"]),
                "units_sold": int(r["units_sold"]),
                "returned_units": int(r["returned_units"]),
                "unique_customers": int(r["unique_customers"]),
                "mom_growth_pct": round(float(r["mom_growth_pct"]), 2)
                if pd.notna(r["mom_growth_pct"])
                else None,
            }
        )

    # 3. Country Sales
    country_grp = (
        df.groupby("country", as_index=False)
        .agg(
            gross_revenue=("sale_revenue", "sum"),
            returns_value=("return_revenue", "sum"),
            units_sold=("sale_units", "sum"),
            orders=("invoice", lambda s: int(s[df.loc[s.index, "is_sale_flag"]].nunique())),
            cancelled_orders=("invoice", lambda s: int(s[df.loc[s.index, "is_cancelled"]].nunique())),
            unique_customers=("customer_id", lambda s: int(s[df.loc[s.index, "is_sale_flag"]].dropna().nunique())),
        )
    )
    country_grp["net_revenue"] = country_grp["gross_revenue"] - country_grp["returns_value"]
    country_grp = country_grp.sort_values("net_revenue", ascending=False)

    country_sales = [
        {
            "country": r["country"],
            "gross_revenue": round(float(r["gross_revenue"]), 2),
            "returns_value": round(float(r["returns_value"]), 2),
            "net_revenue": round(float(r["net_revenue"]), 2),
            "orders": int(r["orders"]),
            "cancelled_orders": int(r["cancelled_orders"]),
            "units_sold": int(r["units_sold"]),
            "unique_customers": int(r["unique_customers"]),
            "share_of_net_revenue_pct": round(
                (float(r["net_revenue"]) / net_sales_revenue) * 100.0, 2
            )
            if net_sales_revenue > 0
            else 0.0,
        }
        for _, r in country_grp.iterrows()
    ]

    # 4. Product Sales (top 200 by net revenue)
    # Pick canonical description per stock_code (most frequent non-null description)
    desc_lookup = (
        df.dropna(subset=["description"])
        .groupby("stock_code")["description"]
        .agg(lambda s: s.value_counts().index[0])
        .to_dict()
    )

    prod_grp = (
        df.groupby("stock_code", as_index=False)
        .agg(
            gross_revenue=("sale_revenue", "sum"),
            returns_value=("return_revenue", "sum"),
            units_sold=("sale_units", "sum"),
            returned_units=("return_units", "sum"),
            orders=("invoice", lambda s: int(s[df.loc[s.index, "is_sale_flag"]].nunique())),
        )
    )
    prod_grp["net_revenue"] = prod_grp["gross_revenue"] - prod_grp["returns_value"]
    prod_grp = prod_grp.sort_values("net_revenue", ascending=False).head(200)

    product_sales = [
        {
            "stock_code": r["stock_code"],
            "description": desc_lookup.get(r["stock_code"], f"Unknown ({r['stock_code']})"),
            "gross_revenue": round(float(r["gross_revenue"]), 2),
            "returns_value": round(float(r["returns_value"]), 2),
            "net_revenue": round(float(r["net_revenue"]), 2),
            "units_sold": int(r["units_sold"]),
            "returned_units": int(r["returned_units"]),
            "orders": int(r["orders"]),
        }
        for _, r in prod_grp.iterrows()
    ]
    top_100_codes = [p["stock_code"] for p in product_sales[:100]]

    # 5. Customer Summary (excluding anonymous rows)
    cust_df = df.dropna(subset=["customer_id"]).copy()
    cust_grp = (
        cust_df.groupby("customer_id", as_index=False)
        .agg(
            country=("country", "first"),
            gross_revenue=("sale_revenue", "sum"),
            returns_value=("return_revenue", "sum"),
            orders=("invoice", lambda s: int(s[cust_df.loc[s.index, "is_sale_flag"]].nunique())),
            units_sold=("sale_units", "sum"),
            last_purchase=("invoice_date", "max"),
        )
    )
    cust_grp["net_revenue"] = cust_grp["gross_revenue"] - cust_grp["returns_value"]
    cust_grp = cust_grp.sort_values("net_revenue", ascending=False)

    # Spend distribution buckets
    bins = [-np.inf, 0, 250, 1000, 5000, 20000, np.inf]
    labels = ["<= £0 (Net Return)", "£1 - £250", "£251 - £1,000", "£1,001 - £5,000", "£5,001 - £20,000", "> £20,000"]
    cust_grp["bucket"] = pd.cut(cust_grp["net_revenue"], bins=bins, labels=labels)
    bucket_counts = cust_grp["bucket"].value_counts().reindex(labels, fill_value=0)
    bucket_revenue = cust_grp.groupby("bucket", observed=False)["net_revenue"].sum().reindex(labels, fill_value=0)

    customer_summary = {
        "total_identified_customers": int(len(cust_grp)),
        "anonymous_transactions_excluded": int(df["customer_id"].isna().sum()),
        "anonymous_gross_revenue": round(
            float(sales_df[sales_df["customer_id"].isna()]["revenue"].sum()), 2
        ),
        "spend_distribution": [
            {
                "bucket": lbl,
                "customer_count": int(bucket_counts[lbl]),
                "total_net_revenue": round(float(bucket_revenue[lbl]), 2),
            }
            for lbl in labels
        ],
        "top_customers": [
            {
                "customer_id": r["customer_id"],
                "country": r["country"],
                "gross_revenue": round(float(r["gross_revenue"]), 2),
                "returns_value": round(float(r["returns_value"]), 2),
                "net_revenue": round(float(r["net_revenue"]), 2),
                "orders": int(r["orders"]),
                "units_sold": int(r["units_sold"]),
                "last_purchase": r["last_purchase"].strftime("%Y-%m-%d"),
            }
            for _, r in cust_grp.head(100).iterrows()
        ],
    }

    # 5b. Monthly Repeat-Purchase Activity & Weekday Customer Activity (identified sales customers only)
    sale_cust_df = sales_df.dropna(subset=["customer_id"]).copy()
    repeat_orders_cust_count = int((cust_grp["orders"] >= 2).sum())
    sales_cust_total = int(sale_cust_df["customer_id"].nunique())

    seen_customers: set[str] = set()
    monthly_retention_rows = []
    for m_year in sorted(df["month_year"].unique()):
        m_custs = set(sale_cust_df.loc[sale_cust_df["month_year"] == m_year, "customer_id"].unique())
        active_cnt = len(m_custs)
        returning_cnt = len(m_custs & seen_customers)
        new_cnt = active_cnt - returning_cnt
        repeat_pct = round((returning_cnt / active_cnt) * 100.0, 2) if active_cnt > 0 else 0.0
        monthly_retention_rows.append(
            {
                "month_year": m_year,
                "active_customers": active_cnt,
                "returning_customers": returning_cnt,
                "new_customers": new_cnt,
                "repeat_rate_pct": repeat_pct,
            }
        )
        seen_customers.update(m_custs)

    weekday_cust_series = [
        {
            "day": day,
            "unique_customers": int(
                sale_cust_df.loc[sale_cust_df["day_of_week"] == day, "customer_id"].nunique()
            ),
        }
        for day in WEEKDAY_ORDER
    ]

    monthly_retention = {
        "definition": (
            "Monthly Repeat Activity: percentage of active identified sales customers in a given "
            "month who also completed at least one valid sale in an earlier month of the dataset "
            "(2009-12 is baseline 0.0% as no prior history exists in the workbook)."
        ),
        "overall_repeat_customers": repeat_orders_cust_count,
        "overall_sales_customers": sales_cust_total,
        "overall_repeat_rate_pct": round((repeat_orders_cust_count / sales_cust_total) * 100.0, 2)
        if sales_cust_total > 0
        else 0.0,
        "monthly": monthly_retention_rows,
        "weekday_customers": weekday_cust_series,
    }

    # 5c. Weekly & Daily Sales Cubes for Granularity Switcher (filterable by date, country, invoice_type)
    df["date_str"] = df["invoice_date"].dt.strftime("%Y-%m-%d")
    df["week_start"] = (df["invoice_date"] - pd.to_timedelta(df["invoice_date"].dt.day_of_week, unit="D")).dt.strftime("%Y-%m-%d")

    weekly_cube_df = (
        df.groupby(["week_start", "month_year", "country", "invoice_type"], as_index=False)
        .agg(
            gross_revenue=("sale_revenue", "sum"),
            return_value=("return_revenue", "sum"),
            orders=("invoice", lambda s: int(s[df.loc[s.index, "is_sale_flag"]].nunique())),
        )
        .sort_values("week_start")
    )
    weekly_cube_df["gross_revenue"] = weekly_cube_df["gross_revenue"].round(2)
    weekly_cube_df["return_value"] = weekly_cube_df["return_value"].round(2)
    weekly_sales = weekly_cube_df.rename(columns={"week_start": "period"}).to_dict(orient="records")

    daily_cube_df = (
        df.groupby(["date_str", "month_year", "country", "invoice_type"], as_index=False)
        .agg(
            gross_revenue=("sale_revenue", "sum"),
            return_value=("return_revenue", "sum"),
            orders=("invoice", lambda s: int(s[df.loc[s.index, "is_sale_flag"]].nunique())),
        )
        .sort_values("date_str")
    )
    daily_cube_df["gross_revenue"] = daily_cube_df["gross_revenue"].round(2)
    daily_cube_df["return_value"] = daily_cube_df["return_value"].round(2)
    daily_sales = daily_cube_df.rename(columns={"date_str": "period"}).to_dict(orient="records")

    # 5d. Customer Cube (identified customers by month_year, country, customer_id, invoice_type)
    print("Building customer cubes...")
    cust_cube_df = (
        cust_df.groupby(["month_year", "country", "customer_id", "invoice_type"], as_index=False)
        .agg(
            gross_revenue=("sale_revenue", "sum"),
            return_value=("return_revenue", "sum"),
            orders=("invoice", lambda s: int(s[cust_df.loc[s.index, "is_sale_flag"]].nunique())),
        )
    )
    cust_cube_df["gross_revenue"] = cust_cube_df["gross_revenue"].round(2)
    cust_cube_df["return_value"] = cust_cube_df["return_value"].round(2)
    customer_cube = cust_cube_df.to_dict(orient="records")

    # 6. Cross-Filter Cubes for interactive filtering & Pivot Table
    # Cube A: (month_year, year, month, day_of_week, country, invoice_type)
    print("Building interactive filter cube...")
    cube_a = (
        df.groupby(["month_year", "year", "month", "day_of_week", "country", "invoice_type"], as_index=False)
        .agg(
            revenue=("revenue", "sum"),
            return_value=("return_revenue", "sum"),
            quantity=("quantity", "sum"),
            row_count=("invoice", "count"),
            invoice_count=("invoice", "nunique"),
        )
    )
    cube_a["revenue"] = cube_a["revenue"].round(2)
    cube_a["return_value"] = cube_a["return_value"].round(2)
    filter_cube = cube_a.to_dict(orient="records")

    # Cube B: Top 100 products by (month_year, country, stock_code, invoice_type)
    top_prod_df = df[df["stock_code"].isin(top_100_codes)]
    cube_b = (
        top_prod_df.groupby(["month_year", "year", "month", "country", "stock_code", "invoice_type"], as_index=False)
        .agg(
            revenue=("revenue", "sum"),
            return_value=("return_revenue", "sum"),
            quantity=("quantity", "sum"),
            row_count=("invoice", "count"),
            invoice_count=("invoice", "nunique"),
        )
    )
    cube_b["revenue"] = cube_b["revenue"].round(2)
    cube_b["return_value"] = cube_b["return_value"].round(2)
    product_cube = cube_b.to_dict(orient="records")

    # Cube C: Top 100 products customer activity (month_year, country, stock_code, customer_id, invoice_type)
    top_prod_cust_df = top_prod_df.dropna(subset=["customer_id"])
    cube_c = (
        top_prod_cust_df.groupby(["month_year", "country", "stock_code", "customer_id", "invoice_type"], as_index=False)
        .agg(
            gross_revenue=("sale_revenue", "sum"),
            return_value=("return_revenue", "sum"),
            orders=("invoice", lambda s: int(s[top_prod_cust_df.loc[s.index, "is_sale_flag"]].nunique())),
        )
    )
    cube_c["gross_revenue"] = cube_c["gross_revenue"].round(2)
    cube_c["return_value"] = cube_c["return_value"].round(2)
    product_customer_cube = cube_c.to_dict(orient="records")

    # 7. Detailed Transactions Sample (most recent 5,000 transactions for TanStack Table)
    recent_df = df.tail(5000).iloc[::-1].copy()
    transactions_sample = [
        {
            "invoice": r["invoice"],
            "stock_code": r["stock_code"],
            "description": r["description_display"],
            "quantity": int(r["quantity"]),
            "price": round(float(r["price"]), 2),
            "revenue": round(float(r["revenue"]), 2),
            "invoice_date": r["invoice_date"].strftime("%Y-%m-%d %H:%M"),
            "month_year": r["month_year"],
            "customer_id": r["customer_id"] if pd.notna(r["customer_id"]) else "Anonymous",
            "country": r["country"],
            "invoice_type": r["invoice_type"],
        }
        for _, r in recent_df.iterrows()
    ]

    # Write all outputs to data/processed/ and public/dataset/
    outputs = {
        "sales_summary.json": sales_summary,
        "monthly_sales.json": monthly_sales,
        "country_sales.json": country_sales,
        "product_sales.json": product_sales,
        "customer_summary.json": customer_summary,
        "monthly_retention.json": monthly_retention,
        "weekly_sales.json": weekly_sales,
        "daily_sales.json": daily_sales,
        "customer_cube.json": customer_cube,
        "product_customer_cube.json": product_customer_cube,
        "filter_cube.json": filter_cube,
        "product_cube.json": product_cube,
        "transactions_sample.json": transactions_sample,
    }

    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    PUBLIC_DATASET_DIR.mkdir(parents=True, exist_ok=True)

    for filename, payload in outputs.items():
        proc_file = PROCESSED_DIR / filename
        pub_file = PUBLIC_DATASET_DIR / filename
        with open(proc_file, "w", encoding="utf-8") as f:
            json.dump(payload, f)
        shutil.copy2(proc_file, pub_file)
        size_kb = proc_file.stat().st_size / 1024
        print(f"  Wrote {filename} ({size_kb:.1f} KB)")

    # Copy data_quality_report.json to public/dataset/
    shutil.copy2(PROCESSED_DIR / "data_quality_report.json", PUBLIC_DATASET_DIR / "data_quality_report.json")

    # Generate QR code locally
    generate_qr_code(PUBLIC_DATASET_DIR / "uci_qr.png")
    print(f"  Generated local QR code at {PUBLIC_DATASET_DIR / 'uci_qr.png'}")
    print("\nAnalytics generation complete.")


if __name__ == "__main__":
    generate_analytics()
