import { useMemo, useState } from 'react';
import { useRequests } from '@/api/queries';
import { PageTransition } from '@/components/common/PageTransition';
import { EmptyState, ErrorState } from '@/components/common/StateBlocks';
import { ALL_REQUEST_STATUSES } from '@/components/common/statusConfig';
import { RequestsTable } from '@/components/requests/RequestsTable';
import { AssignTechnicianDialog } from '@/components/service/AssignTechnicianDialog';
import { DeliveryDialog } from '@/components/service/DeliveryDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { tr } from '@/i18n/tr';
import type { RequestStatus, RequestSummary } from '@/types/api';

export function AllRequestsPage() {
  const [statusFilter, setStatusFilter] = useState<RequestStatus | 'ALL'>('ALL');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [search, setSearch] = useState('');
  const [assignTarget, setAssignTarget] = useState<RequestSummary | null>(null);
  const [deliverTarget, setDeliverTarget] = useState<RequestSummary | null>(null);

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
        item.customer.fullName,
        item.technician?.fullName ?? '',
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
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {tr.service.allRequestsTitle}
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {tr.service.allRequestsSubtitle}
          </p>
        </div>
        {!requestsQuery.isLoading && (
          <span className="rounded-[4px] border border-border bg-card px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums">
            {tr.common.recordCount(filtered.length)}
          </span>
        )}
      </div>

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
          title={tr.common.noData}
          description={tr.common.noFilteredData}
          action={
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
          }
        />
      ) : (
        <RequestsTable
          items={filtered}
          showCustomer
          showTechnician
          renderAction={(req) =>
            req.status === 'NEW' ? (
              <Button
                type="button"
                size="sm"
                onClick={() => setAssignTarget(req)}
              >
                {tr.service.assignTechnicianBtn}
              </Button>
            ) : req.status === 'REPAIRED' ? (
              <Button
                type="button"
                size="sm"
                onClick={() => setDeliverTarget(req)}
              >
                {tr.service.deliverBtn}
              </Button>
            ) : null
          }
        />
      )}

      <AssignTechnicianDialog
        open={assignTarget !== null}
        onOpenChange={(open) => {
          if (!open) setAssignTarget(null);
        }}
        requestId={assignTarget?.id ?? null}
        requestNo={assignTarget?.requestNo ?? ''}
      />

      <DeliveryDialog
        open={deliverTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeliverTarget(null);
        }}
        requestId={deliverTarget?.id ?? null}
        requestNo={deliverTarget?.requestNo ?? ''}
        customerName={deliverTarget?.customer.fullName}
      />
    </PageTransition>
  );
}
