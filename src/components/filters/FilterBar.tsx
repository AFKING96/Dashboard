import { useState } from 'react';
import { Calendar, ChevronDown, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type {
  ComparisonMode,
  CountrySalesRow,
  DashboardFilters,
  Granularity,
  InvoiceType,
  MonthlySalesRow,
  ProductSalesRow,
} from '@/types/analytics';

interface FilterBarProps {
  filters: DashboardFilters;
  onChange: (next: DashboardFilters) => void;
  onReset: () => void;
  isFiltered: boolean;
  months: MonthlySalesRow[];
  countries: CountrySalesRow[];
  products: ProductSalesRow[];
  granularity: Granularity;
  onGranularityChange: (g: Granularity) => void;
  comparisonMode: ComparisonMode;
  onComparisonModeChange: (mode: ComparisonMode) => void;
  customCompareStart: string;
  customCompareEnd: string;
  onCustomCompareChange: (start: string, end: string) => void;
  previousPeriodLabel: string | null;
}

const INVOICE_TYPES: Array<'ALL' | InvoiceType> = [
  'ALL',
  'Sale',
  'Cancellation',
  'Adjustment / Zero-Price',
];

export function FilterBar({
  filters,
  onChange,
  onReset,
  isFiltered,
  months,
  countries,
  products,
  granularity,
  onGranularityChange,
  comparisonMode,
  onComparisonModeChange,
  customCompareStart,
  customCompareEnd,
  onCustomCompareChange,
  previousPeriodLabel,
}: FilterBarProps) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const monthOptions = months.map((m) => m.month_year);

  const activeAdvancedCount =
    (filters.country !== 'ALL' ? 1 : 0) +
    (filters.stockCode !== 'ALL' ? 1 : 0) +
    (filters.invoiceType !== 'ALL' ? 1 : 0);

  return (
    <div className="relative flex flex-wrap items-center gap-2">
      {/* IMAGE 2 Target Pill: Date Range + "compared to" + Comparison Period */}
      <div className="flex flex-wrap items-center rounded-full border border-[#E9EAED] bg-white px-3 py-1 text-xs shadow-[0_1px_3px_rgba(23,25,29,0.04)]">
        {/* Primary Date Range */}
        <div className="flex items-center gap-1.5 pr-2.5">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-[#777D85]" />
          <div className="relative flex items-center">
            <select
              aria-label="Start Month"
              value={filters.startMonth}
              onChange={(e) => {
                const startMonth = e.target.value;
                onChange({
                  ...filters,
                  startMonth,
                  endMonth: startMonth > filters.endMonth ? startMonth : filters.endMonth,
                });
              }}
              className="cursor-pointer appearance-none bg-transparent pr-3.5 font-medium text-[#17191D] focus:outline-none"
            >
              {monthOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-0 h-3 w-3 text-[#777D85]" />
          </div>

          <span className="text-[#777D85]">→</span>

          <div className="relative flex items-center">
            <select
              aria-label="End Month"
              value={filters.endMonth}
              onChange={(e) => {
                const endMonth = e.target.value;
                onChange({
                  ...filters,
                  endMonth,
                  startMonth: endMonth < filters.startMonth ? endMonth : filters.startMonth,
                });
              }}
              className="cursor-pointer appearance-none bg-transparent pr-3.5 font-medium text-[#17191D] focus:outline-none"
            >
              {monthOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-0 h-3 w-3 text-[#777D85]" />
          </div>
        </div>

        {/* "compared to" divider */}
        <span className="hidden border-l border-[#E9EAED] px-2.5 text-[11px] text-[#777D85] sm:inline">
          compared to
        </span>

        {/* Comparison Period Selector */}
        <div className="flex items-center gap-1.5 border-l border-[#E9EAED] pl-2.5 sm:border-l-0 sm:pl-0">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-[#777D85]" />
          <div className="relative flex items-center">
            <select
              aria-label="Comparison Period"
              value={comparisonMode}
              onChange={(e) => onComparisonModeChange(e.target.value as ComparisonMode)}
              className="cursor-pointer appearance-none bg-transparent pr-4 font-medium text-[#17191D] focus:outline-none"
            >
              <option value="previous">
                {previousPeriodLabel ? `Prev (${previousPeriodLabel})` : 'Previous Period'}
              </option>
              <option value="custom">Custom Period</option>
              <option value="none">No Comparison</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-0 h-3 w-3 text-[#777D85]" />
          </div>
        </div>
      </div>

      {/* Custom Comparison Date Range (shown when Custom Period is active) */}
      {comparisonMode === 'custom' && (
        <div className="flex items-center gap-1.5 rounded-full border border-[#2563EB]/30 bg-[#EAF1FF]/60 px-3 py-1 text-xs">
          <span className="text-[11px] font-medium text-[#2563EB]">vs</span>
          <select
            aria-label="Custom Comparison Start Month"
            value={customCompareStart}
            onChange={(e) => {
              const s = e.target.value;
              onCustomCompareChange(s, s > customCompareEnd ? s : customCompareEnd);
            }}
            className="cursor-pointer bg-transparent font-medium text-[#17191D] focus:outline-none"
          >
            {monthOptions.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <span className="text-[#777D85]">→</span>
          <select
            aria-label="Custom Comparison End Month"
            value={customCompareEnd}
            onChange={(e) => {
              const end = e.target.value;
              onCustomCompareChange(end < customCompareStart ? end : customCompareStart, end);
            }}
            className="cursor-pointer bg-transparent font-medium text-[#17191D] focus:outline-none"
          >
            {monthOptions.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Granularity Pill (Daily / Weekly / Monthly) */}
      <div className="relative flex items-center rounded-full border border-[#E9EAED] bg-white px-3 py-1 text-xs shadow-[0_1px_3px_rgba(23,25,29,0.04)]">
        <select
          aria-label="Granularity"
          value={granularity}
          onChange={(e) => onGranularityChange(e.target.value as Granularity)}
          className="cursor-pointer appearance-none bg-transparent pr-4 font-medium text-[#17191D] focus:outline-none"
        >
          <option value="Monthly">Monthly</option>
          <option value="Weekly">Weekly</option>
          <option value="Daily">Daily</option>
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 h-3 w-3 text-[#777D85]" />
      </div>

      {/* Filters Pill Button */}
      <button
        type="button"
        onClick={() => setPopoverOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium shadow-[0_1px_3px_rgba(23,25,29,0.04)] transition ${
          popoverOpen || activeAdvancedCount > 0
            ? 'border-[#2563EB]/30 bg-[#EAF1FF] text-[#2563EB]'
            : 'border-[#E9EAED] bg-white text-[#17191D] hover:bg-[#F7F8F9]'
        }`}
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
        <span>Filters</span>
        {activeAdvancedCount > 0 && (
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#2563EB] text-[10px] font-semibold text-white">
            {activeAdvancedCount}
          </span>
        )}
      </button>

      {isFiltered && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 rounded-full border border-[#E9EAED] bg-white px-2.5 py-1.5 text-xs font-medium text-[#777D85] transition hover:bg-[#F7F8F9] hover:text-[#17191D]"
        >
          <RotateCcw className="h-3 w-3" />
          Clear All
        </button>
      )}

      {/* Floating Filter Popover */}
      {popoverOpen && (
        <div className="absolute top-full right-0 z-40 mt-2 w-80 rounded-2xl border border-[#E9EAED] bg-white p-4 shadow-[0_12px_36px_rgba(23,25,29,0.12)] sm:w-96">
          <div className="flex items-center justify-between border-b border-[#E9EAED] pb-2.5">
            <span className="text-xs font-semibold text-[#17191D]">Filter Analytics</span>
            <button
              type="button"
              onClick={() => setPopoverOpen(false)}
              aria-label="Close filter panel"
              className="rounded-lg p-1 text-[#777D85] hover:bg-[#F5F6F8] hover:text-[#17191D]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 space-y-3">
            <div>
              <label
                htmlFor="filter-country"
                className="mb-1 block text-[11px] font-medium text-[#777D85]"
              >
                Country
              </label>
              <select
                id="filter-country"
                value={filters.country}
                onChange={(e) => onChange({ ...filters, country: e.target.value })}
                className="h-9 w-full rounded-xl border border-[#E9EAED] bg-[#F7F8F9] px-2.5 text-xs text-[#17191D] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              >
                <option value="ALL">All Countries ({countries.length})</option>
                {countries.map((c) => (
                  <option key={c.country} value={c.country}>
                    {c.country}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-product"
                className="mb-1 block text-[11px] font-medium text-[#777D85]"
              >
                Product (Top 100 by Net Revenue)
              </label>
              <select
                id="filter-product"
                value={filters.stockCode}
                onChange={(e) => onChange({ ...filters, stockCode: e.target.value })}
                className="h-9 w-full rounded-xl border border-[#E9EAED] bg-[#F7F8F9] px-2.5 text-xs text-[#17191D] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              >
                <option value="ALL">All Products</option>
                {products.slice(0, 100).map((p) => (
                  <option key={p.stock_code} value={p.stock_code}>
                    {p.stock_code} — {p.description.slice(0, 32)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-invoice-type"
                className="mb-1 block text-[11px] font-medium text-[#777D85]"
              >
                Invoice Type
              </label>
              <select
                id="filter-invoice-type"
                value={filters.invoiceType}
                onChange={(e) =>
                  onChange({
                    ...filters,
                    invoiceType: e.target.value as DashboardFilters['invoiceType'],
                  })
                }
                className="h-9 w-full rounded-xl border border-[#E9EAED] bg-[#F7F8F9] px-2.5 text-xs text-[#17191D] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              >
                {INVOICE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t === 'ALL' ? 'All Transaction Types' : t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[#E9EAED] pt-3">
            <button
              type="button"
              onClick={() => {
                onReset();
                setPopoverOpen(false);
              }}
              className="text-xs font-medium text-[#777D85] hover:text-[#17191D]"
            >
              Reset all
            </button>
            <button
              type="button"
              onClick={() => setPopoverOpen(false)}
              className="rounded-xl bg-[#17191D] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#2A2E35]"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Active Advanced Filter Badges */}
      {activeAdvancedCount > 0 && (
        <div className="flex w-full flex-wrap items-center gap-1.5 pt-1 lg:w-auto">
          {filters.country !== 'ALL' && <Badge variant="default">{filters.country}</Badge>}
          {filters.stockCode !== 'ALL' && <Badge variant="default">SKU: {filters.stockCode}</Badge>}
          {filters.invoiceType !== 'ALL' && (
            <Badge variant="default">{filters.invoiceType}</Badge>
          )}
        </div>
      )}
    </div>
  );
}
