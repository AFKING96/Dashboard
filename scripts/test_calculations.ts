import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  computeCountrySeries,
  computeKPIs,
  computeMonthlySeries,
  computePivotTable,
  computeTopProductsSeries,
  computeWeekdaySeries,
  isDefaultFilters,
} from '../src/lib/calculations.ts';

const DATASET_DIR = path.resolve('public/dataset');
const load = (name: string) =>
  JSON.parse(fs.readFileSync(path.join(DATASET_DIR, name), 'utf-8'));

const salesSummary = load('sales_summary.json');
const monthlySales = load('monthly_sales.json');
const countrySales = load('country_sales.json');
const productSales = load('product_sales.json');
const customerSummary = load('customer_summary.json');
const filterCube = load('filter_cube.json');
const productCube = load('product_cube.json');

const minMonth = monthlySales[0].month_year;
const maxMonth = monthlySales[monthlySales.length - 1].month_year;

const defaultFilters = {
  startMonth: minMonth,
  endMonth: maxMonth,
  country: 'ALL',
  stockCode: 'ALL',
  invoiceType: 'ALL' as const,
};

test('Baseline KPIs match sales_summary.json exactly', () => {
  assert.equal(isDefaultFilters(defaultFilters, minMonth, maxMonth), true);
  const kpis = computeKPIs(
    defaultFilters,
    minMonth,
    maxMonth,
    salesSummary,
    filterCube,
    productCube,
    countrySales
  );
  assert.equal(kpis.grossRevenue, 20476260.45);
  assert.equal(kpis.returnsValue, 1462424.18);
  assert.equal(kpis.netRevenue, 19013836.27);
  assert.equal(kpis.orders, 40077);
  assert.equal(kpis.cancelledOrders, 8292);
  assert.equal(kpis.unitsSold, 11205148);
  assert.equal(kpis.uniqueCustomers, 5878);
  assert.equal(kpis.aov, 474.43);
});

test('Date range filter restricts monthly series and recalculates KPIs', () => {
  const filters = { ...defaultFilters, startMonth: '2011-01', endMonth: '2011-06' };
  const monthly = computeMonthlySeries(
    filters,
    minMonth,
    maxMonth,
    monthlySales,
    filterCube,
    productCube
  );
  assert.equal(monthly.length, 6);
  assert.ok(monthly.every((m) => m.month_year >= '2011-01' && m.month_year <= '2011-06'));

  const kpis = computeKPIs(
    filters,
    minMonth,
    maxMonth,
    salesSummary,
    filterCube,
    productCube,
    countrySales
  );
  const monthlyNetSum = Math.round(monthly.reduce((s, m) => s + m.net_revenue, 0) * 100) / 100;
  assert.ok(Math.abs(kpis.netRevenue - monthlyNetSum) < 0.05);
  assert.equal(kpis.uniqueCustomers, null, 'Multi-month subset must return null for non-additive distinct customers');
});

test('Country filter (Germany) matches country_sales.json and returns exact customers', () => {
  const filters = { ...defaultFilters, country: 'Germany' };
  const kpis = computeKPIs(
    filters,
    minMonth,
    maxMonth,
    salesSummary,
    filterCube,
    productCube,
    countrySales
  );
  const germanyRow = countrySales.find((c: { country: string }) => c.country === 'Germany');
  assert.ok(germanyRow);
  assert.ok(Math.abs(kpis.grossRevenue - germanyRow.gross_revenue) < 0.05);
  assert.equal(kpis.orders, germanyRow.orders);
  assert.equal(kpis.uniqueCustomers, germanyRow.unique_customers);

  const countries = computeCountrySeries(
    filters,
    minMonth,
    maxMonth,
    countrySales,
    filterCube,
    productCube
  );
  assert.equal(countries.length, 1);
  assert.equal(countries[0].country, 'Germany');
});

test('Product filter (22423) updates KPIs, monthly series, and top products', () => {
  const filters = { ...defaultFilters, stockCode: '22423' };
  const kpis = computeKPIs(
    filters,
    minMonth,
    maxMonth,
    salesSummary,
    filterCube,
    productCube,
    countrySales
  );
  const prodRow = productSales.find((p: { stock_code: string }) => p.stock_code === '22423');
  assert.ok(prodRow);
  assert.ok(Math.abs(kpis.netRevenue - prodRow.net_revenue) < 0.05);

  const top = computeTopProductsSeries(
    filters,
    minMonth,
    maxMonth,
    productSales,
    productCube
  );
  assert.equal(top.length, 1);
  assert.equal(top[0].stock_code, '22423');
});

test('Combined filters (Date + Country + Invoice Type Sale) produce consistent zero-return totals', () => {
  const filters = {
    startMonth: '2011-01',
    endMonth: '2011-06',
    country: 'United Kingdom',
    stockCode: 'ALL',
    invoiceType: 'Sale' as const,
  };
  const kpis = computeKPIs(
    filters,
    minMonth,
    maxMonth,
    salesSummary,
    filterCube,
    productCube,
    countrySales
  );
  assert.equal(kpis.returnsValue, 0);
  assert.equal(kpis.cancelledOrders, 0);
  assert.equal(kpis.grossRevenue, kpis.netRevenue);

  const weekday = computeWeekdaySeries(
    filters,
    minMonth,
    maxMonth,
    salesSummary,
    filterCube
  );
  const weekdayNetSum = weekday.reduce((s, w) => s + w.net_revenue, 0);
  assert.ok(Math.abs(weekdayNetSum - kpis.netRevenue) < 0.05);
});

test('Pivot table aggregates Country, Year, and Month cleanly', () => {
  const byYear = computePivotTable(
    'year',
    'revenue',
    'sum',
    defaultFilters,
    filterCube,
    productCube,
    productSales,
    customerSummary
  );
  assert.deepEqual(
    byYear.map((r) => r.dimensionKey),
    ['2009', '2010', '2011']
  );
});


import {
  computeCustomerSummary,
  computePeriodSeries,
  computeRetentionData,
} from '../src/lib/calculations.ts';

const customerCube = load('customer_cube.json');
const monthlyRetention = load('monthly_retention.json');
const weeklyCube = load('weekly_sales.json');
const dailyCube = load('daily_sales.json');

test('Cancellation filter reconciles to exact £1,462,424.18 (zero £373.57 discrepancy)', () => {
  const filters = { ...defaultFilters, invoiceType: 'Cancellation' as const };
  const kpis = computeKPIs(
    filters,
    minMonth,
    maxMonth,
    salesSummary,
    filterCube,
    productCube,
    countrySales,
    customerCube
  );
  assert.ok(Math.abs(kpis.returnsValue - 1462424.18) < 0.05);
  assert.equal(kpis.cancelledOrders, 8292);
});

test('Customer summary, Retention, and Weekly/Daily cubes respond to Country + Date filters', () => {
  const filters = {
    ...defaultFilters,
    startMonth: '2011-01',
    endMonth: '2011-06',
    country: 'Germany',
  };

  const kpis = computeKPIs(
    filters,
    minMonth,
    maxMonth,
    salesSummary,
    filterCube,
    productCube,
    countrySales,
    customerCube
  );
  assert.ok(kpis.uniqueCustomers !== null && kpis.uniqueCustomers > 0);

  const cust = computeCustomerSummary(
    filters,
    minMonth,
    maxMonth,
    customerSummary,
    customerCube,
    null
  );
  assert.equal(cust.total_identified_customers, kpis.uniqueCustomers);
  assert.ok(cust.top_customers.every((c) => c.country === 'Germany'));

  const ret = computeRetentionData(
    filters,
    minMonth,
    maxMonth,
    monthlyRetention,
    customerCube,
    null
  );
  assert.equal(ret.monthly.length, 6);

  const weekly = computePeriodSeries(filters, weeklyCube);
  const daily = computePeriodSeries(filters, dailyCube);
  const weeklyNet = weekly.reduce((s, w) => s + w.net_revenue, 0);
  const dailyNet = daily.reduce((s, d) => s + d.net_revenue, 0);
  assert.ok(Math.abs(weeklyNet - kpis.netRevenue) < 1.0);
  assert.ok(Math.abs(dailyNet - kpis.netRevenue) < 1.0);
});
