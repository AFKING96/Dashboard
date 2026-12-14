import { useEffect, useState } from 'react';
import type {
  CountrySalesRow,
  CustomerCubeRow,
  CustomerSummary,
  DataQualityReport,
  FilterCubeRow,
  MonthlyRetentionData,
  MonthlySalesRow,
  PeriodSalesRow,
  ProductCubeRow,
  ProductCustomerCubeRow,
  ProductSalesRow,
  SalesSummary,
  TransactionRow,
} from '@/types/analytics';

export interface DashboardDataState {
  loading: boolean;
  error: string | null;
  salesSummary: SalesSummary | null;
  monthlySales: MonthlySalesRow[];
  weeklySales: PeriodSalesRow[];
  dailySales: PeriodSalesRow[];
  monthlyRetention: MonthlyRetentionData | null;
  countrySales: CountrySalesRow[];
  productSales: ProductSalesRow[];
  customerSummary: CustomerSummary | null;
  customerCube: CustomerCubeRow[];
  productCustomerCube: ProductCustomerCubeRow[] | null;
  loadProductCustomerCube: () => Promise<void>;
  dataQuality: DataQualityReport | null;
  filterCube: FilterCubeRow[];
  productCube: ProductCubeRow[];
  transactionsSample: TransactionRow[];
}

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) {
    throw new Error(`Failed to load ${path}: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export function useDashboardData(): DashboardDataState {
  const [state, setState] = useState<Omit<DashboardDataState, 'loadProductCustomerCube'>>({
    loading: true,
    error: null,
    salesSummary: null,
    monthlySales: [],
    weeklySales: [],
    dailySales: [],
    monthlyRetention: null,
    countrySales: [],
    productSales: [],
    customerSummary: null,
    customerCube: [],
    productCustomerCube: null,
    dataQuality: null,
    filterCube: [],
    productCube: [],
    transactionsSample: [],
  });

  useEffect(() => {
    let cancelled = false;

    async function loadAll() {
      try {
        const [
          salesSummary,
          monthlySales,
          weeklySales,
          dailySales,
          monthlyRetention,
          countrySales,
          productSales,
          customerSummary,
          customerCube,
          dataQuality,
          filterCube,
          productCube,
          transactionsSample,
        ] = await Promise.all([
          fetchJson<SalesSummary>('/dataset/sales_summary.json'),
          fetchJson<MonthlySalesRow[]>('/dataset/monthly_sales.json'),
          fetchJson<PeriodSalesRow[]>('/dataset/weekly_sales.json'),
          fetchJson<PeriodSalesRow[]>('/dataset/daily_sales.json'),
          fetchJson<MonthlyRetentionData>('/dataset/monthly_retention.json'),
          fetchJson<CountrySalesRow[]>('/dataset/country_sales.json'),
          fetchJson<ProductSalesRow[]>('/dataset/product_sales.json'),
          fetchJson<CustomerSummary>('/dataset/customer_summary.json'),
          fetchJson<CustomerCubeRow[]>('/dataset/customer_cube.json'),
          fetchJson<DataQualityReport>('/dataset/data_quality_report.json'),
          fetchJson<FilterCubeRow[]>('/dataset/filter_cube.json'),
          fetchJson<ProductCubeRow[]>('/dataset/product_cube.json'),
          fetchJson<TransactionRow[]>('/dataset/transactions_sample.json'),
        ]);

        if (!cancelled) {
          setState((prev) => ({
            ...prev,
            loading: false,
            error: null,
            salesSummary,
            monthlySales,
            weeklySales,
            dailySales,
            monthlyRetention,
            countrySales,
            productSales,
            customerSummary,
            customerCube,
            dataQuality,
            filterCube,
            productCube,
            transactionsSample,
          }));
        }
      } catch (err) {
        if (!cancelled) {
          setState((prev) => ({
            ...prev,
            loading: false,
            error: err instanceof Error ? err.message : 'Unknown error loading dataset',
          }));
        }
      }
    }

    loadAll();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadProductCustomerCube = async () => {
    if (state.productCustomerCube !== null) return;
    try {
      const data = await fetchJson<ProductCustomerCubeRow[]>('/dataset/product_customer_cube.json');
      setState((prev) => ({ ...prev, productCustomerCube: data }));
    } catch {
      // Keep null if unavailable
    }
  };

  return { ...state, loadProductCustomerCube };
}
