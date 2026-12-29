import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useRequests } from '@/api/queries';
import { PageTransition } from '@/components/common/PageTransition';
import { EmptyState, ErrorState } from '@/components/common/StateBlocks';
import { RequestsTable } from '@/components/requests/RequestsTable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { tr } from '@/i18n/tr';
import { cn } from '@/lib/utils';
import type { RequestStatus } from '@/types/api';

const ACTIONABLE_STATUSES = new Set<RequestStatus>([
  'ASSIGNED',
  'UNDER_INSPECTION',
  'APPROVED',
  'IN_REPAIR',
]);

type JobTab = 'all' | 'actionable' | 'waiting' | 'finished';

export function TechnicianJobsPage() {
  const [tab, setTab] = useState<JobTab>('all');
  const [search, setSearch] = useState('');

  const requestsQuery = useRequests({ sort: 'oldest' });
  const items = requestsQuery.data ?? [];

  const counts = useMemo(() => {
    const actionable = items.filter((r) => ACTIONABLE_STATUSES.has(r.status)).length;
    const waiting = items.filter((r) => r.status === 'QUOTED' || r.status === 'REPAIRED').length;
    const finished = items.filter((r) => r.status === 'DELIVERED' || r.status === 'CLOSED').length;
    return { total: items.length, actionable, waiting, finished };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    return items.filter((item) => {
      if (tab === 'actionable' && !ACTIONABLE_STATUSES.has(item.status)) return false;
      if (tab === 'waiting' && item.status !== 'QUOTED' && item.status !== 'REPAIRED') return false;
      if (tab === 'finished' && item.status !== 'DELIVERED' && item.status !== 'CLOSED') return false;
      if (!q) return true;
      return [
        item.requestNo,
        item.customer.fullName,
        item.device.brand,
        item.device.model,
        item.device.serialNumber,
        item.faultDescription,
      ]
        .join(' ')
        .toLocaleLowerCase('tr-TR')
        .includes(q);
    });
  }, [items, tab, search]);

  const tabs: Array<{ key: JobTab; label: string }> = [
    { key: 'all', label: tr.technician.tabAll(counts.total) },
    { key: 'actionable', label: tr.technician.tabActionable(counts.actionable) },
    { key: 'waiting', label: tr.technician.tabWaiting(counts.waiting) },
    { key: 'finished', label: tr.technician.tabFinished(counts.finished) },
  ];

  return (
    <PageTransition className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {tr.technician.jobsTitle}
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">{tr.technician.jobsSubtitle}</p>
      </div>

      {/* Single ruled 3-column summary bar */}
      <div className="grid divide-y divide-border rounded-[5px] border border-border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="px-4 py-3.5">
          <p className="text-xs text-muted-foreground">{tr.technician.statActionable}</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground">
            {counts.actionable}
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-xs text-muted-foreground">{tr.technician.statWaiting}</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground">
            {counts.waiting}
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-xs text-muted-foreground">{tr.technician.statFinished}</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-muted-foreground">
            {counts.finished}
          </p>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={tr.technician.jobsTitle}>
          {tabs.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.key)}
                className={cn(
                  'rounded-[4px] border px-3 py-1.5 text-xs font-medium transition-colors',
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-foreground hover:bg-muted'
                )}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tr.common.searchPlaceholder}
          aria-label={tr.common.searchPlaceholder}
          className="h-9 lg:w-72"
        />
      </div>

      {requestsQuery.isLoading ? (
        <div className="space-y-2 rounded-[5px] border border-border bg-card p-4" aria-busy="true">
          <Skeleton className="h-8 w-full rounded-[3px]" />
          <Skeleton className="h-10 w-full rounded-[3px]" />
        </div>
      ) : requestsQuery.isError ? (
        <ErrorState
          message={requestsQuery.error.message}
          onRetry={() => void requestsQuery.refetch()}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={tr.technician.emptyJobsTitle}
          description={
            tab !== 'all' || search.trim()
              ? tr.technician.emptyFilteredJobs
              : tr.technician.emptyJobsDesc
          }
          action={
            tab !== 'all' || search.trim() ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setTab('all');
                  setSearch('');
                }}
              >
                {tr.technician.showAllJobs}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <RequestsTable
          items={filtered}
          showCustomer
          showTechnician={false}
          renderAction={(req) => {
            const nextActionText = tr.technician.nextActionBadge[req.status];
            return nextActionText ? (
              <Button asChild size="sm">
                <Link to={`/requests/${req.id}`}>{nextActionText}</Link>
              </Button>
            ) : null;
          }}
        />
      )}
    </PageTransition>
  );
}
