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

interface WeekdayItem {
  day: string;
  net_revenue: number;
  gross_revenue: number;
  orders: number;
}

interface WeekdaySalesChartProps {
  data: WeekdayItem[];
}

export function WeekdaySalesChart({ data }: WeekdaySalesChartProps) {
  const bestDay = useMemo(() => {
    return data.reduce<string | null>((best, cur) => {
      if (!best) return cur.day;
      const bestVal = data.find((d) => d.day === best)?.net_revenue ?? -Infinity;
      return cur.net_revenue > bestVal ? cur.day : best;
    }, null);
  }, [data]);

  return (
    <Card className="col-span-1 lg:col-span-4">
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
        <div>
          <CardTitle>Weekly Performance</CardTitle>
          <CardDescription>Net revenue by day of week</CardDescription>
        </div>
        {bestDay && (
          <span className="rounded-full bg-[#EAF1FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#245BE8]">
            Peak: {bestDay.slice(0, 3)}
          </span>
        )}
      </CardHeader>
      <CardContent>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E9EAED" vertical={false} />
              <XAxis
                dataKey="day"
                tickFormatter={(d: string) => d.slice(0, 3)}
                tick={{ fontSize: 11, fill: '#8A9099' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v: number) => formatCompactCurrency(v)}
                tick={{ fontSize: 10.5, fill: '#8A9099' }}
                axisLine={false}
                tickLine={false}
                width={58}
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
              <Bar dataKey="net_revenue" name="Net Revenue" radius={[6, 6, 0, 0]}>
                {data.map((entry) => (
                  <Cell
                    key={entry.day}
                    fill={entry.day === bestDay ? '#245BE8' : '#B9D8FF'}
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
