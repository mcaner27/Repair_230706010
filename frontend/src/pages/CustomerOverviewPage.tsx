import { Link } from 'react-router-dom';
import { useRequests } from '@/api/queries';
import { PageTransition } from '@/components/common/PageTransition';
import { EmptyState, ErrorState } from '@/components/common/StateBlocks';
import { RequestsTable } from '@/components/requests/RequestsTable';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/AuthContext';
import { tr } from '@/i18n/tr';

export function CustomerOverviewPage() {
  const { user } = useAuth();
  const requestsQuery = useRequests({ sort: 'newest' });

  const items = requestsQuery.data ?? [];
  const totalCount = items.length;
  const activeCount = items.filter(
    (r) => r.status !== 'DELIVERED' && r.status !== 'CLOSED'
  ).length;
  const pendingQuotes = items.filter(
    (r) => r.status === 'QUOTED' && r.quotationDecision === 'PENDING'
  );
  const completedCount = items.filter((r) => r.status === 'DELIVERED').length;

  const stats = [
    { label: tr.customer.statTotal, value: totalCount },
    { label: tr.customer.statActive, value: activeCount },
    { label: tr.customer.statPendingQuote, value: pendingQuotes.length },
    { label: tr.customer.statCompleted, value: completedCount },
  ];

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {tr.customer.overviewTitle}
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {tr.customer.overviewSubtitle(user?.fullName ?? '')}
          </p>
        </div>
        <Button asChild>
          <Link to="/customer/new">{tr.customer.newRequestCta}</Link>
        </Button>
      </div>

      {/* Single ruled 4-column summary strip (no pastel icon cards) */}
      {requestsQuery.isLoading ? (
        <Skeleton className="h-20 w-full rounded-[5px]" />
      ) : (
        <div className="grid divide-y divide-border rounded-[5px] border border-border bg-card sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {stats.map((stat) => (
            <div key={stat.label} className="px-4 py-3.5">
              <p className="text-xs text-muted-foreground">{stat.label}</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-foreground">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Actionable pending quotation bar */}
      {pendingQuotes.length > 0 && (
        <div className="flex flex-col gap-3 rounded-[5px] border border-border bg-card px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              {tr.customer.pendingQuoteBannerTitle}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {tr.customer.pendingQuoteBannerDesc(pendingQuotes.length)}
            </p>
          </div>
          <Button asChild size="sm" className="shrink-0">
            <Link to={`/requests/${pendingQuotes[0].id}`}>
              {tr.customer.inspectQuoteAction(pendingQuotes[0].requestNo)}
            </Link>
          </Button>
        </div>
      )}

      {/* Recent requests table */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">
            {tr.customer.recentRequestsTitle}
          </h2>
          {items.length > 0 && (
            <Link
              to="/customer/requests"
              className="text-xs font-medium text-primary hover:underline"
            >
              {tr.customer.viewAllRequests} →
            </Link>
          )}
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
        ) : items.length === 0 ? (
          <EmptyState
            title={tr.customer.emptyRequestsTitle}
            description={tr.customer.emptyRequestsDesc}
            action={
              <Button asChild>
                <Link to="/customer/new">{tr.customer.newRequestCta}</Link>
              </Button>
            }
          />
        ) : (
          <RequestsTable items={items.slice(0, 6)} />
        )}
      </section>
    </PageTransition>
  );
}
