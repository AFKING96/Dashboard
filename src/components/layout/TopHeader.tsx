import { useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { cn } from '@/lib/utils';

export type NavSection =
  | 'overview'
  | 'sales'
  | 'products'
  | 'customers'
  | 'countries'
  | 'transactions'
  | 'reports';

interface TopHeaderProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  dateRange: { min: string; max: string };
}

const NAV_ITEMS: Array<{ id: NavSection; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'sales', label: 'Sales' },
  { id: 'products', label: 'Products' },
  { id: 'customers', label: 'Customers' },
  { id: 'countries', label: 'Countries' },
  { id: 'transactions', label: 'Transactions' },
  { id: 'reports', label: 'Reports' },
];

export function TopHeader({
  activeSection,
  onNavigate,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  dateRange,
}: TopHeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="border-b border-[#E9EAED] bg-white px-5 py-4 sm:px-8">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Custom Brand Identity */}
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="flex shrink-0 items-center gap-2.5 text-left"
        >
          <BrandLogo className="h-8 w-8 shadow-xs" />
          <span className="text-[15px] font-semibold tracking-tight text-[#111827]">
            Retail Analytics
          </span>
        </button>

        {/* Center: Working Horizontal Pill Navigation */}
        <nav aria-label="Primary Navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.id);
                }}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-150',
                  isActive
                    ? 'bg-[#111827] text-white shadow-xs'
                    : 'text-[#8A9099] hover:bg-[#F5F6F8] hover:text-[#111827]'
                )}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right: Search, Dataset Status, Identity */}
        <div className="flex items-center gap-2">
          {searchOpen ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSearchSubmit();
              }}
              className="relative flex items-center"
            >
              <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#777D85]" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search transactions..."
                className="h-8.5 w-44 rounded-full border border-[#E9EAED] bg-[#F7F8F9] pr-7 pl-8 text-xs text-[#17191D] placeholder:text-[#777D85] focus:border-[#2563EB] focus:bg-white focus:outline-none sm:w-56"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="absolute right-2.5 text-[#777D85] hover:text-[#17191D]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search transactions"
              className="flex h-8.5 w-8.5 items-center justify-center rounded-full border border-[#E9EAED] bg-white text-[#777D85] transition hover:bg-[#F5F6F8] hover:text-[#17191D]"
            >
              <Search className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('reports')}
            title={`UCI Online Retail II (${dateRange.min} to ${dateRange.max})`}
            className="hidden items-center gap-1.5 rounded-full border border-[#E9EAED] bg-[#F7F8F9] px-3 py-1.5 text-[11px] font-medium text-[#17191D] transition hover:bg-[#EDEFEF] sm:inline-flex"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#22A06B]" />
            <span>UCI Dataset · 2009–2011</span>
          </button>

          <div
            title="Retail Analytics BI"
            className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-[#EAF1FF] text-[11px] font-semibold text-[#2563EB]"
          >
            RA
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation"
            className="flex h-8.5 w-8.5 items-center justify-center rounded-full border border-[#E9EAED] bg-white text-[#17191D] lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="mt-3 flex flex-wrap gap-1.5 border-t border-[#E9EAED] pt-3 lg:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.id);
                  setMobileMenuOpen(false);
                }}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-medium transition',
                  isActive
                    ? 'bg-[#17191D] text-white'
                    : 'bg-[#F5F6F8] text-[#777D85] hover:text-[#17191D]'
                )}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
