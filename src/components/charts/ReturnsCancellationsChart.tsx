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
import { formatCompactCurrency, formatCurrency, formatMonthLabel } from '@/lib/formatters';
import type { MonthlySalesRow, SalesSummary } from '@/types/analytics';

interface ReturnsCancellationsChartProps {
  monthlyData: MonthlySalesRow[];
  returnsBreakdown: SalesSummary['returns_breakdown'];
  cancelledOrders: number;
}

export function ReturnsCancellationsChart({
  monthlyData,
  returnsBreakdown,
  cancelledOrders,
}: ReturnsCancellationsChartProps) {
  return (
    <Card className="col-span-1 lg:col-span-6">
      <CardHeader>
        <CardTitle>Returns & Cancellations</CardTitle>
        <CardDescription>
          {cancelledOrders.toLocaleString('en-GB')} cancelled invoices vs. gross sales ({returnsBreakdown.non_cancelled_negative_qty_zero_price_rows.toLocaleString('en-GB')} global zero-price adjustments excluded)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E9EAED" vertical={false} />
              <XAxis
                dataKey="month_year"
                tickFormatter={formatMonthLabel}
                tick={{ fontSize: 11, fill: '#777D85' }}
                axisLine={false}
                tickLine={false}
                minTickGap={16}
              />
              <YAxis
                tickFormatter={(v: number) => formatCompactCurrency(v)}
                tick={{ fontSize: 11, fill: '#777D85' }}
                axisLine={false}
                tickLine={false}
                width={64}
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
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="gross_revenue" name="Gross Sales" fill="#DCE1E7" radius={[4, 4, 0, 0]} />
              <Bar
                dataKey="returns_value"
                name="Returns / Cancellations"
                fill="#E879A5"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
