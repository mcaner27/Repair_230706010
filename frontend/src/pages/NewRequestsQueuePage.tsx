import { useState } from 'react';
import { useRequests } from '@/api/queries';
import { HeaderCount, PageHeader } from '@/components/layout/PageHeader';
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
      <PageHeader
        title={tr.service.newRequestsTitle}
        subtitle={tr.service.newRequestsSubtitle}
        actions={!requestsQuery.isLoading && <HeaderCount>{tr.common.requestCount(items.length)}</HeaderCount>}
      />

      {requestsQuery.isLoading ? (
        <div className="space-y-2 rounded-[5px] border border-border bg-card shadow-[0_1px_3px_rgba(4,32,46,0.08)] p-4" aria-busy="true">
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
