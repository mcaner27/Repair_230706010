import { useState } from 'react';
import { PackageCheck } from 'lucide-react';
import { useRequests } from '@/api/queries';
import { AnimatedList, AnimatedListItem } from '@/components/common/AnimatedList';
import { PageTransition } from '@/components/common/PageTransition';
import { EmptyState, ErrorState, LoadingListRows } from '@/components/common/StateBlocks';
import { RequestSummaryCard } from '@/components/requests/RequestSummaryCard';
import { DeliveryDialog } from '@/components/service/DeliveryDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { tr } from '@/i18n/tr';
import type { RequestSummary } from '@/types/api';

export function DeliveriesPage() {
  const [target, setTarget] = useState<RequestSummary | null>(null);

  // FR-07: REPAIRED devices ordered oldest-first
  const requestsQuery = useRequests({ status: ['REPAIRED'], sort: 'oldest' });
  const items = requestsQuery.data ?? [];

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {tr.service.deliveriesTitle}
            </h1>
            {!requestsQuery.isLoading && (
              <Badge variant="accent" className="tabular-nums">
                {tr.common.requestCount(items.length)}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {tr.service.deliveriesSubtitle}
          </p>
        </div>
      </div>

      {requestsQuery.isLoading ? (
        <LoadingListRows count={3} />
      ) : requestsQuery.isError ? (
        <ErrorState
          message={requestsQuery.error.message}
          onRetry={() => void requestsQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<PackageCheck className="h-6 w-6" aria-hidden="true" />}
          title={tr.service.emptyDeliveriesTitle}
          description={tr.service.emptyDeliveriesDesc}
        />
      ) : (
        <AnimatedList className="space-y-3">
          {items.map((req) => (
            <AnimatedListItem key={req.id} hoverLift>
              <RequestSummaryCard
                request={req}
                showCustomer
                showTechnician
                actionSlot={
                  <Button
                    type="button"
                    variant="accent"
                    size="sm"
                    onClick={() => setTarget(req)}
                  >
                    <PackageCheck className="h-4 w-4" aria-hidden="true" />
                    <span>{tr.service.deliverBtn}</span>
                  </Button>
                }
              />
            </AnimatedListItem>
          ))}
        </AnimatedList>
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
