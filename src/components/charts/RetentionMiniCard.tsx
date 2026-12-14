import { useMemo } from 'react';
import {
  Bar,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatMonthLabel, formatPercent } from '@/lib/formatters';
import type { MonthlyRetentionData } from '@/types/analytics';

interface RetentionMiniCardProps {
  data: MonthlyRetentionData;
  startMonth: string;
  endMonth: string;
}

export function RetentionMiniCard({
  data,
  startMonth,
  endMonth,
}: RetentionMiniCardProps) {
  const filteredSeries = useMemo(
    () =>
      data.monthly.filter(
        (m) => m.month_year >= startMonth && m.month_year <= endMonth
      ),
    [data.monthly, startMonth, endMonth]
  );

  const hasHistory = filteredSeries.some((m) => m.returning_customers > 0);
  const latest = filteredSeries[filteredSeries.length - 1];

  return (
    <Card className="col-span-1 flex flex-col justify-between lg:col-span-3">
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-1">
        <div>
          <CardTitle>Retention</CardTitle>
          <CardDescription>
            Monthly repeat-purchase rate (identified sales customers with prior-month orders)
          </CardDescription>
        </div>
        <span
          title={data.definition}
          className="shrink-0 rounded-full border border-[#E9EAED] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#17191D] shadow-2xs"
        >
          {latest ? formatPercent(latest.repeat_rate_pct) : '—'}
        </span>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between pt-2">
        {!hasHistory ? (
          <div className="flex h-[185px] items-center justify-center rounded-xl border border-dashed border-[#E9EAED] bg-[#FAFAFB] p-4 text-center text-xs text-[#777D85]">
            Baseline month (2009-12) has no prior purchase history in the dataset. Select a wider range to view monthly repeat activity.
          </div>
        ) : (
          <div className="h-[185px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={filteredSeries}
                margin={{ top: 10, right: 6, left: -24, bottom: 0 }}
              >
                <XAxis
                  dataKey="month_year"
                  tickFormatter={formatMonthLabel}
                  tick={{ fontSize: 10, fill: '#777D85' }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={18}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 10, fill: '#777D85' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: number, name: string) =>
                    name === 'Repeat Rate'
                      ? `${value.toFixed(1)}%`
                      : value.toLocaleString('en-GB')
                  }
                  labelFormatter={(lbl: string) => `Month: ${lbl}`}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#E9EAED',
                    boxShadow: '0 8px 24px rgba(23,25,29,0.08)',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="repeat_rate_pct"
                  name="Repeat Rate"
                  fill="#FCE7F3"
                  barSize={6}
                  radius={[2, 2, 0, 0]}
                />
                <Line
                  type="stepAfter"
                  dataKey="repeat_rate_pct"
                  name="Repeat Rate"
                  stroke="#DB2777"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: '#DB2777', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="mt-2 flex items-center justify-between border-t border-[#E9EAED] pt-2.5 text-[11px] text-[#777D85]">
          <span>Multi-order customers (2+ valid orders)</span>
          <span className="font-semibold text-[#17191D] tabular-nums">
            {formatPercent(data.overall_repeat_rate_pct)} ({data.overall_repeat_customers.toLocaleString('en-GB')})
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
