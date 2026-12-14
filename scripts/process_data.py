"""
Phase 2: Data Engineering & Cleaning Pipeline for UCI Online Retail II.
Reads both sheets from data/raw/online_retail_II.xlsx, normalizes schemas,
handles duplicates with a documented policy, preserves cancellations and
missing Customer IDs, classifies transaction types, and outputs:
  - data/processed/retail_cleaned.csv
  - data/processed/data_quality_report.json
"""

from datetime import datetime, timezone
import json
from pathlib import Path
import numpy as np
import pandas as pd

RAW_PATH = Path("data/raw/online_retail_II.xlsx")
CLEANED_CSV_PATH = Path("data/processed/retail_cleaned.csv")
QUALITY_REPORT_PATH = Path("data/processed/data_quality_report.json")


def normalize_customer_id(series: pd.Series) -> pd.Series:
    """Convert numeric Customer IDs (e.g. 17850.0) to clean integer strings, preserving NaN."""
    numeric = pd.to_numeric(series, errors="coerce")
    return numeric.apply(lambda v: str(int(v)) if pd.notna(v) else np.nan)


def process_dataset() -> None:
    if not RAW_PATH.exists():
        raise FileNotFoundError(f"Raw dataset not found at {RAW_PATH.resolve()}")

    print("Reading Excel sheets...")
    df_2009 = pd.read_excel(RAW_PATH, sheet_name="Year 2009-2010", engine="openpyxl")
    df_2010 = pd.read_excel(RAW_PATH, sheet_name="Year 2010-2011", engine="openpyxl")

    rows_2009 = int(len(df_2009))
    rows_2010 = int(len(df_2010))
    within_dups_2009 = int(df_2009.duplicated().sum())
    within_dups_2010 = int(df_2010.duplicated().sum())

    combined = pd.concat([df_2009, df_2010], ignore_index=True)
    total_combined_rows = int(len(combined))

    # Normalize column names consistently
    combined = combined.rename(
        columns={
            "Invoice": "invoice",
            "StockCode": "stock_code",
            "Description": "description",
            "Quantity": "quantity",
            "InvoiceDate": "invoice_date",
            "Price": "price",
            "Customer ID": "customer_id",
            "Country": "country",
        }
    )

    # Clean string fields
    combined["invoice"] = combined["invoice"].astype(str).str.strip()
    combined["stock_code"] = combined["stock_code"].astype(str).str.strip()
    combined["description"] = combined["description"].apply(
        lambda v: str(v).strip() if pd.notna(v) and str(v).strip() != "" else np.nan
    )
    combined["country"] = combined["country"].astype(str).str.strip()

    # Convert types
    combined["invoice_date"] = pd.to_datetime(combined["invoice_date"], errors="coerce")
    combined["quantity"] = pd.to_numeric(combined["quantity"], errors="coerce")
    combined["price"] = pd.to_numeric(combined["price"], errors="coerce")
    combined["customer_id"] = normalize_customer_id(combined["customer_id"])

    # Inspect missing values before deduplication
    missing_before_dedup = {col: int(combined[col].isna().sum()) for col in combined.columns}

    # Exact duplicate analysis
    total_exact_duplicates = int(combined.duplicated().sum())
    cross_sheet_overlap_dups = total_exact_duplicates - (within_dups_2009 + within_dups_2010)

    # Deduplication policy:
    # Remove exact duplicate rows across the combined dataset to eliminate:
    # 1) The 9-day overlap between 'Year 2009-2010' and 'Year 2010-2011' (Dec 1-9, 2010).
    # 2) Exact duplicate line-item exports within each sheet.
    df = combined.drop_duplicates().copy()
    final_rows = int(len(df))

    # Missing values after deduplication
    missing_after_dedup = {col: int(df[col].isna().sum()) for col in df.columns}

    # Safe description fallback column for display (keeps original description nullable)
    df["description_display"] = df["description"].fillna("Unknown (" + df["stock_code"] + ")")

    # Transaction classification
    df["is_cancelled"] = df["invoice"].str.upper().str.startswith("C")
    # A return/credit transaction is a cancelled invoice with negative quantity,
    # or a non-cancelled negative quantity with a positive unit price.
    df["is_return"] = (df["is_cancelled"] & (df["quantity"] < 0)) | (
        (~df["is_cancelled"]) & (df["quantity"] < 0) & (df["price"] > 0)
    )

    # Invoice type classification
    conditions = [
        df["is_cancelled"],
        (~df["is_cancelled"]) & (df["quantity"] > 0) & (df["price"] > 0),
    ]
    choices = ["Cancellation", "Sale"]
    df["invoice_type"] = np.select(conditions, choices, default="Adjustment / Zero-Price")

    # Revenue calculation
    df["revenue"] = (df["quantity"] * df["price"]).round(4)

    # Temporal fields
    df["year"] = df["invoice_date"].dt.year.astype(int)
    df["month"] = df["invoice_date"].dt.month.astype(int)
    df["month_year"] = df["invoice_date"].dt.strftime("%Y-%m")
    df["day_of_week"] = df["invoice_date"].dt.day_name()

    # Sort chronologically
    df = df.sort_values("invoice_date").reset_index(drop=True)

    # Save cleaned CSV
    CLEANED_CSV_PATH.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(CLEANED_CSV_PATH, index=False)
    print(f"Saved cleaned dataset ({final_rows:,} rows) to {CLEANED_CSV_PATH}")

    # Build data quality report
    invalid_price_count = int((df["price"] <= 0).sum())
    negative_price_count = int((df["price"] < 0).sum())
    zero_price_count = int((df["price"] == 0).sum())
    negative_qty_count = int((df["quantity"] < 0).sum())
    cancelled_row_count = int(df["is_cancelled"].sum())
    cancelled_invoice_count = int(df.loc[df["is_cancelled"], "invoice"].nunique())
    return_row_count = int(df["is_return"].sum())
    non_cancel_neg_qty_count = int(((~df["is_cancelled"]) & (df["quantity"] < 0)).sum())

    invoice_type_counts = {
        str(k): int(v) for k, v in df["invoice_type"].value_counts().items()
    }

    quality_report = {
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "source_file": str(RAW_PATH),
        "sheets": {
            "Year 2009-2010": {
                "original_rows": rows_2009,
                "within_sheet_exact_duplicates": within_dups_2009,
            },
            "Year 2010-2011": {
                "original_rows": rows_2010,
                "within_sheet_exact_duplicates": within_dups_2010,
            },
        },
        "total_combined_rows": total_combined_rows,
        "duplicate_count_total": total_exact_duplicates,
        "duplicate_breakdown": {
            "within_sheet_exact_duplicates": within_dups_2009 + within_dups_2010,
            "cross_sheet_overlap_duplicates": max(0, cross_sheet_overlap_dups),
        },
        "deduplication_policy": (
            "Exact duplicate rows across the combined workbook were removed using "
            "pandas.DataFrame.drop_duplicates(). This eliminates both the 9-day overlap "
            "between 'Year 2009-2010' and 'Year 2010-2011' (Dec 1-9, 2010) and exact "
            "duplicate line items, while preserving distinct transactions."
        ),
        "final_processed_rows": final_rows,
        "missing_values_before_dedup": missing_before_dedup,
        "missing_values_after_dedup": missing_after_dedup,
        "invalid_prices_count": invalid_price_count,
        "price_breakdown": {
            "zero_price_rows": zero_price_count,
            "negative_price_rows": negative_price_count,
        },
        "negative_quantities_count": negative_qty_count,
        "cancelled_invoice_count": cancelled_invoice_count,
        "cancelled_transaction_rows": cancelled_row_count,
        "return_transaction_count": return_row_count,
        "non_cancelled_negative_qty_rows": non_cancel_neg_qty_count,
        "invoice_type_counts": invoice_type_counts,
        "date_range": {
            "min": df["invoice_date"].min().strftime("%Y-%m-%d %H:%M:%S"),
            "max": df["invoice_date"].max().strftime("%Y-%m-%d %H:%M:%S"),
        },
        "unique_products": int(df["stock_code"].nunique()),
        "unique_customers": int(df["customer_id"].dropna().nunique()),
        "unique_countries": int(df["country"].nunique()),
        "unique_invoices": int(df["invoice"].nunique()),
    }

    with open(QUALITY_REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(quality_report, f, indent=2)
    print(f"Saved data quality report to {QUALITY_REPORT_PATH}")


if __name__ == "__main__":
    process_dataset()
