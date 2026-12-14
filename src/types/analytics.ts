export type InvoiceType = 'Sale' | 'Cancellation' | 'Adjustment / Zero-Price';

export interface SalesSummary {
  generated_at_utc: string;
  date_range: {
    min: string;
    max: string;
  };
  kpis: {
    gross_sales_revenue: number;
    returns_cancellations_value: number;
    cancellations_value: number;
    adjustments_value: number;
    net_sales_revenue: number;
    total_orders: number;
    cancelled_orders: number;
    total_units_sold: number;
    returned_units: number;
    net_units_sold: number;
    unique_customers: number;
    unique_customers_all: number;
    average_order_value: number;
    revenue_return_rate_pct: number;
    invoice_cancellation_rate_pct: number;
  };
  kpi_definitions: Record<string, string>;
  weekday_sales: Array<{
    day: string;
    gross_revenue: number;
    returns_value: number;
    net_revenue: number;
    orders: number;
    units_sold: number;
  }>;
  returns_breakdown: {
    cancelled_invoices_count: number;
    cancelled_rows_count: number;
    return_rows_count: number;
    non_cancelled_negative_qty_zero_price_rows: number;
    cancelled_positive_qty_rows: number;
    cancellations_revenue_impact: number;
    returns_revenue_impact: number;
  };
}

export interface MonthlySalesRow {
  month_year: string;
  year: number;
  month: number;
  gross_revenue: number;
  returns_value: number;
  net_revenue: number;
  orders: number;
  cancelled_orders: number;
  units_sold: number;
  returned_units: number;
  unique_customers: number;
  mom_growth_pct: number | null;
}

export interface CountrySalesRow {
  country: string;
  gross_revenue: number;
  returns_value: number;
  net_revenue: number;
  orders: number;
  cancelled_orders: number;
  units_sold: number;
  unique_customers: number;
  share_of_net_revenue_pct: number;
}

export interface ProductSalesRow {
  stock_code: string;
  description: string;
  gross_revenue: number;
  returns_value: number;
  net_revenue: number;
  units_sold: number;
  returned_units: number;
  orders: number;
}

export interface CustomerSummary {
  total_identified_customers: number;
  anonymous_transactions_excluded: number;
  anonymous_gross_revenue: number;
  spend_distribution: Array<{
    bucket: string;
    customer_count: number;
    total_net_revenue: number;
  }>;
  top_customers: Array<{
    customer_id: string;
    country: string;
    gross_revenue: number;
    returns_value: number;
    net_revenue: number;
    orders: number;
    units_sold: number;
    last_purchase: string;
  }>;
}

export interface DataQualityReport {
  generated_at_utc: string;
  source_file: string;
  sheets: Record<
    string,
    {
      original_rows: number;
      within_sheet_exact_duplicates: number;
    }
  >;
  total_combined_rows: number;
  duplicate_count_total: number;
  duplicate_breakdown: {
    within_sheet_exact_duplicates: number;
    cross_sheet_overlap_duplicates: number;
  };
  deduplication_policy: string;
  final_processed_rows: number;
  missing_values_before_dedup: Record<string, number>;
  missing_values_after_dedup: Record<string, number>;
  invalid_prices_count: number;
  price_breakdown: {
    zero_price_rows: number;
    negative_price_rows: number;
  };
  negative_quantities_count: number;
  cancelled_invoice_count: number;
  cancelled_transaction_rows: number;
  return_transaction_count: number;
  non_cancelled_negative_qty_rows: number;
  invoice_type_counts: Record<string, number>;
  date_range: {
    min: string;
    max: string;
  };
  unique_products: number;
  unique_customers: number;
  unique_countries: number;
  unique_invoices: number;
}

export interface FilterCubeRow {
  month_year: string;
  year: number;
  month: number;
  day_of_week: string;
  country: string;
  invoice_type: InvoiceType;
  revenue: number;
  return_value: number;
  quantity: number;
  row_count: number;
  invoice_count: number;
}

export interface ProductCubeRow {
  month_year: string;
  year: number;
  month: number;
  country: string;
  stock_code: string;
  invoice_type: InvoiceType;
  revenue: number;
  return_value: number;
  quantity: number;
  row_count: number;
  invoice_count: number;
}

export interface CustomerCubeRow {
  month_year: string;
  country: string;
  customer_id: string;
  invoice_type: InvoiceType;
  gross_revenue: number;
  return_value: number;
  orders: number;
}

export interface ProductCustomerCubeRow extends CustomerCubeRow {
  stock_code: string;
}

export interface TransactionRow {
  invoice: string;
  stock_code: string;
  description: string;
  quantity: number;
  price: number;
  revenue: number;
  invoice_date: string;
  month_year: string;
  customer_id: string;
  country: string;
  invoice_type: InvoiceType;
}

export interface DashboardFilters {
  startMonth: string;
  endMonth: string;
  country: string; // 'ALL' or country name
  stockCode: string; // 'ALL' or stock_code
  invoiceType: 'ALL' | InvoiceType;
}

export type Granularity = 'Daily' | 'Weekly' | 'Monthly';
export type ComparisonMode = 'none' | 'previous' | 'custom';

export interface PeriodSalesRow {
  period: string;
  month_year: string;
  country: string;
  invoice_type: InvoiceType;
  gross_revenue: number;
  return_value: number;
  orders: number;
}

export interface MonthlyRetentionRow {
  month_year: string;
  active_customers: number;
  returning_customers: number;
  new_customers: number;
  repeat_rate_pct: number;
}

export interface MonthlyRetentionData {
  definition: string;
  overall_repeat_customers: number;
  overall_sales_customers: number;
  overall_repeat_rate_pct: number;
  monthly: MonthlyRetentionRow[];
  weekday_customers: Array<{
    day: string;
    unique_customers: number;
  }>;
}

export interface ComputedKPIs {
  grossRevenue: number;
  returnsValue: number;
  netRevenue: number;
  orders: number;
  cancelledOrders: number;
  unitsSold: number;
  uniqueCustomers: number | null; // null when filtered to a subset where distinct customer count isn't additive
  aov: number;
  returnRatePct: number;
}
