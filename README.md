# Online Retail II Business Intelligence Dashboard

An end-to-end, data-driven Business Intelligence Dashboard analyzing the **UCI Online Retail II** dataset (1,067,371 raw records across 2009–2011) using a reproducible Python data engineering pipeline and an interactive React + TypeScript frontend.

---

## 1. Project Overview

This university business analytics project transforms raw transactional Excel records into a clean, auditable analytics layer and an interactive enterprise dashboard. Every KPI, chart, pivot table, and business insight is computed directly from the real dataset without mock data or hardcoded results.

## 2. Dataset Source & Description

- **Dataset:** Online Retail II
- **Source:** UCI Machine Learning Repository
- **URL:** https://archive.ics.uci.edu/dataset/502/online+retail+ii
- **Raw Workbook:** `data/raw/online_retail_II.xlsx`
  - Sheet 1: `Year 2009-2010` (525,461 rows)
  - Sheet 2: `Year 2010-2011` (541,910 rows)
  - Combined Raw Rows: **1,067,371**
  - Date Coverage: `2009-12-01 07:45:00` to `2011-12-09 12:50:00`
- **Columns:** `Invoice`, `StockCode`, `Description`, `Quantity`, `InvoiceDate`, `Price`, `Customer ID`, `Country`

## 3. Architecture

```text
online-retail-dashboard/
├── data/
│   ├── raw/
│   │   └── online_retail_II.xlsx
│   └── processed/
│       ├── retail_cleaned.csv
│       ├── sales_summary.json
│       ├── monthly_sales.json
│       ├── country_sales.json
│       ├── product_sales.json
│       ├── customer_summary.json
│       ├── filter_cube.json
│       ├── product_cube.json
│       ├── transactions_sample.json
│       └── data_quality_report.json
├── scripts/
│   ├── inspect_data.py
│   ├── process_data.py
│   └── generate_analytics.py
├── src/
│   ├── components/
│   │   ├── charts/
│   │   ├── filters/
│   │   ├── layout/
│   │   ├── tables/
│   │   └── ui/
│   ├── hooks/
│   ├── lib/
│   ├── pages/
│   └── types/
├── public/
│   └── dataset/          # Served static JSONs + local UCI QR code
├── requirements.txt
├── package.json
└── README.md
```

## 4. Technologies Used

- **Data Engineering & Analytics:** Python 3.12, Pandas, NumPy, OpenPyXL, `qrcode`
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, TanStack Table v8, Lucide React

## 5. Installation & Usage

### Prerequisites
- Python 3.10+
- Node.js 20+ and npm

### Step 1: Python Data Pipeline
```bash
pip install -r requirements.txt
python scripts/inspect_data.py
python scripts/process_data.py
python scripts/generate_analytics.py
```

### Step 2: Frontend Dashboard
```bash
npm install
npm run dev
```
Then open the local URL printed by Vite (typically `http://localhost:5173`).

## 6. Data Cleaning Methodology

1. **Sheet Combination & Schema Normalization:** Combined `Year 2009-2010` and `Year 2010-2011` (1,067,371 rows) and normalized column names (`invoice`, `stock_code`, `description`, `quantity`, `invoice_date`, `price`, `customer_id`, `country`).
2. **Deduplication Policy:** Inspection revealed **34,335** exact duplicate rows: **12,133** within-sheet duplicates and **22,202** cross-sheet overlap duplicates from December 1–9, 2010 (which appears in both sheets). Exact duplicates were removed via `drop_duplicates()`, yielding **1,033,036** unique rows.
3. **Cancellations & Negative Quantities:**
   - Invoices starting with `"C"` are flagged `is_cancelled = True` (8,292 unique cancelled invoices / 19,104 rows).
   - Non-cancelled negative-quantity rows (3,393 rows) all have `Price = 0` (inventory write-offs/damages) and are classified as `Adjustment / Zero-Price` rather than financial returns.
4. **Missing Values:**
   - **Customer ID:** 235,151 deduplicated rows have missing `Customer ID`. These are retained for aggregate revenue and country/product metrics, and excluded from customer-level metrics.
   - **Description:** 4,275 deduplicated rows have missing `Description`. `StockCode` is preserved and displayed as `Unknown (<StockCode>)`.

## 7. KPI Definitions

- **Gross Sales Revenue:** $\sum (\text{Quantity} \times \text{Price})$ for valid `Sale` rows (`~is_cancelled`, `Quantity > 0`, `Price > 0`) = **£20,476,260.45**
- **Returns & Cancellations Value:** $\sum |\text{Quantity} \times \text{Price}|$ for return/credit rows = **£1,462,424.18**
- **Net Sales Revenue:** $\text{Gross Sales Revenue} - \text{Returns \& Cancellations Value}$ = **£19,013,836.27**
- **Total Orders:** Distinct `Invoice` numbers among valid `Sale` rows = **40,077**
- **Total Units Sold:** $\sum \text{Quantity}$ across valid `Sale` rows = **11,205,148**
- **Unique Customers:** Distinct non-null `Customer ID` values on valid `Sale` rows = **5,878** (5,942 across all rows)
- **Average Order Value (AOV):** $\text{Net Sales Revenue} \div \text{Total Orders}$ = **£474.43**
- **Revenue Return Rate:** $(\text{Returns Value} \div \text{Gross Sales Revenue}) \times 100$ = **7.14%**

## 8. Business Analysis Questions Addressed

- How does monthly revenue trend across 2009–2011, and how does 2011 compare year-over-year against 2010?
- Which countries drive revenue, and what is the international distribution when excluding the dominant UK market?
- Which products generate the highest net revenue?
- Which days of the week see peak B2B/retail ordering activity?
- What is the financial impact of invoice cancellations versus zero-price inventory adjustments?
- How is net revenue distributed across identified customer spend tiers?

## 9. Known Limitations

- **Anonymous Transactions:** ~22.8% of deduplicated rows lack a `Customer ID`, so customer-level metrics reflect only identified accounts.
- **Partial Months at Boundaries:** December 2011 ends on `2011-12-09`, so December 2011 is a partial month.
- **Transaction Table Scope:** To keep the browser responsive without loading 1,033,036 rows into memory, the Detailed Transactions Explorer queries the 5,000 most recent transactions while all KPIs, charts, and pivot summaries reflect the full 1,033,036-row dataset.
- **Filtered Unique Customers:** Distinct customer counts are non-additive across multi-month or product slices in pre-aggregated cubes, so `Unique Customers` displays `N/A (Subset)` when filtered to a custom time/product slice.
