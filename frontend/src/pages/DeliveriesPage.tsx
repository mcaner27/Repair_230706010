import { useState } from 'react';
import { useRequests } from '@/api/queries';
import { HeaderCount, PageHeader } from '@/components/layout/PageHeader';
import { PageTransition } from '@/components/common/PageTransition';
import { EmptyState, ErrorState } from '@/components/common/StateBlocks';
import { RequestsTable } from '@/components/requests/RequestsTable';
import { DeliveryDialog } from '@/components/service/DeliveryDialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { tr } from '@/i18n/tr';
import type { RequestSummary } from '@/types/api';

export function DeliveriesPage() {
  const [target, setTarget] = useState<RequestSummary | null>(null);

  const requestsQuery = useRequests({ status: ['REPAIRED'], sort: 'oldest' });
  const items = requestsQuery.data ?? [];

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={tr.service.deliveriesTitle}
        subtitle={tr.service.deliveriesSubtitle}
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
          title={tr.service.emptyDeliveriesTitle}
          description={tr.service.emptyDeliveriesDesc}
        />
      ) : (
        <RequestsTable
          items={items}
          showCustomer
          showTechnician
          renderAction={(req) => (
            <Button
              type="button"
              size="sm"
              onClick={() => setTarget(req)}
            >
              {tr.service.deliverBtn}
            </Button>
          )}
        />
      )}

      <DeliveryDialog
        open={target !== null}
        onOpenChange={(open) => {
          if (!open) setTarget(null);
        }}
        requestId={target?.id ?? null}
        requestNo={target?.requestNo ?? ''}
        customerName={target?.customer.fullName}
      />
    </PageTransition>
  );
}
