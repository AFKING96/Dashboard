import { useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { formatNumber } from '@/lib/formatters';

interface WeekdayCustomerItem {
  day: string;
  unique_customers: number;
}

interface CustomersMiniCardProps {
  uniqueSalesCustomers: number | null;
  weekdayCustomers: WeekdayCustomerItem[];
  repeatRatePct: number;
}

export function CustomersMiniCard({
  uniqueSalesCustomers,
  weekdayCustomers,
  repeatRatePct,
}: CustomersMiniCardProps) {
  const { peakDay, columns } = useMemo(() => {
    const maxCust = Math.max(...weekdayCustomers.map((d) => d.unique_customers), 1);
    let bestDay = weekdayCustomers[0]?.day ?? 'Thursday';
    let bestVal = -1;
    for (const d of weekdayCustomers) {
      if (d.unique_customers > bestVal) {
        bestVal = d.unique_customers;
        bestDay = d.day;
      }
    }
    const cols = weekdayCustomers.map((d) => {
      const ratio = d.unique_customers / maxCust;
      const dots = d.unique_customers === 0 ? 0 : Math.max(1, Math.round(ratio * 5));
      return {
        day: d.day,
        shortDay: d.day.slice(0, 3),
        unique_customers: d.unique_customers,
        dots,
        isPeak: d.day === bestDay,
      };
    });
    return { peakDay: bestDay, columns: cols };
  }, [weekdayCustomers]);

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-semibold tracking-tight text-[#17191D]">
              Customers
            </h3>
            <p className="text-[11px] text-[#777D85]">
              Identified sales accounts (excludes anonymous)
            </p>
          </div>
          <span className="rounded-full border border-[#E9EAED] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#17191D] shadow-2xs">
            Highest: <strong className="font-semibold">{peakDay.slice(0, 3)}</strong>
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div className="text-3xl font-semibold tracking-tight text-[#17191D] tabular-nums">
            {uniqueSalesCustomers !== null ? formatNumber(uniqueSalesCustomers) : 'N/A (Subset)'}
          </div>

          {/* Blue Dot-Matrix Visualization (real weekday identified customer activity) */}
          <div className="flex items-end gap-1.5" aria-label="Weekday customer activity matrix">
            {columns.map((col) => (
              <div
                key={col.day}
                title={`${col.day}: ${formatNumber(col.unique_customers)} unique identified customers`}
                className="flex flex-col items-center gap-1"
              >
                <div className="flex h-[52px] flex-col-reverse gap-1">
                  {Array.from({ length: col.dots }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-2 w-2 rounded-full ${
                        col.isPeak ? 'bg-[#2563EB]' : 'bg-[#93C5FD]'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[9px] font-medium text-[#777D85]">{col.shortDay}</span>
              </div>
            ))}
          </div>

          <div className="text-right">
            <div className="text-[11px] text-[#777D85]">Repeat (2+ orders)</div>
            <div className="mt-0.5 text-sm font-semibold text-[#2563EB] tabular-nums">
              {repeatRatePct.toFixed(1)}%
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
