import { useMemo } from 'react';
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

interface TopProductItem {
  stock_code: string;
  description: string;
  net_revenue: number;
  gross_revenue: number;
  units_sold: number;
}

interface TopProductsChartProps {
  data: TopProductItem[];
}

export function TopProductsChart({ data }: TopProductsChartProps) {
  const chartData = useMemo(
    () =>
      data.slice(0, 10).map((item) => ({
        ...item,
        shortLabel:
          item.description.length > 26
            ? `${item.description.slice(0, 24)}…`
            : item.description,
      })),
    [data]
  );

  return (
    <Card id="products" className="col-span-1 lg:col-span-6">
      <CardHeader>
        <CardTitle>Top Products</CardTitle>
        <CardDescription>
          Top 10 products by net revenue (filtered scope covers Top 100 products; StockCode preserved for missing descriptions)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 6, bottom: 4 }}
              barCategoryGap="22%"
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
                dataKey="shortLabel"
                width={154}
                tick={{ fontSize: 10.5, fill: '#17191D' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value: number) => formatCurrency(value)}
                labelFormatter={(_, payload) => {
                  const row = payload?.[0]?.payload as TopProductItem | undefined;
                  return row ? `${row.stock_code}: ${row.description}` : '';
                }}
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
                    key={entry.stock_code}
                    fill={idx === 0 ? '#172554' : '#3B82F6'}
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
