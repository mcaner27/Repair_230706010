import { BadgeCheck, FileText, Inbox, Wrench } from 'lucide-react';
import { StatStrip } from '@/components/common/StatStrip';
import { Link } from 'react-router-dom';
import { useRequests } from '@/api/queries';
import { PageHeader } from '@/components/layout/PageHeader';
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
    { label: tr.customer.statTotal, value: totalCount, icon: Inbox, color: '#0b6cac', to: '/customer/requests' },
    { label: tr.customer.statActive, value: activeCount, icon: Wrench, color: '#0d9488' },
    { label: tr.customer.statPendingQuote, value: pendingQuotes.length, icon: FileText, color: '#ea580c' },
    { label: tr.customer.statCompleted, value: completedCount, icon: BadgeCheck, color: '#16a34a' },
  ];

  return (
    <PageTransition className="space-y-6">
      <PageHeader
        title={tr.customer.overviewTitle}
        subtitle={tr.customer.overviewSubtitle(user?.fullName ?? '')}
        actions={
          <Button asChild className="bg-white font-bold text-[#04202e] hover:bg-white/90">
            <Link to="/customer/new">{tr.customer.newRequestCta}</Link>
          </Button>
        }
      />

      {requestsQuery.isLoading ? (
        <Skeleton className="h-20 w-full rounded-[5px]" />
      ) : (
        <StatStrip items={stats} />
      )}

      {/* Actionable pending quotation bar */}
      {pendingQuotes.length > 0 && (
        <div className="flex flex-col gap-3 rounded-[5px] border border-l-4 border-border border-l-[#ea580c] bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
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
          <div className="space-y-2 rounded-[5px] border border-border bg-card shadow-[0_1px_3px_rgba(4,32,46,0.08)] p-4" aria-busy="true">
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
