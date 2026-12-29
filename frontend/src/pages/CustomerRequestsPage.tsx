import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useRequests } from '@/api/queries';
import { PageTransition } from '@/components/common/PageTransition';
import { EmptyState, ErrorState } from '@/components/common/StateBlocks';
import { ALL_REQUEST_STATUSES } from '@/components/common/statusConfig';
import { RequestsTable } from '@/components/requests/RequestsTable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { tr } from '@/i18n/tr';
import type { RequestStatus } from '@/types/api';

export function CustomerRequestsPage() {
  const [statusFilter, setStatusFilter] = useState<RequestStatus | 'ALL'>('ALL');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [search, setSearch] = useState('');

  const requestsQuery = useRequests({
    status: statusFilter === 'ALL' ? undefined : [statusFilter],
    sort,
  });

  const filtered = useMemo(() => {
    const list = requestsQuery.data ?? [];
    const q = search.trim().toLocaleLowerCase('tr-TR');
    if (!q) return list;
    return list.filter((item) =>
      [
        item.requestNo,
        item.device.brand,
        item.device.model,
        item.device.serialNumber,
        item.faultDescription,
      ]
        .join(' ')
        .toLocaleLowerCase('tr-TR')
        .includes(q)
    );
  }, [requestsQuery.data, search]);

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {tr.customer.myRequestsTitle}
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {tr.customer.myRequestsSubtitle}
          </p>
        </div>
        <Button asChild>
          <Link to="/customer/new">{tr.customer.newRequestCta}</Link>
        </Button>
      </div>

      {/* Compact Toolbar */}
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tr.common.searchPlaceholder}
          aria-label={tr.common.searchPlaceholder}
          className="h-9 flex-1"
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as RequestStatus | 'ALL')}
          aria-label={tr.common.filterByStatus}
          className="h-9 rounded-[5px] border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-52"
        >
          <option value="ALL">{tr.common.all}</option>
          {ALL_REQUEST_STATUSES.map((st) => (
            <option key={st} value={st}>
              {tr.statuses[st]}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as 'newest' | 'oldest')}
          aria-label={tr.common.sortLabel}
          className="h-9 rounded-[5px] border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-40"
        >
          <option value="newest">{tr.common.sortNewest}</option>
          <option value="oldest">{tr.common.sortOldest}</option>
        </select>
      </div>

      {requestsQuery.isLoading ? (
        <div className="space-y-2 rounded-[5px] border border-border bg-card p-4" aria-busy="true">
          <Skeleton className="h-8 w-full rounded-[3px]" />
          <Skeleton className="h-10 w-full rounded-[3px]" />
          <Skeleton className="h-10 w-full rounded-[3px]" />
        </div>
      ) : requestsQuery.isError ? (
        <ErrorState
          message={requestsQuery.error.message}
          onRetry={() => void requestsQuery.refetch()}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={tr.customer.emptyRequestsTitle}
          description={
            statusFilter !== 'ALL' || search.trim()
              ? tr.common.noFilteredData
              : tr.customer.emptyRequestsDesc
          }
          action={
            statusFilter !== 'ALL' || search.trim() ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setStatusFilter('ALL');
                  setSearch('');
                }}
              >
                {tr.common.clearFilters}
              </Button>
            ) : (
              <Button asChild size="sm">
                <Link to="/customer/new">{tr.customer.newRequestCta}</Link>
              </Button>
            )
          }
        />
      ) : (
        <RequestsTable items={filtered} />
      )}
    </PageTransition>
  );
}
