import { useState } from 'react';
import { ChevronLeft, ChevronRight, Lightbulb } from 'lucide-react';
import { formatCurrency, formatPercent } from '@/lib/formatters';
import type { MonthlySalesRow } from '@/types/analytics';

interface BusinessInsightsProps {
  monthlySeries: MonthlySalesRow[];
  countrySeries: Array<{ country: string; net_revenue: number }>;
  topProducts: Array<{ stock_code: string; description: string; net_revenue: number }>;
  totalNetRevenue: number;
}

export function BusinessInsights({
  monthlySeries,
  countrySeries,
  topProducts,
  totalNetRevenue,
}: BusinessInsightsProps) {
  const [activeIdx, setActiveIdx] = useState(0);

  const bestMonth = monthlySeries.reduce<MonthlySalesRow | null>(
    (best, cur) => (!best || cur.net_revenue > best.net_revenue ? cur : best),
    null
  );

  const bestCountry = countrySeries[0];
  const bestCountryShare =
    bestCountry && totalNetRevenue > 0 ? (bestCountry.net_revenue / totalNetRevenue) * 100 : 0;

  const topProduct = topProducts[0];

  const growthMonths = monthlySeries.filter((m) => m.mom_growth_pct !== null);
  const peakGrowthMonth = growthMonths.reduce<MonthlySalesRow | null>(
    (best, cur) =>
      !best || (cur.mom_growth_pct ?? -Infinity) > (best.mom_growth_pct ?? -Infinity) ? cur : best,
    null
  );

  const slides = [
    {
      label: 'Peak Revenue Month',
      hero: bestMonth ? formatCurrency(bestMonth.net_revenue) : '—',
      headline: bestMonth
        ? `${bestMonth.month_year} delivered the highest monthly net revenue.`
        : 'No monthly data available.',
      detail: bestMonth
        ? `Generated across ${bestMonth.orders.toLocaleString('en-GB')} valid sales orders in the selected period.`
        : 'Adjust filters to view monthly performance.',
    },
    {
      label: 'Leading Market',
      hero: bestCountry ? formatPercent(bestCountryShare) : '—',
      headline: bestCountry
        ? `${bestCountry.country} leads all markets in net revenue.`
        : 'No country data available.',
      detail: bestCountry
        ? `Contributed ${formatCurrency(bestCountry.net_revenue)} of total filtered net revenue.`
        : 'Adjust filters to view country performance.',
    },
    {
      label: 'Top Revenue Product',
      hero: topProduct ? formatCurrency(topProduct.net_revenue) : '—',
      headline: topProduct ? topProduct.description : 'No product data available.',
      detail: topProduct
        ? `StockCode ${topProduct.stock_code} ranks #1 by net revenue across the filtered scope.`
        : 'Adjust filters to view top products.',
    },
    {
      label: 'Strongest Monthly Growth',
      hero:
        peakGrowthMonth && peakGrowthMonth.mom_growth_pct !== null
          ? `+${formatPercent(peakGrowthMonth.mom_growth_pct)}`
          : '—',
      headline:
        peakGrowthMonth && peakGrowthMonth.mom_growth_pct !== null
          ? `Peak month-over-month expansion occurred in ${peakGrowthMonth.month_year}.`
          : 'Insufficient multi-month series.',
      detail:
        peakGrowthMonth && peakGrowthMonth.mom_growth_pct !== null
          ? `Net revenue reached ${formatCurrency(peakGrowthMonth.net_revenue)} in ${peakGrowthMonth.month_year}.`
          : 'Select at least two months to compute MoM growth.',
    },
  ];

  const current = slides[activeIdx % slides.length];

  return (
    <div className="relative col-span-1 flex flex-col justify-between overflow-hidden rounded-2xl border border-[#2563EB]/20 bg-gradient-to-br from-[#172554] via-[#1D4ED8] to-[#0F766E] p-6 text-white shadow-[0_10px_28px_rgba(37,99,235,0.18)] lg:col-span-4">
      {/* Subtle ZENTRA-inspired ambient glow */}
      <div className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-[#9B87F5]/30 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-10 right-8 h-36 w-36 rounded-full bg-[#F0A16B]/25 blur-2xl" />

      <div className="relative flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
          <Lightbulb className="h-3.5 w-3.5 text-[#F0A16B]" />
          Business Insights
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveIdx((i) => (i - 1 + slides.length) % slides.length)}
            aria-label="Previous insight"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setActiveIdx((i) => (i + 1) % slides.length)}
            aria-label="Next insight"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="relative my-5">
        <div className="text-[11px] font-medium tracking-wide text-blue-100 uppercase">
          {current.label}
        </div>
        <div className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
          {current.hero}
        </div>
        <p className="mt-2.5 text-sm font-medium leading-snug text-white">{current.headline}</p>
        <p className="mt-1.5 text-xs leading-relaxed text-blue-100/85">{current.detail}</p>
      </div>

      {/* ZENTRA bottom progress indicator bars */}
      <div className="relative flex items-center gap-1.5 pt-2">
        {slides.map((s, idx) => (
          <button
            key={s.label}
            type="button"
            aria-label={`View ${s.label}`}
            onClick={() => setActiveIdx(idx)}
            className={`h-1 flex-1 rounded-full transition-all ${
              idx === activeIdx ? 'bg-white' : 'bg-white/30 hover:bg-white/50'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
