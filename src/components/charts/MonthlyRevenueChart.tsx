import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChevronDown, Package, ShoppingCart, TrendingUp, Wallet } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { computePeriodSeries } from '@/lib/calculations';
import {
  formatCompactCurrency,
  formatCurrency,
  formatMonthLabel,
  formatNumber,
} from '@/lib/formatters';
import type {
  ComputedKPIs,
  DashboardFilters,
  Granularity,
  MonthlySalesRow,
  PeriodSalesRow,
} from '@/types/analytics';

interface MonthlyRevenueChartProps {
  data: MonthlySalesRow[];
  weeklyData: PeriodSalesRow[];
  dailyData: PeriodSalesRow[];
  granularity: Granularity;
  filters: DashboardFilters;
  kpis: ComputedKPIs;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function MonthlyRevenueChart({
  data,
  weeklyData,
  dailyData,
  granularity,
  filters,
  kpis,
}: MonthlyRevenueChartProps) {
  const [yoyMode, setYoyMode] = useState(false);
  const hasProductFilter = filters.stockCode !== 'ALL';

  const yoyData = useMemo(() => {
    const byMonth = MONTH_NAMES.map((name, idx) => ({
      monthLabel: name,
      monthNum: idx + 1,
      y2010: null as number | null,
      y2011: null as number | null,
    }));

    for (const row of data) {
      const target = byMonth[row.month - 1];
      if (!target) continue;
      if (row.year === 2010) {
        target.y2010 = (target.y2010 ?? 0) + row.net_revenue;
      } else if (row.year === 2011) {
        target.y2011 = (target.y2011 ?? 0) + row.net_revenue;
      }
    }
    return byMonth;
  }, [data]);

  const activeSeries = useMemo(() => {
    if (granularity === 'Monthly' || hasProductFilter) {
      return data.map((d) => ({
        label: d.month_year,
        gross_revenue: d.gross_revenue,
        net_revenue: d.net_revenue,
      }));
    }
    const source = granularity === 'Weekly' ? weeklyData : dailyData;
    return computePeriodSeries(filters, source);
  }, [granularity, hasProductFilter, data, weeklyData, dailyData, filters]);

  const compactKpis = [
    {
      label: 'Gross Revenue',
      value: formatCompactCurrency(kpis.grossRevenue),
      full: formatCurrency(kpis.grossRevenue),
      icon: Wallet,
      iconBg: 'bg-[#F3EEFF] text-[#7C3AED]',
    },
    {
      label: 'Net Revenue',
      value: formatCompactCurrency(kpis.netRevenue),
      full: formatCurrency(kpis.netRevenue),
      icon: TrendingUp,
      iconBg: 'bg-[#EAF1FF] text-[#245BE8]',
    },
    {
      label: 'Total Orders',
      value: formatNumber(kpis.orders),
      full: `${formatNumber(kpis.orders)} valid sales orders`,
      icon: ShoppingCart,
      iconBg: 'bg-[#EAF1FF] text-[#245BE8]',
    },
    {
      label: 'Units Sold',
      value: formatNumber(kpis.unitsSold),
      full: `${formatNumber(kpis.unitsSold)} valid sale units`,
      icon: Package,
      iconBg: 'bg-[#F3EEFF] text-[#7C3AED]',
    },
  ];

  return (
    <Card id="sales" className="col-span-1 lg:col-span-8">
      <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle className="text-base font-semibold text-[#111827]">
            Sales Performance
          </CardTitle>
          <CardDescription className="text-xs text-[#8A9099]">
            {hasProductFilter && granularity !== 'Monthly'
              ? 'Gross vs. Net Revenue over time (Monthly view active when Product filter is selected)'
              : 'Gross vs. Net Revenue over time'}
          </CardDescription>
        </div>

        {/* Comparison Dropdown */}
        <div className="relative inline-flex items-center self-start">
          <select
            aria-label="Sales comparison mode"
            value={yoyMode ? 'yoy' : 'timeline'}
            onChange={(e) => setYoyMode(e.target.value === 'yoy')}
            className="h-8 cursor-pointer appearance-none rounded-full border border-[#E9EAED] bg-[#F5F6F8] pr-7 pl-3 text-xs font-medium text-[#111827] transition hover:bg-[#EDEFF2] focus:border-[#245BE8] focus:outline-none"
          >
            <option value="timeline">Timeline (Gross vs. Net)</option>
            <option value="yoy">Compare 2010 vs 2011</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#8A9099]" />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Four Equal KPI Cards with Integrated Left Lucide Icons */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {compactKpis.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                title={item.full}
                className="flex items-center gap-3 rounded-xl border border-[#E9EAED] bg-[#FAFAFB] px-3.5 py-3 shadow-[0_1px_2px_rgba(17,24,39,0.03)] transition hover:border-[#D7DAE0]"
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.iconBg}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-base font-bold tracking-tight text-[#111827] tabular-nums sm:text-lg">
                    {item.value}
                  </div>
                  <div className="truncate text-[11px] font-medium text-[#8A9099]">
                    {item.label}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Full-Width Dual-Line Smooth Area Chart */}
        <div className="h-[265px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {yoyMode ? (
              <AreaChart data={yoyData} margin={{ top: 10, right: 14, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="optAYoy2010" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7C3AED" stopOpacity={0.14} />
                    <stop offset="100%" stopColor="#7C3AED" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="optAYoy2011" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#245BE8" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="#245BE8" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9EAED" vertical={false} />
                <XAxis
                  dataKey="monthLabel"
                  tick={{ fontSize: 11, fill: '#8A9099' }}
                  axisLine={{ stroke: '#E9EAED' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v: number) => formatCompactCurrency(v)}
                  tick={{ fontSize: 11, fill: '#8A9099' }}
                  axisLine={false}
                  tickLine={false}
                  width={62}
                />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#E9EAED',
                    boxShadow: '0 8px 24px rgba(17,24,39,0.08)',
                    fontSize: '12px',
                  }}
                />
                <Legend align="center" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Area
                  type="monotone"
                  dataKey="y2010"
                  name="2010 Net Revenue"
                  stroke="#7C3AED"
                  strokeWidth={2}
                  fill="url(#optAYoy2010)"
                  dot={{ r: 2.5, fill: '#7C3AED', strokeWidth: 0 }}
                  activeDot={{ r: 4.5, fill: '#7C3AED', stroke: '#FFFFFF', strokeWidth: 2 }}
                  connectNulls
                />
                <Area
                  type="monotone"
                  dataKey="y2011"
                  name="2011 Net Revenue"
                  stroke="#245BE8"
                  strokeWidth={2.5}
                  fill="url(#optAYoy2011)"
                  dot={{ r: 2.5, fill: '#245BE8', strokeWidth: 0 }}
                  activeDot={{ r: 4.5, fill: '#245BE8', stroke: '#FFFFFF', strokeWidth: 2 }}
                  connectNulls
                />
              </AreaChart>
            ) : (
              <AreaChart data={activeSeries} margin={{ top: 10, right: 14, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="optAGrossArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7C3AED" stopOpacity={0.14} />
                    <stop offset="100%" stopColor="#7C3AED" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="optANetArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#245BE8" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#B9D8FF" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9EAED" vertical={false} />
                <XAxis
                  dataKey="label"
                  tickFormatter={(v: string) =>
                    granularity === 'Monthly' || hasProductFilter ? formatMonthLabel(v) : v.slice(2)
                  }
                  tick={{ fontSize: 11, fill: '#8A9099' }}
                  axisLine={{ stroke: '#E9EAED' }}
                  tickLine={false}
                  minTickGap={20}
                />
                <YAxis
                  tickFormatter={(v: number) => formatCompactCurrency(v)}
                  tick={{ fontSize: 11, fill: '#8A9099' }}
                  axisLine={false}
                  tickLine={false}
                  width={62}
                />
                <Tooltip
                  labelFormatter={(lbl: string) => `${granularity}: ${lbl}`}
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#E9EAED',
                    boxShadow: '0 8px 24px rgba(17,24,39,0.08)',
                    fontSize: '12px',
                  }}
                />
                <Legend align="center" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Area
                  type="monotone"
                  dataKey="gross_revenue"
                  name="Gross Revenue"
                  stroke="#7C3AED"
                  strokeWidth={2}
                  fill="url(#optAGrossArea)"
                  dot={
                    granularity === 'Monthly' || hasProductFilter
                      ? { r: 2.5, fill: '#7C3AED', strokeWidth: 0 }
                      : false
                  }
                  activeDot={{ r: 4.5, fill: '#7C3AED', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="net_revenue"
                  name="Net Revenue"
                  stroke="#245BE8"
                  strokeWidth={2.5}
                  fill="url(#optANetArea)"
                  dot={
                    granularity === 'Monthly' || hasProductFilter
                      ? { r: 2.5, fill: '#245BE8', strokeWidth: 0 }
                      : false
                  }
                  activeDot={{ r: 4.5, fill: '#245BE8', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
