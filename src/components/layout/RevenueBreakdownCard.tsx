import { Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency, formatNumber, formatPercent } from '@/lib/formatters';
import type { ComputedKPIs } from '@/types/analytics';

interface RevenueBreakdownCardProps {
  kpis: ComputedKPIs;
}

export function RevenueBreakdownCard({ kpis }: RevenueBreakdownCardProps) {
  const gross = Math.max(kpis.grossRevenue, 1);
  const netPct = Math.max(0, Math.min(100, (kpis.netRevenue / gross) * 100));
  const retPct = Math.max(0, Math.min(100, (kpis.returnsValue / gross) * 100));

  const rows = [
    {
      label: 'Gross Revenue',
      value: formatCurrency(kpis.grossRevenue),
      widthPct: kpis.grossRevenue > 0 ? 100 : 0,
      stripeStyle: {
        backgroundImage:
          'repeating-linear-gradient(-45deg, #20B486, #20B486 4px, #3CC89B 4px, #3CC89B 8px)',
      },
    },
    {
      label: 'Net Revenue',
      value: formatCurrency(kpis.netRevenue),
      widthPct: netPct,
      stripeStyle: {
        backgroundImage:
          'repeating-linear-gradient(-45deg, #245BE8, #245BE8 4px, #4F7FF0 4px, #4F7FF0 8px)',
      },
    },
    {
      label: 'Returns & Cancellations',
      value: formatCurrency(kpis.returnsValue),
      widthPct: retPct,
      stripeStyle: {
        backgroundImage:
          'repeating-linear-gradient(-45deg, #E85D91, #E85D91 4px, #F17CA7 4px, #F17CA7 8px)',
      },
    },
  ];

  return (
    <Card className="col-span-1 flex flex-col justify-between lg:col-span-4">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle>Revenue Breakdown</CardTitle>
          <span className="rounded-full bg-[#E8F6EF] px-2.5 py-0.5 text-[11px] font-semibold text-[#22A06B]">
            AOV {formatCurrency(kpis.aov)}
          </span>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between space-y-5">
        <div>
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="text-3xl font-semibold tracking-tight text-[#17191D] tabular-nums sm:text-[34px]">
              {formatCurrency(kpis.netRevenue)}
            </span>
            <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
              -{formatPercent(kpis.returnRatePct)} return impact
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#777D85]">
            Net sales after deducting {formatNumber(kpis.cancelledOrders)} cancelled invoices
          </p>
        </div>

        <div className="space-y-4">
          {rows.map((row) => (
            <div key={row.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#777D85]">{row.label}</span>
                <span className="font-semibold text-[#17191D] tabular-nums">{row.value}</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F1F3F5]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${row.widthPct}%`, ...row.stripeStyle }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-[#E9EAED] pt-3 text-xs text-[#777D85]">
          <span className="inline-flex items-center gap-1.5" title="Excludes anonymous transactions">
            <Users className="h-3.5 w-3.5 text-[#2563EB]" />
            Identified Sales Customers
          </span>
          <span className="font-semibold text-[#17191D] tabular-nums">
            {kpis.uniqueCustomers !== null
              ? formatNumber(kpis.uniqueCustomers)
              : 'N/A (Subset)'}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
