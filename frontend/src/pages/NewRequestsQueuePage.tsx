import { useState } from 'react';
import { Inbox, UserCheck } from 'lucide-react';
import { useRequests } from '@/api/queries';
import { AnimatedList, AnimatedListItem } from '@/components/common/AnimatedList';
import { PageTransition } from '@/components/common/PageTransition';
import { EmptyState, ErrorState, LoadingListRows } from '@/components/common/StateBlocks';
import { RequestSummaryCard } from '@/components/requests/RequestSummaryCard';
import { AssignTechnicianDialog } from '@/components/service/AssignTechnicianDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { tr } from '@/i18n/tr';
import type { RequestSummary } from '@/types/api';

export function NewRequestsQueuePage() {
  const [target, setTarget] = useState<RequestSummary | null>(null);

  // FR-02: NEW requests ordered oldest-first
  const requestsQuery = useRequests({ status: ['NEW'], sort: 'oldest' });
  const items = requestsQuery.data ?? [];

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {tr.service.newRequestsTitle}
            </h1>
            {!requestsQuery.isLoading && (
              <Badge variant="default" className="tabular-nums">
                {tr.common.requestCount(items.length)}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {tr.service.newRequestsSubtitle}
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
          icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
          title={tr.service.emptyNewRequestsTitle}
          description={tr.service.emptyNewRequestsDesc}
        />
      ) : (
        <AnimatedList className="space-y-3">
          {items.map((req) => (
            <AnimatedListItem key={req.id} hoverLift>
              <RequestSummaryCard
                request={req}
                showCustomer
                showTechnician={false}
                actionSlot={
                  <Button
                    type="button"
                    variant="accent"
                    size="sm"
                    onClick={() => setTarget(req)}
                  >
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    <span>{tr.service.assignTechnicianBtn}</span>
                  </Button>
                }
              />
            </AnimatedListItem>
          ))}
        </AnimatedList>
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
