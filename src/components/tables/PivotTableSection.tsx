import { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  computePivotTable,
  type PivotAggregation,
  type PivotDimension,
  type PivotMetric,
} from '@/lib/calculations';
import { formatCurrency, formatNumber } from '@/lib/formatters';
import type {
  CustomerSummary,
  DashboardFilters,
  FilterCubeRow,
  ProductCubeRow,
  ProductSalesRow,
} from '@/types/analytics';

interface PivotTableSectionProps {
  filters: DashboardFilters;
  filterCube: FilterCubeRow[];
  productCube: ProductCubeRow[];
  productSales: ProductSalesRow[];
  customerSummary: CustomerSummary;
}

export function PivotTableSection({
  filters,
  filterCube,
  productCube,
  productSales,
  customerSummary,
}: PivotTableSectionProps) {
  const [dimension, setDimension] = useState<PivotDimension>('country');
  const [metric, setMetric] = useState<PivotMetric>('revenue');
  const [aggregation, setAggregation] = useState<PivotAggregation>('sum');

  const rows = useMemo(
    () =>
      computePivotTable(
        dimension,
        metric,
        aggregation,
        filters,
        filterCube,
        productCube,
        productSales,
        customerSummary
      ),
    [
      dimension,
      metric,
      aggregation,
      filters,
      filterCube,
      productCube,
      productSales,
      customerSummary,
    ]
  );

  const formatMetricValue = (val: number) => {
    if (aggregation === 'count' || metric !== 'revenue') {
      return aggregation === 'avg' ? val.toFixed(2) : formatNumber(val);
    }
    return formatCurrency(val);
  };

  return (
    <Card id="pivot-analysis">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Pivot Analysis</CardTitle>
          <CardDescription>
            Slice aggregated dataset metrics by dimension, measure, and aggregation function
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1.5 text-[#777D85]">
            <span>Rows:</span>
            <select
              value={dimension}
              onChange={(e) => setDimension(e.target.value as PivotDimension)}
              className="h-8 rounded-full border border-[#E9EAED] bg-[#F7F8F9] px-3 text-[#17191D] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            >
              <option value="country">Country</option>
              <option value="product">Product (Top 100)</option>
              <option value="year">Year</option>
              <option value="month">Month</option>
              <option value="customer">Customer ID (Top 100)</option>
            </select>
          </label>

          <label className="flex items-center gap-1.5 text-[#777D85]">
            <span>Value:</span>
            <select
              value={metric}
              onChange={(e) => setMetric(e.target.value as PivotMetric)}
              className="h-8 rounded-full border border-[#E9EAED] bg-[#F7F8F9] px-3 text-[#17191D] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            >
              <option value="revenue">Revenue</option>
              <option value="quantity">Quantity</option>
              <option value="invoices">Invoice Count</option>
            </select>
          </label>

          <label className="flex items-center gap-1.5 text-[#777D85]">
            <span>Agg:</span>
            <select
              value={aggregation}
              onChange={(e) => setAggregation(e.target.value as PivotAggregation)}
              className="h-8 rounded-full border border-[#E9EAED] bg-[#F7F8F9] px-3 text-[#17191D] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            >
              <option value="sum">Sum</option>
              <option value="count">Row Count</option>
              <option value="avg">Average</option>
            </select>
          </label>
        </div>
      </CardHeader>

      <CardContent>
        <div className="max-h-[360px] overflow-auto rounded-xl border border-[#E9EAED]">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-[#F7F8F9] text-[#777D85]">
              <tr className="border-b border-[#E9EAED]">
                <th className="px-4 py-2.5 font-semibold capitalize">{dimension}</th>
                <th className="px-4 py-2.5 text-right font-semibold">
                  {aggregation.toUpperCase()} ({metric})
                </th>
                <th className="px-4 py-2.5 text-right font-semibold">Net Revenue</th>
                <th className="px-4 py-2.5 text-right font-semibold">Quantity</th>
                <th className="px-4 py-2.5 text-right font-semibold">Invoices</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9EAED]/70">
              {rows.slice(0, 50).map((row) => (
                <tr key={row.dimensionKey} className="transition hover:bg-[#F7F8F9]">
                  <td className="max-w-[320px] truncate px-4 py-2.5 font-medium text-[#17191D]">
                    {row.dimensionLabel}
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold text-[#2563EB] tabular-nums">
                    {formatMetricValue(row.value)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-[#17191D] tabular-nums">
                    {formatCurrency(row.revenue)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-[#777D85] tabular-nums">
                    {formatNumber(row.quantity)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-[#777D85] tabular-nums">
                    {formatNumber(row.invoices)}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#777D85]">
                    No pivot records match the active filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {rows.length > 50 && (
          <p className="mt-2.5 text-[11px] text-[#777D85]">
            Showing top 50 of {rows.length} grouped rows.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
