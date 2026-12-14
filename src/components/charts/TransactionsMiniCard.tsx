import { useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { formatNumber } from '@/lib/formatters';

interface WeekdayItem {
  day: string;
  orders: number;
}

interface TransactionsMiniCardProps {
  validInvoices: number;
  weekdayData: WeekdayItem[];
  comparisonDelta: number | null;
  comparisonLabel: string | null;
}

export function TransactionsMiniCard({
  validInvoices,
  weekdayData,
  comparisonDelta,
  comparisonLabel,
}: TransactionsMiniCardProps) {
  const { peakDay, columns } = useMemo(() => {
    const maxOrders = Math.max(...weekdayData.map((d) => d.orders), 1);
    let bestDay = weekdayData[0]?.day ?? 'Thursday';
    let bestVal = -1;
    for (const d of weekdayData) {
      if (d.orders > bestVal) {
        bestVal = d.orders;
        bestDay = d.day;
      }
    }
    const cols = weekdayData.map((d) => {
      const ratio = d.orders / maxOrders;
      const dots = d.orders === 0 ? 0 : Math.max(1, Math.round(ratio * 5));
      return {
        day: d.day,
        shortDay: d.day.slice(0, 3),
        orders: d.orders,
        dots,
        isPeak: d.day === bestDay,
      };
    });
    return { peakDay: bestDay, columns: cols };
  }, [weekdayData]);

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-semibold tracking-tight text-[#17191D]">
              Transactions
            </h3>
            <p className="text-[11px] text-[#777D85]">Distinct valid sales invoices</p>
          </div>
          <span className="rounded-full border border-[#E9EAED] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#17191D] shadow-2xs">
            Peak: <strong className="font-semibold">{peakDay.slice(0, 3)}</strong>
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div className="text-3xl font-semibold tracking-tight text-[#17191D] tabular-nums">
            {formatNumber(validInvoices)}
          </div>

          {/* Green Dot-Matrix Visualization (real weekday invoice activity) */}
          <div className="flex items-end gap-1.5" aria-label="Weekday invoice activity matrix">
            {columns.map((col) => (
              <div
                key={col.day}
                title={`${col.day}: ${formatNumber(col.orders)} valid invoices`}
                className="flex flex-col items-center gap-1"
              >
                <div className="flex h-[52px] flex-col-reverse gap-1">
                  {Array.from({ length: col.dots }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-2 w-2 rounded-full ${
                        col.isPeak ? 'bg-[#16A34A]' : 'bg-[#86EFAC]'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[9px] font-medium text-[#777D85]">{col.shortDay}</span>
              </div>
            ))}
          </div>

          <div className="text-right">
            <div className="text-[11px] text-[#777D85]">
              {comparisonLabel ? `vs ${comparisonLabel}` : 'Comparison'}
            </div>
            <div
              className={`mt-0.5 text-sm font-semibold tabular-nums ${
                comparisonDelta === null
                  ? 'text-[#777D85]'
                  : comparisonDelta >= 0
                  ? 'text-[#22A06B]'
                  : 'text-rose-600'
              }`}
            >
              {comparisonDelta === null
                ? 'Full range'
                : `${comparisonDelta >= 0 ? '+' : ''}${formatNumber(comparisonDelta)}`}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
