import { useState } from 'react';
import { CheckCircle, CheckCircle2, XCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatNumber, formatPercent } from '@/lib/formatters';
import type { ComputedKPIs } from '@/types/analytics';

interface OrderCompletionFunnelProps {
  kpis: ComputedKPIs;
}

type FunnelStageKey = 'total' | 'valid' | 'cancelled';

function roundedTrapezoidPath(
  topLeftX: number,
  topRightX: number,
  bottomRightX: number,
  bottomLeftX: number,
  topY: number,
  bottomY: number,
  r = 9
): string {
  return [
    `M ${topLeftX + r} ${topY}`,
    `L ${topRightX - r} ${topY}`,
    `Q ${topRightX} ${topY} ${topRightX - 3} ${topY + r}`,
    `L ${bottomRightX + 3} ${bottomY - r}`,
    `Q ${bottomRightX} ${bottomY} ${bottomRightX - r} ${bottomY}`,
    `L ${bottomLeftX + r} ${bottomY}`,
    `Q ${bottomLeftX} ${bottomY} ${bottomLeftX - 3} ${bottomY - r}`,
    `L ${topLeftX + 3} ${topY + r}`,
    `Q ${topLeftX} ${topY} ${topLeftX + r} ${topY}`,
    'Z',
  ].join(' ');
}

export function OrderCompletionFunnel({ kpis }: OrderCompletionFunnelProps) {
  const [activeStage, setActiveStage] = useState<FunnelStageKey>('valid');

  const validInvoices = kpis.orders;
  const cancelledInvoices = kpis.cancelledOrders;
  const totalInvoices = validInvoices + cancelledInvoices;

  const completionRate = totalInvoices > 0 ? (validInvoices / totalInvoices) * 100 : 0;
  const cancellationRate = totalInvoices > 0 ? (cancelledInvoices / totalInvoices) * 100 : 0;

  // Three centered, vertically stacked trapezoids with decreasing widths
  const s1Path = roundedTrapezoidPath(16, 364, 326, 54, 6, 72, 9);
  const s2Path = roundedTrapezoidPath(54, 326, 286, 94, 80, 146, 9);
  const s3Path = roundedTrapezoidPath(94, 286, 254, 126, 154, 214, 9);

  const summaryRows = [
    {
      key: 'total' as const,
      label: 'Total Invoices',
      value: formatNumber(totalInvoices),
      pct: '100.00%',
      icon: CheckCircle2,
      iconClass: 'text-[#64748B]',
      badgeClass: 'bg-[#F1F5F9] text-[#111827]',
    },
    {
      key: 'valid' as const,
      label: 'Valid Sales Invoices',
      value: formatNumber(validInvoices),
      pct: formatPercent(completionRate),
      icon: CheckCircle,
      iconClass: 'text-[#245BE8]',
      badgeClass: 'bg-[#EAF1FF] text-[#245BE8]',
    },
    {
      key: 'cancelled' as const,
      label: 'Cancelled (Separate)',
      value: formatNumber(cancelledInvoices),
      pct: formatPercent(cancellationRate),
      icon: XCircle,
      iconClass: 'text-[#E85D91]',
      badgeClass: 'bg-rose-50 text-[#E85D91]',
    },
  ];

  return (
    <Card className="col-span-1 overflow-hidden lg:col-span-12">
      <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle className="text-base font-semibold text-[#111827]">
            Order Completion Funnel
          </CardTitle>
          <CardDescription className="text-xs text-[#8A9099]">
            Distinct invoice-level completion vs. separate cancellation outcome
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-[#EAF1FF] px-3 py-1 text-[11px] font-semibold text-[#245BE8]">
            Completion: {formatPercent(completionRate)}
          </span>
          <span className="rounded-full bg-rose-50 px-3 py-1 text-[11px] font-semibold text-[#E85D91]">
            Cancelled: {formatPercent(cancellationRate)}
          </span>
        </div>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          {/* LEFT: Three Vertically Stacked Centered Trapezoids */}
          <div className="flex justify-center lg:col-span-6">
            <svg
              viewBox="0 0 380 222"
              className="h-auto w-full max-w-[420px] select-none"
              role="img"
              aria-label="Order Completion Funnel showing Total Invoices, Valid Sales Invoices, and Cancelled Outcomes"
            >
              <defs>
                <linearGradient id="optAFunnel1" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#1E40AF" />
                  <stop offset="100%" stopColor="#245BE8" />
                </linearGradient>
                <linearGradient id="optAFunnel2" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#60A5FA" />
                </linearGradient>
                <linearGradient id="optAFunnel3" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#EC4899" />
                  <stop offset="100%" stopColor="#F472B6" />
                </linearGradient>
                <filter id="optAFunnelShadow" x="-6%" y="-6%" width="112%" height="118%">
                  <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#111827" floodOpacity="0.1" />
                </filter>
              </defs>

              {/* Stage 1: Total Invoices */}
              <g
                onClick={() => setActiveStage('total')}
                className="cursor-pointer transition-opacity hover:opacity-95"
                filter="url(#optAFunnelShadow)"
              >
                <path
                  d={s1Path}
                  fill="url(#optAFunnel1)"
                  stroke={activeStage === 'total' ? '#111827' : 'transparent'}
                  strokeWidth="1.5"
                />
                <text x="190" y="39" textAnchor="middle" fill="#FFFFFF" fontSize="21" fontWeight="700">
                  {formatNumber(totalInvoices)}
                </text>
                <text x="190" y="57" textAnchor="middle" fill="#DBEAFE" fontSize="10.5" fontWeight="500">
                  Total Invoices
                </text>
              </g>

              {/* Stage 2: Valid Sales Invoices */}
              <g
                onClick={() => setActiveStage('valid')}
                className="cursor-pointer transition-opacity hover:opacity-95"
                filter="url(#optAFunnelShadow)"
              >
                <path
                  d={s2Path}
                  fill="url(#optAFunnel2)"
                  stroke={activeStage === 'valid' ? '#111827' : 'transparent'}
                  strokeWidth="1.5"
                />
                <text x="190" y="113" textAnchor="middle" fill="#FFFFFF" fontSize="21" fontWeight="700">
                  {formatNumber(validInvoices)}
                </text>
                <text x="190" y="131" textAnchor="middle" fill="#EFF6FF" fontSize="10.5" fontWeight="500">
                  Valid Sales Invoices
                </text>
              </g>

              {/* Stage 3: Cancelled (Separate Outcome) */}
              <g
                onClick={() => setActiveStage('cancelled')}
                className="cursor-pointer transition-opacity hover:opacity-95"
                filter="url(#optAFunnelShadow)"
              >
                <path
                  d={s3Path}
                  fill="url(#optAFunnel3)"
                  stroke={activeStage === 'cancelled' ? '#111827' : 'transparent'}
                  strokeWidth="1.5"
                />
                <text x="190" y="185" textAnchor="middle" fill="#FFFFFF" fontSize="19" fontWeight="700">
                  {formatNumber(cancelledInvoices)}
                </text>
                <text x="190" y="202" textAnchor="middle" fill="#FCE7F3" fontSize="10.5" fontWeight="500">
                  Cancelled
                </text>
              </g>
            </svg>
          </div>

          {/* RIGHT: Three Separate Information Rows */}
          <div className="lg:col-span-6">
            <div className="divide-y divide-[#E9EAED] rounded-2xl border border-[#E9EAED] bg-[#FAFAFB] shadow-[0_1px_3px_rgba(17,24,39,0.03)]">
              {summaryRows.map((row) => {
                const Icon = row.icon;
                const isSelected = activeStage === row.key;
                return (
                  <button
                    key={row.key}
                    type="button"
                    onClick={() => setActiveStage(row.key)}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition first:rounded-t-2xl last:rounded-b-2xl ${
                      isSelected ? 'bg-white' : 'hover:bg-white/70'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`h-5 w-5 shrink-0 ${row.iconClass}`} />
                      <div>
                        <div className="text-xs font-medium text-[#8A9099]">{row.label}</div>
                        <div className="mt-0.5 text-lg font-bold tracking-tight text-[#111827] tabular-nums">
                          {row.value}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${row.badgeClass}`}
                    >
                      {row.pct}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="mt-2.5 text-[11px] text-[#8A9099]">
              Cancelled ("C"-prefixed) invoices are a separate outcome derived from the same{' '}
              {formatNumber(totalInvoices)}-invoice population, not a sequential post-sale stage.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
