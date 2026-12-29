import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CountUpNumber } from '@/components/dashboard/CountUpNumber';
import { cn } from '@/lib/utils';

export interface StatItem {
  label: string;
  value: number;
  icon: LucideIcon;
  color: string;
  to?: string;
}

/** Key figures of a page. A figure with `to` opens the list it counts. */
export function StatStrip({ items }: { items: StatItem[] }) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-3',
        items.length === 5 && 'lg:grid-cols-5',
        items.length === 4 && 'lg:grid-cols-4',
        items.length === 3 && 'sm:grid-cols-3'
      )}
    >
      {items.map(({ label, value, icon: Icon, color, to }) => {
        const body = (
          <>
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: color }} />
            <span className="flex items-start justify-between gap-2">
              <span className="text-[13px] font-medium leading-snug text-muted-foreground">{label}</span>
              <Icon className="h-5 w-5 shrink-0" style={{ color }} aria-hidden="true" />
            </span>
            <CountUpNumber value={value} className="mt-2 block text-3xl font-extrabold tabular-nums text-foreground" />
          </>
        );
        const box =
          'relative block overflow-hidden rounded-[5px] border border-border bg-card px-4 pb-4 pt-5 shadow-[0_1px_3px_rgba(4,32,46,0.08)]';
        return to ? (
          <Link
            key={label}
            to={to}
            className={cn(
              box,
              'transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(4,32,46,0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
            )}
          >
            {body}
          </Link>
        ) : (
          <div key={label} className={box}>
            {body}
          </div>
        );
      })}
    </div>
  );
}
