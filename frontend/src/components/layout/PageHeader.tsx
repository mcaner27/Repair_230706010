import type { ReactNode } from 'react';
import { CircuitTrace } from '@/components/track/CircuitTrace';

interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Small line above the title, such as a back link. */
  top?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}

/** The dark band that opens every page after sign-in; it carries on the look of the public pages. */
export function PageHeader({ title, subtitle, top, actions, children }: PageHeaderProps) {
  return (
    <header className="dark relative overflow-hidden rounded-[6px] bg-gradient-to-r from-[#04202e] via-[#07385a] to-[#0b6cac] px-5 py-6 text-white sm:px-7">
      <CircuitTrace
        animated={false}
        className="absolute -top-6 right-0 hidden w-[360px] text-white/15 md:block"
      />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          {top && <div className="mb-2">{top}</div>}
          <h1 className="flex flex-wrap items-center gap-3 text-2xl font-extrabold tracking-tight sm:text-[28px]">
            {title}
          </h1>
          {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-white/80">{subtitle}</p>}
        </div>
        {actions && <div className="shrink-0">{actions}</div>}
      </div>
      {children && <div className="relative mt-5">{children}</div>}
    </header>
  );
}

/** Record count shown at the right of a page header. */
export function HeaderCount({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-[4px] border border-white/30 bg-[#04202e]/40 px-3 py-1.5 text-sm font-bold tabular-nums text-white">
      {children}
    </span>
  );
}
