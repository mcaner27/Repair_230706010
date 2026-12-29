import { useMemo, useState } from 'react';
import { PackageCheck, Search, UserCheck } from 'lucide-react';
import { useRequests } from '@/api/queries';
import { AnimatedList, AnimatedListItem } from '@/components/common/AnimatedList';
import { PageTransition } from '@/components/common/PageTransition';
import { EmptyState, ErrorState, LoadingListRows } from '@/components/common/StateBlocks';
import { ALL_REQUEST_STATUSES } from '@/components/common/statusConfig';
import { RequestSummaryCard } from '@/components/requests/RequestSummaryCard';
import { AssignTechnicianDialog } from '@/components/service/AssignTechnicianDialog';
import { DeliveryDialog } from '@/components/service/DeliveryDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
    <PageTransition className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {tr.service.allRequestsTitle}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {tr.service.allRequestsSubtitle}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr.common.searchPlaceholder}
            aria-label={tr.common.searchPlaceholder}
            className="pl-10"
          />
        </div>

        <Select
          value={statusFilter}
          onValueChange={(val) => setStatusFilter(val as RequestStatus | 'ALL')}
        >
          <SelectTrigger className="sm:w-56" aria-label={tr.common.filterByStatus}>
            <SelectValue placeholder={tr.common.filterByStatus} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{tr.common.all}</SelectItem>
            {ALL_REQUEST_STATUSES.map((st) => (
              <SelectItem key={st} value={st}>
                {tr.statuses[st]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={sort} onValueChange={(val) => setSort(val as 'newest' | 'oldest')}>
          <SelectTrigger className="sm:w-44" aria-label={tr.common.sortLabel}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">{tr.common.sortNewest}</SelectItem>
            <SelectItem value="oldest">{tr.common.sortOldest}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {requestsQuery.isLoading ? (
        <LoadingListRows count={5} />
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
        <AnimatedList className="space-y-3">
          {filtered.map((req) => (
            <AnimatedListItem key={req.id} hoverLift>
              <RequestSummaryCard
                request={req}
                showCustomer
                showTechnician
                actionSlot={
                  req.status === 'NEW' ? (
                    <Button
                      type="button"
                      variant="accent"
                      size="sm"
                      onClick={() => setAssignTarget(req)}
                    >
                      <UserCheck className="h-4 w-4" aria-hidden="true" />
                      <span>{tr.service.assignTechnicianBtn}</span>
                    </Button>
                  ) : req.status === 'REPAIRED' ? (
                    <Button
                      type="button"
                      variant="accent"
                      size="sm"
                      onClick={() => setDeliverTarget(req)}
                    >
                      <PackageCheck className="h-4 w-4" aria-hidden="true" />
                      <span>{tr.service.deliverBtn}</span>
                    </Button>
                  ) : undefined
                }
              />
            </AnimatedListItem>
          ))}
        </AnimatedList>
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
