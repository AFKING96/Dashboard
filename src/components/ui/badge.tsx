import * as React from 'react';
import { cn } from '@/lib/utils';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'destructive' | 'success' | 'dark';
}

export function Badge({
  className,
  variant = 'default',
  ...props
}: BadgeProps) {
  const variants: Record<NonNullable<BadgeProps['variant']>, string> = {
    default: 'bg-[#EAF1FF] text-[#2563EB] border-[#D0E0FF]',
    secondary: 'bg-[#F5F6F8] text-[#777D85] border-[#E9EAED]',
    outline: 'bg-white text-[#17191D] border-[#E9EAED]',
    destructive: 'bg-rose-50 text-rose-700 border-rose-200',
    success: 'bg-[#E8F6EF] text-[#22A06B] border-[#C5EAD8]',
    dark: 'bg-[#17191D] text-white border-[#17191D]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
