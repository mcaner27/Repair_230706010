import { useState } from 'react';
import { useRequests } from '@/api/queries';
import { PageTransition } from '@/components/common/PageTransition';
import { EmptyState, ErrorState } from '@/components/common/StateBlocks';
import { RequestsTable } from '@/components/requests/RequestsTable';
import { AssignTechnicianDialog } from '@/components/service/AssignTechnicianDialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { tr } from '@/i18n/tr';
import type { RequestSummary } from '@/types/api';

export function NewRequestsQueuePage() {
  const [target, setTarget] = useState<RequestSummary | null>(null);

  const requestsQuery = useRequests({ status: ['NEW'], sort: 'oldest' });
  const items = requestsQuery.data ?? [];

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {tr.service.newRequestsTitle}
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {tr.service.newRequestsSubtitle}
          </p>
        </div>
        {!requestsQuery.isLoading && (
          <span className="rounded-[4px] border border-border bg-card px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums">
            {tr.common.requestCount(items.length)}
          </span>
        )}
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
      ) : items.length === 0 ? (
        <EmptyState
          title={tr.service.emptyNewRequestsTitle}
          description={tr.service.emptyNewRequestsDesc}
        />
      ) : (
        <RequestsTable
          items={items}
          showCustomer
          showTechnician={false}
          showFault
          renderAction={(req) => (
            <Button
              type="button"
              size="sm"
              onClick={() => setTarget(req)}
            >
              {tr.service.assignTechnicianBtn}
            </Button>
          )}
        />
      )}

      <AssignTechnicianDialog
        open={target !== null}
        onOpenChange={(open) => {
          if (!open) setTarget(null);
        }}
        requestId={target?.id ?? null}
        requestNo={target?.requestNo ?? ''}
      />
    </PageTransition>
  );
}
