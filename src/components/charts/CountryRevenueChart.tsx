import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCompactCurrency, formatCurrency } from '@/lib/formatters';

interface CountryItem {
  country: string;
  net_revenue: number;
  gross_revenue: number;
  orders: number;
}

interface CountryRevenueChartProps {
  data: CountryItem[];
}

export function CountryRevenueChart({ data }: CountryRevenueChartProps) {
  const [excludeUk, setExcludeUk] = useState(false);

  const chartData = useMemo(() => {
    const filtered = excludeUk
      ? data.filter((d) => d.country !== 'United Kingdom')
      : data;
    return filtered.slice(0, 10);
  }, [data, excludeUk]);

  return (
    <Card id="countries" className="col-span-1 lg:col-span-4">
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
        <div>
          <CardTitle>Top Markets</CardTitle>
          <CardDescription>
            {excludeUk ? 'Excluding United Kingdom' : 'Top 10 countries by net revenue'}
          </CardDescription>
        </div>
        <button
          type="button"
          onClick={() => setExcludeUk((v) => !v)}
          className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${
            excludeUk
              ? 'border-[#2563EB]/30 bg-[#EAF1FF] text-[#2563EB]'
              : 'border-[#E9EAED] bg-[#F7F8F9] text-[#777D85] hover:text-[#17191D]'
          }`}
        >
          {excludeUk ? 'Include UK' : 'Exclude UK'}
        </button>
      </CardHeader>
      <CardContent>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 4, right: 12, left: 4, bottom: 4 }}
              barCategoryGap="24%"
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E9EAED" horizontal={false} />
              <XAxis
                type="number"
                tickFormatter={(v: number) => formatCompactCurrency(v)}
                tick={{ fontSize: 10.5, fill: '#777D85' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="country"
                width={98}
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
              <Bar dataKey="net_revenue" name="Net Revenue" radius={[0, 6, 6, 0]}>
                {chartData.map((entry, idx) => (
                  <Cell
                    key={entry.country}
                    fill={idx === 0 ? '#1D4ED8' : '#60A5FA'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
