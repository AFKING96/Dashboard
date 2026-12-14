import { useEffect, useMemo, useState } from 'react';
import { CustomerAnalysisChart } from '@/components/charts/CustomerAnalysisChart';
import { CustomersMiniCard } from '@/components/charts/CustomersMiniCard';
import { CountryRevenueChart } from '@/components/charts/CountryRevenueChart';
import { MonthlyRevenueChart } from '@/components/charts/MonthlyRevenueChart';
import { OrderCompletionFunnel } from '@/components/charts/OrderCompletionFunnel';
import { RetentionMiniCard } from '@/components/charts/RetentionMiniCard';
import { ReturnsCancellationsChart } from '@/components/charts/ReturnsCancellationsChart';
import { TopProductsChart } from '@/components/charts/TopProductsChart';
import { TransactionsMiniCard } from '@/components/charts/TransactionsMiniCard';
import { WeekdaySalesChart } from '@/components/charts/WeekdaySalesChart';
import { FilterBar } from '@/components/filters/FilterBar';
import { BusinessInsights } from '@/components/layout/BusinessInsights';
import { DatasetInfoSection } from '@/components/layout/DatasetInfoSection';
import { RevenueBreakdownCard } from '@/components/layout/RevenueBreakdownCard';
import { TopHeader, type NavSection } from '@/components/layout/TopHeader';
import { PivotTableSection } from '@/components/tables/PivotTableSection';
import { TransactionsTable } from '@/components/tables/TransactionsTable';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  computeCountrySeries,
  computeCustomerSummary,
  computeKPIs,
  computeMonthlySeries,
  computeRetentionData,
  computeTopProductsSeries,
  computeWeekdaySeries,
  isDefaultFilters,
} from '@/lib/calculations';
import type { ComparisonMode, DashboardFilters, Granularity } from '@/types/analytics';

const VALID_SECTIONS: NavSection[] = [
  'overview',
  'sales',
  'products',
  'customers',
  'countries',
  'transactions',
  'reports',
];

function getInitialSection(): NavSection {
  const hash = window.location.hash.replace('#', '') as NavSection;
  return VALID_SECTIONS.includes(hash) ? hash : 'overview';
}

const SECTION_META: Record<NavSection, { title: string; subtitle: string }> = {
  overview: {
    title: 'Overview',
    subtitle: 'Understand your retail performance across 2009–2011',
  },
  sales: {
    title: 'Sales Analytics',
    subtitle: 'Monthly revenue trends, order completion funnel, returns, and weekday performance',
  },
  products: {
    title: 'Product Analytics',
    subtitle: 'Top revenue-generating products (filtered scope covers Top 100 products)',
  },
  customers: {
    title: 'Customer Insights',
    subtitle: 'Identified customer spend tiers, repeat activity, and top accounts (anonymous rows excluded)',
  },
  countries: {
    title: 'Country Analytics',
    subtitle: 'Market-level net revenue and international distribution',
  },
  transactions: {
    title: 'Transactions Explorer',
    subtitle: 'Interactive table of the 5,000 most recent deduplicated transaction rows',
  },
  reports: {
    title: 'Reports & Data Quality',
    subtitle: 'Interactive pivot analysis, UCI dataset provenance, and cleaning audit',
  },
};

export function Dashboard() {
  const {
    loading,
    error,
    salesSummary,
    monthlySales,
    weeklySales,
    dailySales,
    monthlyRetention,
    countrySales,
    productSales,
    customerSummary,
    customerCube,
    productCustomerCube,
    loadProductCustomerCube,
    dataQuality,
    filterCube,
    productCube,
    transactionsSample,
  } = useDashboardData();

  const [activeSection, setActiveSection] = useState<NavSection>(getInitialSection);
  const [tableSearch, setTableSearch] = useState('');
  const [granularity, setGranularity] = useState<Granularity>('Monthly');
  const [comparisonMode, setComparisonMode] = useState<ComparisonMode>('previous');
  const [customCompareStart, setCustomCompareStart] = useState('2009-12');
  const [customCompareEnd, setCustomCompareEnd] = useState('2010-12');

  useEffect(() => {
    const onHashChange = () => {
      setActiveSection(getInitialSection());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const minMonth = monthlySales[0]?.month_year ?? '2009-12';
  const maxMonth = monthlySales[monthlySales.length - 1]?.month_year ?? '2011-12';

  const [filters, setFilters] = useState<DashboardFilters>({
    startMonth: minMonth,
    endMonth: maxMonth,
    country: 'ALL',
    stockCode: 'ALL',
    invoiceType: 'ALL',
  });

  useEffect(() => {
    if (monthlySales.length > 0) {
      setFilters((prev) => ({
        ...prev,
        startMonth: prev.startMonth || minMonth,
        endMonth: prev.endMonth || maxMonth,
      }));
    }
  }, [monthlySales.length, minMonth, maxMonth]);

  const isFiltered = useMemo(
    () => !isDefaultFilters(filters, minMonth, maxMonth),
    [filters, minMonth, maxMonth]
  );

  useEffect(() => {
    if (filters.stockCode !== 'ALL') {
      void loadProductCustomerCube();
    }
  }, [filters.stockCode, loadProductCustomerCube]);

  const kpis = useMemo(() => {
    if (!salesSummary) return null;
    return computeKPIs(
      filters,
      minMonth,
      maxMonth,
      salesSummary,
      filterCube,
      productCube,
      countrySales,
      customerCube,
      productCustomerCube
    );
  }, [
    filters,
    minMonth,
    maxMonth,
    salesSummary,
    filterCube,
    productCube,
    countrySales,
    customerCube,
    productCustomerCube,
  ]);

  const filteredCustomerSummary = useMemo(() => {
    if (!customerSummary) return null;
    return computeCustomerSummary(
      filters,
      minMonth,
      maxMonth,
      customerSummary,
      customerCube,
      productCustomerCube
    );
  }, [filters, minMonth, maxMonth, customerSummary, customerCube, productCustomerCube]);

  const filteredRetention = useMemo(() => {
    if (!monthlyRetention) return null;
    return computeRetentionData(
      filters,
      minMonth,
      maxMonth,
      monthlyRetention,
      customerCube,
      productCustomerCube
    );
  }, [filters, minMonth, maxMonth, monthlyRetention, customerCube, productCustomerCube]);

  // Compute comparison period window & real comparison KPIs
  const { comparisonDeltaOrders, comparisonLabel, previousPeriodLabel } = useMemo(() => {
    if (!salesSummary || !kpis) {
      return { comparisonDeltaOrders: null, comparisonLabel: null, previousPeriodLabel: null };
    }

    const monthList = monthlySales.map((m) => m.month_year);
    const startIdx = monthList.indexOf(filters.startMonth);
    const endIdx = monthList.indexOf(filters.endMonth);
    const span = startIdx >= 0 && endIdx >= startIdx ? endIdx - startIdx + 1 : 0;

    let prevStart: string | null = null;
    let prevEnd: string | null = null;
    if (startIdx > 0 && span > 0 && startIdx - span >= 0) {
      prevStart = monthList[startIdx - span];
      prevEnd = monthList[startIdx - 1];
    }
    const prevLabel = prevStart && prevEnd ? `${prevStart}–${prevEnd}` : null;

    if (comparisonMode === 'none') {
      return { comparisonDeltaOrders: null, comparisonLabel: null, previousPeriodLabel: prevLabel };
    }

    const targetStart = comparisonMode === 'custom' ? customCompareStart : prevStart;
    const targetEnd = comparisonMode === 'custom' ? customCompareEnd : prevEnd;

    if (!targetStart || !targetEnd) {
      return { comparisonDeltaOrders: null, comparisonLabel: null, previousPeriodLabel: prevLabel };
    }

    const compKpis = computeKPIs(
      { ...filters, startMonth: targetStart, endMonth: targetEnd },
      minMonth,
      maxMonth,
      salesSummary,
      filterCube,
      productCube,
      countrySales
    );

    return {
      comparisonDeltaOrders: kpis.orders - compKpis.orders,
      comparisonLabel: `${targetStart} → ${targetEnd}`,
      previousPeriodLabel: prevLabel,
    };
  }, [
    salesSummary,
    kpis,
    monthlySales,
    filters,
    comparisonMode,
    customCompareStart,
    customCompareEnd,
    minMonth,
    maxMonth,
    filterCube,
    productCube,
    countrySales,
  ]);

  const monthlySeries = useMemo(
    () =>
      computeMonthlySeries(
        filters,
        minMonth,
        maxMonth,
        monthlySales,
        filterCube,
        productCube
      ),
    [filters, minMonth, maxMonth, monthlySales, filterCube, productCube]
  );

  const countrySeries = useMemo(
    () =>
      computeCountrySeries(
        filters,
        minMonth,
        maxMonth,
        countrySales,
        filterCube,
        productCube
      ),
    [filters, minMonth, maxMonth, countrySales, filterCube, productCube]
  );

  const topProducts = useMemo(
    () =>
      computeTopProductsSeries(
        filters,
        minMonth,
        maxMonth,
        productSales,
        productCube
      ),
    [filters, minMonth, maxMonth, productSales, productCube]
  );

  const weekdaySeries = useMemo(() => {
    if (!salesSummary) return [];
    return computeWeekdaySeries(filters, minMonth, maxMonth, salesSummary, filterCube);
  }, [filters, minMonth, maxMonth, salesSummary, filterCube]);

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    if (window.location.hash !== `#${section}`) {
      window.history.pushState(null, '', `#${section}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#EDEFEF]">
        <div className="rounded-3xl border border-[#E9EAED] bg-white px-8 py-6 text-center shadow-sm">
          <div className="text-sm font-semibold text-[#17191D]">
            Loading Retail Analytics...
          </div>
          <p className="mt-1 text-xs text-[#777D85]">
            Reading processed UCI Online Retail II aggregates
          </p>
        </div>
      </div>
    );
  }

  if (
    error ||
    !salesSummary ||
    !filteredCustomerSummary ||
    !dataQuality ||
    !filteredRetention ||
    !kpis
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#EDEFEF] p-4">
        <div className="max-w-md rounded-3xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <h2 className="text-sm font-semibold text-rose-700">Failed to Load Dataset</h2>
          <p className="mt-1 text-xs text-[#777D85]">{error ?? 'Missing analytics files.'}</p>
        </div>
      </div>
    );
  }

  const handleReset = () => {
    setFilters({
      startMonth: minMonth,
      endMonth: maxMonth,
      country: 'ALL',
      stockCode: 'ALL',
      invoiceType: 'ALL',
    });
    setGranularity('Monthly');
    setComparisonMode('previous');
  };

  const sectionMeta = SECTION_META[activeSection];

  return (
    <div className="min-h-screen bg-[#F5F6F8] px-2 py-3 sm:px-5 sm:py-5 lg:px-8 lg:py-6">
      <div className="mx-auto max-w-[1400px] overflow-hidden rounded-[28px] border border-[#E9EAED] bg-[#F7F8FA] shadow-[0_12px_40px_rgba(17,24,39,0.06)]">
        <TopHeader
          activeSection={activeSection}
          onNavigate={handleNavigate}
          searchQuery={tableSearch}
          onSearchChange={setTableSearch}
          onSearchSubmit={() => handleNavigate('transactions')}
          dateRange={salesSummary.date_range}
        />

        <main className="space-y-5 px-4 py-6 sm:px-8 sm:py-7">
          {/* Page Header + ZENTRA Date Comparison Toolbar */}
          <section className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-[30px] font-semibold tracking-tight text-[#111827] sm:text-[34px]">
                  {sectionMeta.title}
                </h1>
                <button
                  type="button"
                  onClick={() => handleNavigate('reports')}
                  title="View Dataset Provenance & Quality Report"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#E9EAED] bg-white text-xs text-[#8A9099] shadow-2xs transition hover:text-[#111827]"
                >
                  ↗
                </button>
              </div>
              <p className="mt-0.5 text-xs text-[#8A9099]">
                {sectionMeta.subtitle} · {dataQuality.final_processed_rows.toLocaleString('en-GB')} deduplicated transaction rows
              </p>
            </div>

            <FilterBar
              filters={filters}
              onChange={setFilters}
              onReset={handleReset}
              isFiltered={isFiltered}
              months={monthlySales}
              countries={countrySales}
              products={productSales}
              granularity={granularity}
              onGranularityChange={setGranularity}
              comparisonMode={comparisonMode}
              onComparisonModeChange={setComparisonMode}
              customCompareStart={customCompareStart}
              customCompareEnd={customCompareEnd}
              onCustomCompareChange={(s, e) => {
                setCustomCompareStart(s);
                setCustomCompareEnd(e);
              }}
              previousPeriodLabel={previousPeriodLabel}
            />
          </section>

          {/* View-based Routing */}
          {activeSection === 'overview' && (
            <section aria-label="Overview Bento Grid" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Row 1: Sales Performance (2/3) + Revenue Breakdown (1/3) */}
              <MonthlyRevenueChart
                data={monthlySeries}
                weeklyData={weeklySales}
                dailyData={dailySales}
                granularity={granularity}
                filters={filters}
                kpis={kpis}
              />
              <RevenueBreakdownCard kpis={kpis} />

              {/* Row 2: ZENTRA 3-Column Bento Row (Retention 3 | Transactions+Customers 5 | Business Insights 4) */}
              <RetentionMiniCard
                data={filteredRetention}
                startMonth={filters.startMonth}
                endMonth={filters.endMonth}
              />
              <div className="col-span-1 flex flex-col justify-between gap-5 lg:col-span-5">
                <TransactionsMiniCard
                  validInvoices={kpis.orders}
                  weekdayData={weekdaySeries}
                  comparisonDelta={comparisonDeltaOrders}
                  comparisonLabel={comparisonLabel}
                />
                <CustomersMiniCard
                  uniqueSalesCustomers={kpis.uniqueCustomers}
                  weekdayCustomers={filteredRetention.weekday_customers}
                  repeatRatePct={filteredRetention.overall_repeat_rate_pct}
                />
              </div>
              <BusinessInsights
                monthlySeries={monthlySeries}
                countrySeries={countrySeries}
                topProducts={topProducts}
                totalNetRevenue={kpis.netRevenue}
              />

              {/* Row 3: Order Completion Funnel (Full Width) */}
              <OrderCompletionFunnel kpis={kpis} />

              {/* Row 4: Top Markets + Weekly Performance + Returns & Cancellations */}
              <CountryRevenueChart data={countrySeries} />
              <WeekdaySalesChart data={weekdaySeries} />
              <div className="col-span-1 lg:col-span-4">
                <ReturnsCancellationsChart
                  monthlyData={monthlySeries}
                  returnsBreakdown={salesSummary.returns_breakdown}
                  cancelledOrders={kpis.cancelledOrders}
                />
              </div>

              {/* Row 5: Top Products + Customer Insights */}
              <div className="col-span-1 lg:col-span-6">
                <TopProductsChart data={topProducts} />
              </div>
              <div className="col-span-1 lg:col-span-6">
                <CustomerAnalysisChart data={filteredCustomerSummary} isFiltered={isFiltered} />
              </div>
            </section>
          )}

          {activeSection === 'sales' && (
            <section aria-label="Sales Analytics" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <MonthlyRevenueChart
                data={monthlySeries}
                weeklyData={weeklySales}
                dailyData={dailySales}
                granularity={granularity}
                filters={filters}
                kpis={kpis}
              />
              <RevenueBreakdownCard kpis={kpis} />
              <OrderCompletionFunnel kpis={kpis} />
              <ReturnsCancellationsChart
                monthlyData={monthlySeries}
                returnsBreakdown={salesSummary.returns_breakdown}
                cancelledOrders={kpis.cancelledOrders}
              />
              <div className="col-span-1 lg:col-span-6">
                <WeekdaySalesChart data={weekdaySeries} />
              </div>
            </section>
          )}

          {activeSection === 'products' && (
            <section aria-label="Product Analytics" className="space-y-5">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="col-span-1 lg:col-span-12">
                  <TopProductsChart data={topProducts} />
                </div>
              </div>
              <PivotTableSection
                filters={filters}
                filterCube={filterCube}
                productCube={productCube}
                productSales={productSales}
                customerSummary={filteredCustomerSummary}
              />
            </section>
          )}

          {activeSection === 'customers' && (
            <section aria-label="Customer Analytics" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <RetentionMiniCard
                data={filteredRetention}
                startMonth={filters.startMonth}
                endMonth={filters.endMonth}
              />
              <div className="col-span-1 flex flex-col justify-between gap-5 lg:col-span-7">
                <CustomersMiniCard
                  uniqueSalesCustomers={kpis.uniqueCustomers}
                  weekdayCustomers={filteredRetention.weekday_customers}
                  repeatRatePct={filteredRetention.overall_repeat_rate_pct}
                />
                <RevenueBreakdownCard kpis={kpis} />
              </div>
              <CustomerAnalysisChart data={filteredCustomerSummary} isFiltered={isFiltered} />
            </section>
          )}

          {activeSection === 'countries' && (
            <section aria-label="Country Analytics" className="space-y-5">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="col-span-1 lg:col-span-12">
                  <CountryRevenueChart data={countrySeries} />
                </div>
              </div>
              <PivotTableSection
                filters={filters}
                filterCube={filterCube}
                productCube={productCube}
                productSales={productSales}
                customerSummary={filteredCustomerSummary}
              />
            </section>
          )}

          {activeSection === 'transactions' && (
            <TransactionsTable
              data={transactionsSample}
              filters={filters}
              totalProcessedRows={dataQuality.final_processed_rows}
              searchQuery={tableSearch}
              onSearchQueryChange={setTableSearch}
            />
          )}

          {activeSection === 'reports' && (
            <div className="space-y-5">
              <PivotTableSection
                filters={filters}
                filterCube={filterCube}
                productCube={productCube}
                productSales={productSales}
                customerSummary={filteredCustomerSummary}
              />
              <DatasetInfoSection quality={dataQuality} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
