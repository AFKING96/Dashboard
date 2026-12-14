import { BookOpen, ExternalLink, HelpCircle, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatNumber } from '@/lib/formatters';
import type { DataQualityReport } from '@/types/analytics';

interface DatasetInfoSectionProps {
  quality: DataQualityReport;
}

const UCI_URL = 'https://archive.ics.uci.edu/dataset/502/online+retail+ii';

const ANALYSIS_QUESTIONS = [
  {
    q: '1. How did gross and net revenue change over time?',
    chart: 'Sales Performance (Monthly Revenue Trend)',
  },
  {
    q: '2. What percentage of invoices were completed versus cancelled?',
    chart: 'Order Completion Funnel',
  },
  {
    q: '3. Which countries generated the highest net revenue?',
    chart: 'Top Markets (Country Performance)',
  },
  {
    q: '4. Which products generated the highest net revenue?',
    chart: 'Top Products',
  },
  {
    q: '5. Which days of the week generated the highest net revenue?',
    chart: 'Weekly Performance',
  },
  {
    q: '6. What are the customer repeat-purchase patterns?',
    chart: 'Retention & Customer Insights',
  },
];

export function DatasetInfoSection({ quality }: DatasetInfoSectionProps) {
  const qualityMetrics = [
    ['Original Combined Rows', formatNumber(quality.total_combined_rows)],
    ['Exact Duplicates Removed', formatNumber(quality.duplicate_count_total)],
    ['Final Processed Rows', formatNumber(quality.final_processed_rows)],
    ['Cancelled Invoices ("C")', formatNumber(quality.cancelled_invoice_count)],
    ['Missing Customer IDs', formatNumber(quality.missing_values_after_dedup.customer_id ?? 0)],
    ['Missing Descriptions', formatNumber(quality.missing_values_after_dedup.description ?? 0)],
    ['Unique Products', formatNumber(quality.unique_products)],
    ['Unique Countries', formatNumber(quality.unique_countries)],
  ];

  return (
    <div className="space-y-5">
      {/* 1. Academic Project Information & Data Quality */}
      <Card id="reports">
        <CardHeader className="flex flex-row items-center gap-2.5 space-y-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E8F6EF] text-[#22A06B]">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <CardTitle>Academic Project Information & Data Quality Report</CardTitle>
            <CardDescription>
              Retail Analytics: Interactive Business Intelligence Dashboard — UCI Online Retail II
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-3 text-xs text-[#777D85] lg:col-span-5">
              <div className="rounded-xl border border-[#E9EAED] bg-[#F7F8F9] p-3.5 space-y-1.5">
                <div>
                  <span className="font-semibold text-[#111827]">Project Name:</span>{' '}
                  Retail Analytics: Interactive Business Intelligence Dashboard
                </div>
                <div>
                  <span className="font-semibold text-[#111827]">Dataset:</span> Online Retail II
                </div>
                <div>
                  <span className="font-semibold text-[#111827]">Source:</span> UCI Machine Learning Repository
                </div>
                <div>
                  <span className="font-semibold text-[#111827]">Date Range:</span> December 2009 – December 2011 ({quality.date_range.min} to {quality.date_range.max})
                </div>
                <div>
                  <span className="font-semibold text-[#111827]">Row Counts:</span>{' '}
                  {formatNumber(quality.total_combined_rows)} original combined rows → {formatNumber(quality.final_processed_rows)} processed rows
                </div>
                <div>
                  <span className="font-semibold text-[#111827]">Data Fields:</span>{' '}
                  Invoice, StockCode, Description, Quantity, InvoiceDate, Price, Customer ID, Country
                </div>
              </div>

              <p className="leading-relaxed">
                Real-world transactional dataset for a UK-based, non-store online retail business
                specializing in all-occasion giftware, with many wholesale buyers.
              </p>

              <a
                href={UCI_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-[#245BE8] hover:underline"
              >
                {UCI_URL}
                <ExternalLink className="h-3 w-3" />
              </a>

              <div className="rounded-xl border border-[#E9EAED] bg-[#F7F8F9] p-3.5">
                <div className="font-semibold text-[#111827]">Cleaning & Classification Process</div>
                <p className="mt-1 leading-relaxed">
                  {quality.deduplication_policy} Cancellations ("C"-prefixed invoices) are separated from zero-price inventory write-offs ({formatNumber(quality.non_cancelled_negative_qty_rows)} rows), missing descriptions fall back to StockCode, and anonymous rows ({formatNumber(quality.missing_values_after_dedup.customer_id ?? 0)}) are retained for aggregate sales while excluded from customer-level metrics.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-5 lg:grid-cols-2">
              {qualityMetrics.map(([label, val]) => (
                <div
                  key={label}
                  className="rounded-xl border border-[#E9EAED] bg-[#F7F8F9] p-3"
                >
                  <div className="text-[11px] font-medium text-[#777D85]">{label}</div>
                  <div className="mt-1 text-base font-bold text-[#111827] tabular-nums">{val}</div>
                </div>
              ))}
            </div>

            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E9EAED] bg-[#F7F8F9] p-4 text-center lg:col-span-2">
              <img
                src="/dataset/uci_qr.png"
                alt="QR code linking to UCI Online Retail II dataset"
                className="h-28 w-28 rounded-xl border border-[#E9EAED] bg-white p-1"
              />
              <span className="mt-2 text-[11px] font-medium text-[#111827]">UCI Source QR</span>
              <span className="mt-0.5 text-[10px] text-[#8A9099]">archive.ics.uci.edu</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Analysis Questions & Two-Paragraph Analysis Summary */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center gap-2.5 space-y-0 pb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF1FF] text-[#245BE8]">
              <HelpCircle className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>Business Analysis Questions</CardTitle>
              <CardDescription>Six core questions mapped to dashboard visualizations</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-[#E9EAED] rounded-xl border border-[#E9EAED] bg-[#FAFAFB]">
              {ANALYSIS_QUESTIONS.map((item) => (
                <li key={item.q} className="flex flex-col gap-1 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-xs font-medium text-[#111827]">{item.q}</span>
                  <span className="shrink-0 rounded-full bg-[#EAF1FF] px-2.5 py-0.5 text-[11px] font-medium text-[#245BE8]">
                    {item.chart}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center gap-2.5 space-y-0 pb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F3EEFF] text-[#7C3AED]">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>Analysis Summary</CardTitle>
              <CardDescription>Executive findings from verified UCI Online Retail II metrics</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed text-[#4B5563]">
            <p>
              Across the 1,033,036 deduplicated transactions spanning December 2009 to December 2011,
              the business generated <strong>£20,476,260.45</strong> in gross sales revenue across{' '}
              <strong>40,077</strong> valid sales invoices and <strong>11,205,148</strong> units sold
              (average order value: <strong>£474.43</strong>). Credit and cancellation invoices
              totaled <strong>8,292</strong> distinct invoices (17.14% of eligible invoices) and offset{' '}
              <strong>£1,462,424.18</strong> (7.14% of gross sales), resulting in{' '}
              <strong>£19,013,836.27</strong> in net sales revenue and an 82.86% invoice completion rate.
            </p>
            <p>
              Revenue peaked in <strong>2011-11</strong> at <strong>£1,456,145.80</strong>, while
              weekly order activity was highest on <strong>Thursday</strong> (<strong>£3,940,111.26</strong>).
              Geographically, the <strong>United Kingdom</strong> accounted for <strong>84.91%</strong>{' '}
              of net revenue (<strong>£16,144,362.91</strong>), and <strong>REGENCY CAKESTAND 3 TIER</strong>{' '}
              (StockCode 22423) led all products at <strong>£314,045.02</strong>. Among the{' '}
              <strong>5,878</strong> identified customers with valid sales (excluding 235,151 anonymous rows),{' '}
              <strong>4,255</strong> (<strong>72.39%</strong>) completed two or more valid orders.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
