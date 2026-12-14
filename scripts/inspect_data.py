"""
Phase 1: Inspect the raw UCI Online Retail II Excel workbook.
Verifies sheet names, columns, data types, row counts, date ranges,
missing values, duplicates, invalid prices, negative quantities,
and cancelled invoices without modifying the original workbook.
"""

import json
from pathlib import Path
import openpyxl
import pandas as pd

RAW_PATH = Path("data/raw/online_retail_II.xlsx")
INSPECTION_REPORT_PATH = Path("data/processed/inspection_report.json")


def inspect_workbook() -> None:
    if not RAW_PATH.exists():
        raise FileNotFoundError(f"Raw dataset not found at {RAW_PATH.resolve()}")

    print(f"Inspecting workbook: {RAW_PATH}")
    wb = openpyxl.load_workbook(RAW_PATH, read_only=True)
    sheet_names = wb.sheetnames
    wb.close()
    print(f"Sheet names: {sheet_names}")

    sheets_info = {}
    frames = []

    for sheet in sheet_names:
        print(f"\nReading sheet: '{sheet}'...")
        df = pd.read_excel(RAW_PATH, sheet_name=sheet, engine="openpyxl")
        print(f"  Shape: {df.shape}")
        print(f"  Columns: {list(df.columns)}")
        print(f"  Dtypes:\n{df.dtypes.to_string()}")

        nulls = {col: int(df[col].isna().sum()) for col in df.columns}
        dup_count = int(df.duplicated().sum())

        sheets_info[sheet] = {
            "rows": int(len(df)),
            "columns": list(df.columns),
            "dtypes": {col: str(dtype) for col, dtype in df.dtypes.items()},
            "missing_values": nulls,
            "exact_duplicates": dup_count,
        }
        df["_source_sheet"] = sheet
        frames.append(df)

    combined = pd.concat(frames, ignore_index=True)
    print(f"\nCombined shape: {combined.shape}")

    # Normalize column names for inspection checks
    col_map = {c: c.strip() for c in combined.columns}
    combined = combined.rename(columns=col_map)

    invoice_str = combined["Invoice"].astype(str).str.strip()
    is_cancelled = invoice_str.str.upper().str.startswith("C")

    qty = pd.to_numeric(combined["Quantity"], errors="coerce")
    price = pd.to_numeric(combined["Price"], errors="coerce")
    inv_date = pd.to_datetime(combined["InvoiceDate"], errors="coerce")

    neg_qty_mask = qty < 0
    zero_or_neg_price_mask = price <= 0
    neg_price_mask = price < 0
    zero_price_mask = price == 0

    # Cross-tabulate cancelled vs negative quantity
    cancelled_and_neg_qty = int((is_cancelled & neg_qty_mask).sum())
    cancelled_and_pos_qty = int((is_cancelled & (qty > 0)).sum())
    not_cancelled_and_neg_qty = int((~is_cancelled & neg_qty_mask).sum())

    # Check descriptions for non-cancelled negative quantities
    non_cancel_neg_samples = (
        combined.loc[~is_cancelled & neg_qty_mask, ["Invoice", "StockCode", "Description", "Quantity", "Price", "Customer ID"]]
        .head(10)
        .to_dict(orient="records")
    )

    report = {
        "file": str(RAW_PATH),
        "sheet_names": sheet_names,
        "sheets": sheets_info,
        "combined_rows": int(len(combined)),
        "combined_exact_duplicates": int(combined.drop(columns=["_source_sheet"]).duplicated().sum()),
        "missing_values": {col: int(combined[col].isna().sum()) for col in combined.columns if col != "_source_sheet"},
        "date_range": {
            "min": str(inv_date.min()),
            "max": str(inv_date.max()),
            "invalid_dates": int(inv_date.isna().sum()),
        },
        "quantity_stats": {
            "non_numeric": int(qty.isna().sum()),
            "negative_count": int(neg_qty_mask.sum()),
            "zero_count": int((qty == 0).sum()),
            "positive_count": int((qty > 0).sum()),
            "min": float(qty.min()),
            "max": float(qty.max()),
        },
        "price_stats": {
            "non_numeric": int(price.isna().sum()),
            "negative_count": int(neg_price_mask.sum()),
            "zero_count": int(zero_price_mask.sum()),
            "zero_or_negative_count": int(zero_or_neg_price_mask.sum()),
            "min": float(price.min()),
            "max": float(price.max()),
        },
        "cancellation_analysis": {
            "cancelled_invoice_rows": int(is_cancelled.sum()),
            "unique_cancelled_invoices": int(invoice_str[is_cancelled].nunique()),
            "cancelled_and_negative_qty": cancelled_and_neg_qty,
            "cancelled_and_positive_qty": cancelled_and_pos_qty,
            "not_cancelled_and_negative_qty": not_cancelled_and_neg_qty,
            "non_cancel_neg_qty_samples": non_cancel_neg_samples,
        },
        "unique_counts": {
            "invoices": int(invoice_str.nunique()),
            "stock_codes": int(combined["StockCode"].astype(str).str.strip().nunique()),
            "customers_non_null": int(combined["Customer ID"].dropna().nunique()),
            "countries": int(combined["Country"].dropna().astype(str).str.strip().nunique()),
        },
    }

    INSPECTION_REPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(INSPECTION_REPORT_PATH, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, default=str)

    print("\n--- INSPECTION SUMMARY ---")
    print(json.dumps(report, indent=2, default=str))
    print(f"\nSaved inspection report to {INSPECTION_REPORT_PATH}")


if __name__ == "__main__":
    inspect_workbook()
