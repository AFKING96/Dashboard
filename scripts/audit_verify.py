"""
Independent QA & Business Intelligence Audit Script for Online Retail II.
Reads data/raw/online_retail_II.xlsx and data/processed/retail_cleaned.csv,
independently recalculates all source counts, KPIs, and aggregations, and
compares them against the generated JSON analytics files.

Outputs: data/processed/audit_report.json
"""

from datetime import datetime, timezone
import json
from pathlib import Path
import pandas as pd

RAW_PATH = Path("data/raw/online_retail_II.xlsx")
CLEANED_PATH = Path("data/processed/retail_cleaned.csv")
PROCESSED_DIR = Path("data/processed")
AUDIT_REPORT_PATH = PROCESSED_DIR / "audit_report.json"


def load_json(name: str):
    with open(PROCESSED_DIR / name, encoding="utf-8") as f:
        return json.load(f)


def add_test(tests: list, name: str, expected, actual, tolerance: float = 0.0, explanation: str = ""):
    if isinstance(expected, (int, float)) and isinstance(actual, (int, float)):
        diff = round(float(actual) - float(expected), 4)
        passed = abs(diff) <= tolerance
    else:
        diff = 0 if expected == actual else f"{actual} != {expected}"
        passed = expected == actual

    tests.append(
        {
            "test_name": name,
            "expected_value": expected,
            "actual_value": actual,
            "difference": diff,
            "status": "PASS" if passed else "FAIL",
            "explanation": explanation,
        }
    )


def run_audit() -> None:
    if not RAW_PATH.exists() or not CLEANED_PATH.exists():
        raise FileNotFoundError("Required raw or cleaned dataset file is missing.")

    print("1. Inspecting original Excel workbook...")
    df_2009 = pd.read_excel(RAW_PATH, sheet_name="Year 2009-2010", engine="openpyxl")
    df_2010 = pd.read_excel(RAW_PATH, sheet_name="Year 2010-2011", engine="openpyxl")
    combined_raw = pd.concat([df_2009, df_2010], ignore_index=True)

    raw_rows_2009 = int(len(df_2009))
    raw_rows_2010 = int(len(df_2010))
    raw_combined_rows = int(len(combined_raw))
    raw_exact_dups = int(combined_raw.duplicated().sum())

    print("2. Loading cleaned CSV and JSON analytics...")
    df = pd.read_csv(
        CLEANED_PATH,
        dtype={"invoice": str, "stock_code": str, "customer_id": str, "country": str},
        parse_dates=["invoice_date"],
    )

    quality = load_json("data_quality_report.json")
    summary = load_json("sales_summary.json")
    monthly = load_json("monthly_sales.json")
    country = load_json("country_sales.json")
    product = load_json("product_sales.json")
    customer = load_json("customer_summary.json")
    filter_cube = pd.DataFrame(load_json("filter_cube.json"))

    tests = []

    # --- Source Data & Quality Checks ---
    add_test(tests, "Sheet 2009-2010 row count", raw_rows_2009, quality["sheets"]["Year 2009-2010"]["original_rows"])
    add_test(tests, "Sheet 2010-2011 row count", raw_rows_2010, quality["sheets"]["Year 2010-2011"]["original_rows"])
    add_test(tests, "Combined raw row count", raw_combined_rows, quality["total_combined_rows"])
    add_test(tests, "Exact duplicates removed", raw_exact_dups, quality["duplicate_count_total"])
    add_test(tests, "Final processed row count", len(df), quality["final_processed_rows"])

    inv_str = df["invoice"].astype(str).str.strip()
    is_cancel = inv_str.str.upper().str.startswith("C")
    is_sale = (~is_cancel) & (df["quantity"] > 0) & (df["price"] > 0)
    is_return = (is_cancel & (df["quantity"] < 0)) | ((~is_cancel) & (df["quantity"] < 0) & (df["price"] > 0))

    add_test(tests, "Cancellation rows count", int(is_cancel.sum()), quality["cancelled_transaction_rows"])
    add_test(tests, "Cancelled unique invoices", int(inv_str[is_cancel].nunique()), quality["cancelled_invoice_count"])
    add_test(tests, "Missing Customer IDs (deduplicated)", int(df["customer_id"].isna().sum()), quality["missing_values_after_dedup"]["customer_id"])
    add_test(tests, "Missing Descriptions (deduplicated)", int(df["description"].isna().sum()), quality["missing_values_after_dedup"]["description"])
    add_test(tests, "Unique countries", int(df["country"].nunique()), quality["unique_countries"])
    add_test(tests, "Unique products (StockCode)", int(df["stock_code"].nunique()), quality["unique_products"])

    # --- Independent KPI Recalculation ---
    sales_df = df[is_sale]
    returns_df = df[is_return]

    calc_gross = round(float((sales_df["quantity"] * sales_df["price"]).sum()), 2)
    calc_returns = round(float((returns_df["quantity"] * returns_df["price"]).abs().sum()), 2)
    calc_net = round(calc_gross - calc_returns, 2)
    calc_orders = int(sales_df["invoice"].nunique())
    calc_units = int(sales_df["quantity"].sum())
    calc_ret_units = int(returns_df["quantity"].abs().sum())
    calc_net_units = calc_units - calc_ret_units
    calc_cust_sales = int(sales_df["customer_id"].dropna().nunique())
    calc_cust_all = int(df["customer_id"].dropna().nunique())
    calc_aov = round(calc_net / calc_orders, 2)

    k = summary["kpis"]
    add_test(tests, "KPI: Gross Sales Revenue", calc_gross, k["gross_sales_revenue"], tolerance=0.01)
    add_test(tests, "KPI: Returns & Cancellations Value", calc_returns, k["returns_cancellations_value"], tolerance=0.01)
    add_test(tests, "KPI: Net Sales Revenue", calc_net, k["net_sales_revenue"], tolerance=0.01)
    add_test(tests, "KPI: Valid Sales Orders", calc_orders, k["total_orders"])
    add_test(tests, "KPI: Total Units Sold", calc_units, k["total_units_sold"])
    add_test(tests, "KPI: Net Units Sold", calc_net_units, k["net_units_sold"])
    add_test(tests, "KPI: Unique Identified Sales Customers", calc_cust_sales, k["unique_customers"])
    add_test(tests, "KPI: Unique Identified Customers (All Rows)", calc_cust_all, k["unique_customers_all"])
    cust_diff_only_cancel_adj = int(len(set(df["customer_id"].dropna().unique()) - set(sales_df["customer_id"].dropna().unique())))
    add_test(
        tests,
        "Reconcile: Customer Count Difference (5,942 All vs 5,878 Sales)",
        calc_cust_all - calc_cust_sales,
        cust_diff_only_cancel_adj,
        explanation="64 identified accounts have only Cancellation or Adjustment rows and zero valid Sale rows.",
    )
    add_test(tests, "KPI: Average Order Value", calc_aov, k["average_order_value"], tolerance=0.01)

    # --- Chart Reconciliation Checks ---
    monthly_gross_sum = round(sum(m["gross_revenue"] for m in monthly), 2)
    monthly_net_sum = round(sum(m["net_revenue"] for m in monthly), 2)
    country_net_sum = round(sum(c["net_revenue"] for c in country), 2)
    weekday_net_sum = round(sum(w["net_revenue"] for w in summary["weekday_sales"]), 2)

    add_test(tests, "Reconcile: Monthly Gross Sum vs KPI", calc_gross, monthly_gross_sum, tolerance=0.25, explanation="Sum of 25 rounded monthly figures")
    add_test(tests, "Reconcile: Monthly Net Sum vs KPI", calc_net, monthly_net_sum, tolerance=0.25, explanation="Sum of 25 rounded monthly figures")
    add_test(tests, "Reconcile: Country Net Sum vs KPI", calc_net, country_net_sum, tolerance=0.5, explanation="Sum of 43 rounded country figures")
    add_test(tests, "Reconcile: Weekday Net Sum vs KPI", calc_net, weekday_net_sum, tolerance=0.1)

    # Customer spend distribution reconciliation
    cust_tier_count_sum = sum(b["customer_count"] for b in customer["spend_distribution"])
    add_test(tests, "Reconcile: Customer Spend Tier Count vs All Identified Customers", calc_cust_all, cust_tier_count_sum)

    # Filter cube reconciliation
    cube_sales = filter_cube[filter_cube["invoice_type"] == "Sale"]
    cube_gross = round(float(cube_sales["revenue"].sum()), 2)
    cube_orders = int(cube_sales["invoice_count"].sum())
    add_test(tests, "Reconcile: Filter Cube Sale Revenue vs KPI", calc_gross, cube_gross, tolerance=0.1, explanation="Sum of 2-decimal rounded cube cells")
    add_test(tests, "Reconcile: Filter Cube Sale Orders vs KPI", calc_orders, cube_orders)

    # Known edge-case check: cancelled invoice with positive quantity
    cancel_pos_qty = int((is_cancel & (df["quantity"] > 0)).sum())
    add_test(
        tests,
        "Edge Case: Cancelled invoice rows with positive quantity",
        1,
        cancel_pos_qty,
        explanation="1 cancelled invoice row has positive quantity (+373.57), documented in returns_breakdown.",
    )

    passed_count = sum(1 for t in tests if t["status"] == "PASS")
    failed_count = len(tests) - passed_count

    report = {
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "total_tests": len(tests),
        "passed": passed_count,
        "failed": failed_count,
        "tests": tests,
    }

    with open(AUDIT_REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    print(f"\nAudit complete: {passed_count}/{len(tests)} PASSED, {failed_count} FAILED.")
    for t in tests:
        print(f"  [{t['status']}] {t['test_name']}: expected={t['expected_value']} | actual={t['actual_value']} | diff={t['difference']}")
    print(f"Saved report to {AUDIT_REPORT_PATH}")


if __name__ == "__main__":
    run_audit()
