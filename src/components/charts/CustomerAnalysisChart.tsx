import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCompactCurrency, formatCurrency, formatNumber } from '@/lib/formatters';
import type { CustomerSummary } from '@/types/analytics';

interface CustomerAnalysisChartProps {
  data: CustomerSummary;
  isFiltered?: boolean;
}

export function CustomerAnalysisChart({ data, isFiltered = false }: CustomerAnalysisChartProps) {
  const [view, setView] = useState<'distribution' | 'top'>('distribution');

  const top10 = data.top_customers.slice(0, 10).map((c) => ({
    label: `${c.customer_id} (${c.country.slice(0, 3).toUpperCase()})`,
    net_revenue: c.net_revenue,
    orders: c.orders,
    country: c.country,
  }));

  return (
    <Card id="customers" className="col-span-1 lg:col-span-12">
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
        <div>
          <CardTitle>Customer Insights</CardTitle>
          <CardDescription>
            {formatNumber(data.total_identified_customers)} identified customers in current scope
            {!isFiltered && ' (5,878 with valid sales)'};{' '}
            {formatNumber(data.anonymous_transactions_excluded)} global anonymous rows excluded from customer-level metrics
          </CardDescription>
        </div>
        <div className="flex rounded-full border border-[#E9EAED] bg-[#F7F8F9] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setView('distribution')}
            className={`rounded-full px-3 py-1 font-medium transition ${
              view === 'distribution'
                ? 'bg-[#17191D] text-white shadow-xs'
                : 'text-[#777D85] hover:text-[#17191D]'
            }`}
          >
            Spend Tiers
          </button>
          <button
            type="button"
            onClick={() => setView('top')}
            className={`rounded-full px-3 py-1 font-medium transition ${
              view === 'top'
                ? 'bg-[#17191D] text-white shadow-xs'
                : 'text-[#777D85] hover:text-[#17191D]'
            }`}
          >
            Top 10 Customers
          </button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {view === 'distribution' ? (
              <BarChart
                data={data.spend_distribution}
                margin={{ top: 8, right: 16, left: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E9EAED" vertical={false} />
                <XAxis
                  dataKey="bucket"
                  tick={{ fontSize: 11, fill: '#777D85' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: '#777D85' }}
                  axisLine={false}
                  tickLine={false}
                  width={52}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tickFormatter={(v: number) => formatCompactCurrency(v)}
                  tick={{ fontSize: 11, fill: '#777D85' }}
                  axisLine={false}
                  tickLine={false}
                  width={64}
                />
                <Tooltip
                  formatter={(value: number, name: string) =>
                    name === 'Total Net Revenue' ? formatCurrency(value) : formatNumber(value)
                  }
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#E9EAED',
                    boxShadow: '0 8px 24px rgba(23,25,29,0.08)',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  yAxisId="left"
                  dataKey="customer_count"
                  name="Customers"
                  fill="#2563EB"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  yAxisId="right"
                  dataKey="total_net_revenue"
                  name="Total Net Revenue"
                  fill="#93C5FD"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            ) : (
              <BarChart
                data={top10}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E9EAED" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v: number) => formatCompactCurrency(v)}
                  tick={{ fontSize: 11, fill: '#777D85' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={108}
                  tick={{ fontSize: 11, fill: '#17191D' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#E9EAED',
                    boxShadow: '0 8px 24px rgba(23,25,29,0.08)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="net_revenue" name="Net Revenue" fill="#2563EB" radius={[0, 6, 6, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
