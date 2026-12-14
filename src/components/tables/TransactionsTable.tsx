import { useMemo, useState } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table';
import { ArrowUpDown, ChevronLeft, ChevronRight, Columns3, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/formatters';
import type { DashboardFilters, TransactionRow } from '@/types/analytics';

interface TransactionsTableProps {
  data: TransactionRow[];
  filters: DashboardFilters;
  totalProcessedRows: number;
  searchQuery: string;
  onSearchQueryChange: (val: string) => void;
}

export function TransactionsTable({
  data,
  filters,
  totalProcessedRows,
  searchQuery,
  onSearchQueryChange,
}: TransactionsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [showColumnMenu, setShowColumnMenu] = useState(false);

  const filteredData = useMemo(() => {
    return data.filter((row) => {
      if (row.month_year < filters.startMonth || row.month_year > filters.endMonth) {
        return false;
      }
      if (filters.country !== 'ALL' && row.country !== filters.country) {
        return false;
      }
      if (filters.stockCode !== 'ALL' && row.stock_code !== filters.stockCode) {
        return false;
      }
      if (filters.invoiceType !== 'ALL' && row.invoice_type !== filters.invoiceType) {
        return false;
      }
      return true;
    });
  }, [data, filters]);

  const columns = useMemo<ColumnDef<TransactionRow>[]>(
    () => [
      {
        accessorKey: 'invoice',
        header: 'Invoice',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5 font-mono text-xs">
            <span className="font-medium text-[#17191D]">{row.original.invoice}</span>
            {row.original.invoice_type === 'Cancellation' && (
              <Badge variant="destructive" className="px-1.5 py-0 text-[10px]">
                C
              </Badge>
            )}
          </div>
        ),
      },
      {
        accessorKey: 'stock_code',
        header: 'StockCode',
        cell: ({ getValue }) => (
          <span className="font-mono text-xs text-[#777D85]">{getValue<string>()}</span>
        ),
      },
      {
        accessorKey: 'description',
        header: 'Description',
        cell: ({ getValue }) => (
          <span className="block max-w-[240px] truncate text-xs text-[#17191D]" title={getValue<string>()}>
            {getValue<string>()}
          </span>
        ),
      },
      {
        accessorKey: 'quantity',
        header: 'Quantity',
        cell: ({ getValue }) => {
          const v = getValue<number>();
          return (
            <span className={`tabular-nums ${v < 0 ? 'font-medium text-rose-600' : 'text-[#17191D]'}`}>
              {v.toLocaleString('en-GB')}
            </span>
          );
        },
      },
      {
        accessorKey: 'price',
        header: 'Price',
        cell: ({ getValue }) => (
          <span className="tabular-nums text-[#777D85]">{formatCurrency(getValue<number>())}</span>
        ),
      },
      {
        accessorKey: 'revenue',
        header: 'Revenue',
        cell: ({ getValue }) => {
          const v = getValue<number>();
          return (
            <span
              className={`font-medium tabular-nums ${
                v < 0 ? 'text-rose-600' : 'text-[#17191D]'
              }`}
            >
              {formatCurrency(v)}
            </span>
          );
        },
      },
      {
        accessorKey: 'invoice_date',
        header: 'InvoiceDate',
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap text-xs text-[#777D85]">{getValue<string>()}</span>
        ),
      },
      {
        accessorKey: 'customer_id',
        header: 'Customer ID',
        cell: ({ getValue }) => {
          const v = getValue<string>();
          return (
            <span className={`text-xs ${v === 'Anonymous' ? 'italic text-[#A0A5AD]' : 'text-[#17191D]'}`}>
              {v}
            </span>
          );
        },
      },
      {
        accessorKey: 'country',
        header: 'Country',
        cell: ({ getValue }) => (
          <span className="whitespace-nowrap text-xs text-[#17191D]">{getValue<string>()}</span>
        ),
      },
    ],
    []
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting,
      globalFilter: searchQuery,
      columnVisibility,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: onSearchQueryChange,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 15,
      },
    },
  });

  return (
    <Card id="transactions">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Detailed Transactions</CardTitle>
          <CardDescription>
            Showing {filteredData.length.toLocaleString('en-GB')} matching rows from the {data.length.toLocaleString('en-GB')}-row recent transactions sample (out of {totalProcessedRows.toLocaleString('en-GB')} total processed records)
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#777D85]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search invoice, product, country..."
              className="h-8.5 w-56 rounded-full border border-[#E9EAED] bg-[#F7F8F9] pr-3 pl-8 text-xs text-[#17191D] placeholder:text-[#777D85] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowColumnMenu((v) => !v)}
              className="inline-flex h-8.5 items-center gap-1.5 rounded-full border border-[#E9EAED] bg-white px-3 text-xs font-medium text-[#17191D] transition hover:bg-[#F7F8F9]"
            >
              <Columns3 className="h-3.5 w-3.5 text-[#2563EB]" />
              Columns
            </button>
            {showColumnMenu && (
              <div className="absolute right-0 z-20 mt-1.5 w-48 rounded-2xl border border-[#E9EAED] bg-white p-2 shadow-lg">
                {table.getAllLeafColumns().map((col) => (
                  <label
                    key={col.id}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[#17191D] hover:bg-[#F7F8F9]"
                  >
                    <input
                      type="checkbox"
                      checked={col.getIsVisible()}
                      onChange={col.getToggleVisibilityHandler()}
                      className="rounded border-[#E9EAED] accent-[#2563EB]"
                    />
                    <span>{String(col.columnDef.header)}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="overflow-x-auto rounded-xl border border-[#E9EAED]">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-[#F7F8F9] text-[#777D85]">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="border-b border-[#E9EAED]">
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="px-4 py-2.5 font-semibold whitespace-nowrap">
                      {header.isPlaceholder ? null : (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 hover:text-[#17191D]"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <ArrowUpDown className="h-3 w-3 text-[#A0A5AD]" />
                        </button>
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-[#E9EAED]/70">
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="transition hover:bg-[#F7F8F9]">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-2.5">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
              {table.getRowModel().rows.length === 0 && (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-8 text-center text-[#777D85]">
                    No transactions match the current search and filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-3 flex flex-col items-center justify-between gap-2 text-xs text-[#777D85] sm:flex-row">
          <div>
            Page <span className="font-semibold text-[#17191D]">{table.getState().pagination.pageIndex + 1}</span> of{' '}
            <span className="font-semibold text-[#17191D]">{Math.max(1, table.getPageCount())}</span> (
            {table.getFilteredRowModel().rows.length.toLocaleString('en-GB')} rows)
          </div>

          <div className="flex items-center gap-2">
            <select
              value={table.getState().pagination.pageSize}
              onChange={(e) => table.setPageSize(Number(e.target.value))}
              className="h-8 rounded-full border border-[#E9EAED] bg-[#F7F8F9] px-3 text-xs text-[#17191D]"
            >
              {[15, 25, 50].map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-[#E9EAED] bg-white px-3 font-medium text-[#17191D] transition hover:bg-[#F7F8F9] disabled:opacity-45"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-[#E9EAED] bg-white px-3 font-medium text-[#17191D] transition hover:bg-[#F7F8F9] disabled:opacity-45"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
