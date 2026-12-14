import type {
  ComputedKPIs,
  CountrySalesRow,
  CustomerCubeRow,
  CustomerSummary,
  DashboardFilters,
  FilterCubeRow,
  MonthlyRetentionData,
  MonthlySalesRow,
  PeriodSalesRow,
  ProductCubeRow,
  ProductCustomerCubeRow,
  ProductSalesRow,
  SalesSummary,
} from '@/types/analytics';

const WEEKDAY_ORDER = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export function isDefaultFilters(
  filters: DashboardFilters,
  minMonth: string,
  maxMonth: string
): boolean {
  return (
    filters.startMonth === minMonth &&
    filters.endMonth === maxMonth &&
    filters.country === 'ALL' &&
    filters.stockCode === 'ALL' &&
    filters.invoiceType === 'ALL'
  );
}

export function filterCubeRows(
  cube: FilterCubeRow[],
  filters: DashboardFilters
): FilterCubeRow[] {
  return cube.filter((row) => {
    if (row.month_year < filters.startMonth || row.month_year > filters.endMonth) {
      return false;
    }
    if (filters.country !== 'ALL' && row.country !== filters.country) {
      return false;
    }
    if (filters.invoiceType !== 'ALL' && row.invoice_type !== filters.invoiceType) {
      return false;
    }
    return true;
  });
}

export function filterProductCubeRows(
  productCube: ProductCubeRow[],
  filters: DashboardFilters
): ProductCubeRow[] {
  return productCube.filter((row) => {
    if (row.month_year < filters.startMonth || row.month_year > filters.endMonth) {
      return false;
    }
    if (filters.country !== 'ALL' && row.country !== filters.country) {
      return false;
    }
    if (filters.stockCode !== 'ALL' && row.stock_code !== filters.stockCode) {
      return false;
    }
    if (filters.invoiceType !== 'ALL' && row.invoice_type !== filters.invoiceType) {
      return false;
    }
    return true;
  });
}

export function computeKPIs(
  filters: DashboardFilters,
  minMonth: string,
  maxMonth: string,
  salesSummary: SalesSummary,
  filterCube: FilterCubeRow[],
  productCube: ProductCubeRow[],
  countrySales: CountrySalesRow[],
  customerCube: CustomerCubeRow[] = [],
  productCustomerCube: ProductCustomerCubeRow[] | null = null
): ComputedKPIs {
  if (isDefaultFilters(filters, minMonth, maxMonth)) {
    const k = salesSummary.kpis;
    return {
      grossRevenue: k.gross_sales_revenue,
      returnsValue: k.returns_cancellations_value,
      netRevenue: k.net_sales_revenue,
      orders: k.total_orders,
      cancelledOrders: k.cancelled_orders,
      unitsSold: k.total_units_sold,
      uniqueCustomers: k.unique_customers,
      aov: k.average_order_value,
      returnRatePct: k.revenue_return_rate_pct,
    };
  }

  const rows =
    filters.stockCode !== 'ALL'
      ? filterProductCubeRows(productCube, filters)
      : filterCubeRows(filterCube, filters);

  let grossRevenue = 0;
  let returnsValue = 0;
  let orders = 0;
  let cancelledOrders = 0;
  let unitsSold = 0;

  for (const r of rows) {
    if (r.invoice_type === 'Sale') {
      grossRevenue += r.revenue;
      orders += r.invoice_count;
      unitsSold += r.quantity;
    } else if (r.invoice_type === 'Cancellation') {
      returnsValue += r.return_value;
      cancelledOrders += r.invoice_count;
    }
  }

  const netRevenue = grossRevenue - returnsValue;
  const aov = orders > 0 ? netRevenue / orders : 0;
  const returnRatePct = grossRevenue > 0 ? (returnsValue / grossRevenue) * 100 : 0;

  // Compute exact distinct identified sales customers from customerCube or productCustomerCube
  let uniqueCustomers: number | null = null;
  if (
    filters.startMonth === minMonth &&
    filters.endMonth === maxMonth &&
    filters.stockCode === 'ALL' &&
    filters.invoiceType === 'ALL' &&
    filters.country !== 'ALL'
  ) {
    const match = countrySales.find((c) => c.country === filters.country);
    uniqueCustomers = match ? match.unique_customers : 0;
  } else if (filters.stockCode === 'ALL' && customerCube.length > 0) {
    const ids = new Set<string>();
    for (const c of customerCube) {
      if (c.month_year < filters.startMonth || c.month_year > filters.endMonth) continue;
      if (filters.country !== 'ALL' && c.country !== filters.country) continue;
      if (filters.invoiceType !== 'ALL') {
        if (c.invoice_type !== filters.invoiceType) continue;
      } else if (c.invoice_type !== 'Sale') {
        continue;
      }
      ids.add(c.customer_id);
    }
    uniqueCustomers = ids.size;
  } else if (filters.stockCode !== 'ALL' && productCustomerCube) {
    const ids = new Set<string>();
    for (const c of productCustomerCube) {
      if (c.stock_code !== filters.stockCode) continue;
      if (c.month_year < filters.startMonth || c.month_year > filters.endMonth) continue;
      if (filters.country !== 'ALL' && c.country !== filters.country) continue;
      if (filters.invoiceType !== 'ALL') {
        if (c.invoice_type !== filters.invoiceType) continue;
      } else if (c.invoice_type !== 'Sale') {
        continue;
      }
      ids.add(c.customer_id);
    }
    uniqueCustomers = ids.size;
  }

  return {
    grossRevenue,
    returnsValue,
    netRevenue,
    orders,
    cancelledOrders,
    unitsSold,
    uniqueCustomers,
    aov,
    returnRatePct,
  };
}

export function computeMonthlySeries(
  filters: DashboardFilters,
  minMonth: string,
  maxMonth: string,
  monthlySales: MonthlySalesRow[],
  filterCube: FilterCubeRow[],
  productCube: ProductCubeRow[]
): MonthlySalesRow[] {
  if (isDefaultFilters(filters, minMonth, maxMonth)) {
    return monthlySales;
  }

  const rows =
    filters.stockCode !== 'ALL'
      ? filterProductCubeRows(productCube, filters)
      : filterCubeRows(filterCube, filters);

  const map = new Map<
    string,
    {
      month_year: string;
      year: number;
      month: number;
      gross_revenue: number;
      returns_value: number;
      orders: number;
      cancelled_orders: number;
      units_sold: number;
      returned_units: number;
    }
  >();

  for (const r of rows) {
    let entry = map.get(r.month_year);
    if (!entry) {
      entry = {
        month_year: r.month_year,
        year: r.year,
        month: r.month,
        gross_revenue: 0,
        returns_value: 0,
        orders: 0,
        cancelled_orders: 0,
        units_sold: 0,
        returned_units: 0,
      };
      map.set(r.month_year, entry);
    }
    if (r.invoice_type === 'Sale') {
      entry.gross_revenue += r.revenue;
      entry.orders += r.invoice_count;
      entry.units_sold += r.quantity;
    } else if (r.invoice_type === 'Cancellation') {
      entry.returns_value += r.return_value;
      entry.cancelled_orders += r.invoice_count;
      entry.returned_units += Math.abs(r.quantity);
    }
  }

  const sorted = Array.from(map.values()).sort((a, b) =>
    a.month_year.localeCompare(b.month_year)
  );

  return sorted.map((entry, idx) => {
    const net_revenue = entry.gross_revenue - entry.returns_value;
    const prevNet =
      idx > 0 ? sorted[idx - 1].gross_revenue - sorted[idx - 1].returns_value : null;
    const mom_growth_pct =
      prevNet !== null && prevNet > 0 ? ((net_revenue - prevNet) / prevNet) * 100 : null;

    return {
      ...entry,
      net_revenue,
      unique_customers: 0,
      mom_growth_pct,
    };
  });
}

export function computeCountrySeries(
  filters: DashboardFilters,
  minMonth: string,
  maxMonth: string,
  countrySales: CountrySalesRow[],
  filterCube: FilterCubeRow[],
  productCube: ProductCubeRow[]
): Array<{ country: string; net_revenue: number; gross_revenue: number; returns_value: number; orders: number }> {
  if (isDefaultFilters(filters, minMonth, maxMonth)) {
    return countrySales;
  }

  const rows =
    filters.stockCode !== 'ALL'
      ? filterProductCubeRows(productCube, filters)
      : filterCubeRows(filterCube, filters);

  const map = new Map<
    string,
    { country: string; gross_revenue: number; returns_value: number; orders: number }
  >();

  for (const r of rows) {
    let entry = map.get(r.country);
    if (!entry) {
      entry = { country: r.country, gross_revenue: 0, returns_value: 0, orders: 0 };
      map.set(r.country, entry);
    }
    if (r.invoice_type === 'Sale') {
      entry.gross_revenue += r.revenue;
      entry.orders += r.invoice_count;
    } else if (r.invoice_type === 'Cancellation') {
      entry.returns_value += r.return_value;
    }
  }

  return Array.from(map.values())
    .map((e) => ({
      ...e,
      net_revenue: e.gross_revenue - e.returns_value,
    }))
    .sort((a, b) => b.net_revenue - a.net_revenue);
}

export function computeTopProductsSeries(
  filters: DashboardFilters,
  minMonth: string,
  maxMonth: string,
  productSales: ProductSalesRow[],
  productCube: ProductCubeRow[]
): Array<{ stock_code: string; description: string; net_revenue: number; gross_revenue: number; units_sold: number }> {
  if (isDefaultFilters(filters, minMonth, maxMonth)) {
    return productSales.slice(0, 10);
  }

  const descMap = new Map(productSales.map((p) => [p.stock_code, p.description]));
  const rows = filterProductCubeRows(productCube, filters);

  const map = new Map<
    string,
    { stock_code: string; description: string; gross_revenue: number; returns_value: number; units_sold: number }
  >();

  for (const r of rows) {
    let entry = map.get(r.stock_code);
    if (!entry) {
      entry = {
        stock_code: r.stock_code,
        description: descMap.get(r.stock_code) ?? `Unknown (${r.stock_code})`,
        gross_revenue: 0,
        returns_value: 0,
        units_sold: 0,
      };
      map.set(r.stock_code, entry);
    }
    if (r.invoice_type === 'Sale') {
      entry.gross_revenue += r.revenue;
      entry.units_sold += r.quantity;
    } else if (r.invoice_type === 'Cancellation') {
      entry.returns_value += r.return_value;
    }
  }

  return Array.from(map.values())
    .map((e) => ({
      stock_code: e.stock_code,
      description: e.description,
      gross_revenue: e.gross_revenue,
      net_revenue: e.gross_revenue - e.returns_value,
      units_sold: e.units_sold,
    }))
    .sort((a, b) => b.net_revenue - a.net_revenue)
    .slice(0, 10);
}

export function computeWeekdaySeries(
  filters: DashboardFilters,
  minMonth: string,
  maxMonth: string,
  salesSummary: SalesSummary,
  filterCube: FilterCubeRow[]
) {
  if (isDefaultFilters(filters, minMonth, maxMonth)) {
    return salesSummary.weekday_sales;
  }

  const rows = filterCubeRows(filterCube, filters);
  const map = new Map<
    string,
    { day: string; gross_revenue: number; returns_value: number; orders: number; units_sold: number }
  >();

  for (const day of WEEKDAY_ORDER) {
    map.set(day, { day, gross_revenue: 0, returns_value: 0, orders: 0, units_sold: 0 });
  }

  for (const r of rows) {
    const entry = map.get(r.day_of_week);
    if (!entry) continue;
    if (r.invoice_type === 'Sale') {
      entry.gross_revenue += r.revenue;
      entry.orders += r.invoice_count;
      entry.units_sold += r.quantity;
    } else if (r.invoice_type === 'Cancellation') {
      entry.returns_value += r.return_value;
    }
  }

  return WEEKDAY_ORDER.map((day) => {
    const e = map.get(day)!;
    return {
      ...e,
      net_revenue: e.gross_revenue - e.returns_value,
    };
  });
}

export type PivotDimension = 'country' | 'product' | 'year' | 'month' | 'customer';
export type PivotMetric = 'revenue' | 'quantity' | 'invoices';
export type PivotAggregation = 'sum' | 'count' | 'avg';

export interface PivotResultRow {
  dimensionKey: string;
  dimensionLabel: string;
  revenue: number;
  quantity: number;
  invoices: number;
  rowCount: number;
  value: number;
}

export function computePivotTable(
  dimension: PivotDimension,
  metric: PivotMetric,
  aggregation: PivotAggregation,
  filters: DashboardFilters,
  filterCube: FilterCubeRow[],
  productCube: ProductCubeRow[],
  productSales: ProductSalesRow[],
  customerSummary: CustomerSummary
): PivotResultRow[] {
  const groups = new Map<
    string,
    { label: string; revenue: number; quantity: number; invoices: number; rowCount: number }
  >();

  if (dimension === 'customer') {
    const filteredCustomers =
      filters.country !== 'ALL'
        ? customerSummary.top_customers.filter((c) => c.country === filters.country)
        : customerSummary.top_customers;

    for (const c of filteredCustomers) {
      groups.set(c.customer_id, {
        label: `Customer ${c.customer_id} (${c.country})`,
        revenue: c.net_revenue,
        quantity: c.units_sold,
        invoices: c.orders,
        rowCount: c.orders,
      });
    }
  } else if (dimension === 'product') {
    const descMap = new Map(productSales.map((p) => [p.stock_code, p.description]));
    const rows = filterProductCubeRows(productCube, filters);
    for (const r of rows) {
      const existing = groups.get(r.stock_code) ?? {
        label: `${r.stock_code} — ${descMap.get(r.stock_code) ?? 'Unknown'}`,
        revenue: 0,
        quantity: 0,
        invoices: 0,
        rowCount: 0,
      };
      existing.revenue += r.revenue;
      existing.quantity += r.quantity;
      existing.invoices += r.invoice_count;
      existing.rowCount += r.row_count;
      groups.set(r.stock_code, existing);
    }
  } else {
    const rows =
      filters.stockCode !== 'ALL'
        ? filterProductCubeRows(productCube, filters)
        : filterCubeRows(filterCube, filters);

    for (const r of rows) {
      let key = '';
      let label = '';
      if (dimension === 'country') {
        key = r.country;
        label = r.country;
      } else if (dimension === 'year') {
        key = String(r.year);
        label = String(r.year);
      } else {
        key = r.month_year;
        label = r.month_year;
      }

      const existing = groups.get(key) ?? {
        label,
        revenue: 0,
        quantity: 0,
        invoices: 0,
        rowCount: 0,
      };
      existing.revenue += r.revenue;
      existing.quantity += r.quantity;
      existing.invoices += r.invoice_count;
      existing.rowCount += r.row_count;
      groups.set(key, existing);
    }
  }

  const results: PivotResultRow[] = Array.from(groups.entries()).map(([key, g]) => {
    let baseVal = 0;
    if (metric === 'revenue') baseVal = g.revenue;
    else if (metric === 'quantity') baseVal = g.quantity;
    else baseVal = g.invoices;

    let computedVal = baseVal;
    if (aggregation === 'count') {
      computedVal = g.rowCount;
    } else if (aggregation === 'avg') {
      const divisor = metric === 'revenue' ? g.invoices : g.rowCount;
      computedVal = divisor > 0 ? baseVal / divisor : 0;
    }

    return {
      dimensionKey: key,
      dimensionLabel: g.label,
      revenue: g.revenue,
      quantity: g.quantity,
      invoices: g.invoices,
      rowCount: g.rowCount,
      value: computedVal,
    };
  });

  if (dimension === 'month' || dimension === 'year') {
    return results.sort((a, b) => a.dimensionKey.localeCompare(b.dimensionKey));
  }
  return results.sort((a, b) => b.value - a.value);
}


export function computePeriodSeries(
  filters: DashboardFilters,
  periodCube: PeriodSalesRow[]
): Array<{ label: string; gross_revenue: number; net_revenue: number }> {
  const map = new Map<string, { gross: number; ret: number }>();

  for (const r of periodCube) {
    if (r.month_year < filters.startMonth || r.month_year > filters.endMonth) continue;
    if (filters.country !== 'ALL' && r.country !== filters.country) continue;
    if (filters.invoiceType !== 'ALL' && r.invoice_type !== filters.invoiceType) continue;

    const entry = map.get(r.period) ?? { gross: 0, ret: 0 };
    entry.gross += r.gross_revenue;
    entry.ret += r.return_value;
    map.set(r.period, entry);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, vals]) => ({
      label: period,
      gross_revenue: Math.round(vals.gross * 100) / 100,
      net_revenue: Math.round((vals.gross - vals.ret) * 100) / 100,
    }));
}

const SPEND_BUCKETS = [
  '<= £0 (Net Return)',
  '£1 - £250',
  '£251 - £1,000',
  '£1,001 - £5,000',
  '£5,001 - £20,000',
  '> £20,000',
];

function getSpendBucket(netRev: number): string {
  if (netRev <= 0) return SPEND_BUCKETS[0];
  if (netRev <= 250) return SPEND_BUCKETS[1];
  if (netRev <= 1000) return SPEND_BUCKETS[2];
  if (netRev <= 5000) return SPEND_BUCKETS[3];
  if (netRev <= 20000) return SPEND_BUCKETS[4];
  return SPEND_BUCKETS[5];
}

export function computeCustomerSummary(
  filters: DashboardFilters,
  minMonth: string,
  maxMonth: string,
  baseSummary: CustomerSummary,
  customerCube: CustomerCubeRow[],
  productCustomerCube: ProductCustomerCubeRow[] | null
): CustomerSummary {
  if (isDefaultFilters(filters, minMonth, maxMonth)) {
    return baseSummary;
  }

  const source: Array<CustomerCubeRow | ProductCustomerCubeRow> =
    filters.stockCode !== 'ALL' && productCustomerCube ? productCustomerCube : customerCube;

  const byCust = new Map<
    string,
    { country: string; gross: number; ret: number; orders: number }
  >();

  for (const r of source) {
    if (r.month_year < filters.startMonth || r.month_year > filters.endMonth) continue;
    if (filters.country !== 'ALL' && r.country !== filters.country) continue;
    if (filters.invoiceType !== 'ALL' && r.invoice_type !== filters.invoiceType) continue;
    if (filters.stockCode !== 'ALL' && 'stock_code' in r && r.stock_code !== filters.stockCode) {
      continue;
    }

    const existing = byCust.get(r.customer_id) ?? {
      country: r.country,
      gross: 0,
      ret: 0,
      orders: 0,
    };
    existing.gross += r.gross_revenue;
    existing.ret += r.return_value;
    existing.orders += r.orders;
    byCust.set(r.customer_id, existing);
  }

  const bucketMap = new Map<string, { count: number; net: number }>(
    SPEND_BUCKETS.map((b) => [b, { count: 0, net: 0 }])
  );

  const customers = Array.from(byCust.entries()).map(([customer_id, g]) => {
    const net_revenue = Math.round((g.gross - g.ret) * 100) / 100;
    const bKey = getSpendBucket(net_revenue);
    const bEntry = bucketMap.get(bKey)!;
    bEntry.count += 1;
    bEntry.net += net_revenue;

    return {
      customer_id,
      country: g.country,
      gross_revenue: Math.round(g.gross * 100) / 100,
      returns_value: Math.round(g.ret * 100) / 100,
      net_revenue,
      orders: g.orders,
      units_sold: 0,
      last_purchase: '',
    };
  });

  customers.sort((a, b) => b.net_revenue - a.net_revenue);

  return {
    total_identified_customers: customers.length,
    anonymous_transactions_excluded: baseSummary.anonymous_transactions_excluded,
    anonymous_gross_revenue: baseSummary.anonymous_gross_revenue,
    spend_distribution: SPEND_BUCKETS.map((bucket) => {
      const b = bucketMap.get(bucket)!;
      return {
        bucket,
        customer_count: b.count,
        total_net_revenue: Math.round(b.net * 100) / 100,
      };
    }),
    top_customers: customers.slice(0, 100),
  };
}

export function computeRetentionData(
  filters: DashboardFilters,
  minMonth: string,
  maxMonth: string,
  baseRetention: MonthlyRetentionData,
  customerCube: CustomerCubeRow[],
  productCustomerCube: ProductCustomerCubeRow[] | null
): MonthlyRetentionData {
  if (isDefaultFilters(filters, minMonth, maxMonth)) {
    return baseRetention;
  }

  const source: Array<CustomerCubeRow | ProductCustomerCubeRow> =
    filters.stockCode !== 'ALL' && productCustomerCube ? productCustomerCube : customerCube;

  // Group identified sales customers by month_year (respecting Country, Product, InvoiceType)
  // For repeat-purchase tracking, build full history up to endMonth so prior-month history is accurate
  const byMonth = new Map<string, Set<string>>();
  const customerOrderCounts = new Map<string, number>();

  for (const r of source) {
    if (r.month_year > filters.endMonth) continue;
    if (filters.country !== 'ALL' && r.country !== filters.country) continue;
    if (filters.invoiceType !== 'ALL') {
      if (r.invoice_type !== filters.invoiceType) continue;
    } else if (r.invoice_type !== 'Sale') {
      continue;
    }
    if (filters.stockCode !== 'ALL' && 'stock_code' in r && r.stock_code !== filters.stockCode) {
      continue;
    }

    let mSet = byMonth.get(r.month_year);
    if (!mSet) {
      mSet = new Set<string>();
      byMonth.set(r.month_year, mSet);
    }
    mSet.add(r.customer_id);

    if (r.month_year >= filters.startMonth) {
      customerOrderCounts.set(
        r.customer_id,
        (customerOrderCounts.get(r.customer_id) ?? 0) + r.orders
      );
    }
  }

  const allMonths = Array.from(byMonth.keys()).sort();
  const seenPrior = new Set<string>();
  const monthlyRows = [];

  for (const m of allMonths) {
    const activeSet = byMonth.get(m)!;
    let returning = 0;
    for (const cid of activeSet) {
      if (seenPrior.has(cid)) returning += 1;
    }
    for (const cid of activeSet) {
      seenPrior.add(cid);
    }

    if (m >= filters.startMonth && m <= filters.endMonth) {
      const active = activeSet.size;
      const repeat_rate_pct =
        active > 0 ? Math.round((returning / active) * 10000) / 100 : 0;
      monthlyRows.push({
        month_year: m,
        active_customers: active,
        returning_customers: returning,
        new_customers: active - returning,
        repeat_rate_pct,
      });
    }
  }

  const totalSalesCusts = customerOrderCounts.size;
  let repeatOrderCusts = 0;
  for (const cnt of customerOrderCounts.values()) {
    if (cnt >= 2) repeatOrderCusts += 1;
  }

  return {
    ...baseRetention,
    overall_repeat_customers: repeatOrderCusts,
    overall_sales_customers: totalSalesCusts,
    overall_repeat_rate_pct:
      totalSalesCusts > 0
        ? Math.round((repeatOrderCusts / totalSalesCusts) * 10000) / 100
        : 0,
    monthly: monthlyRows,
  };
}
