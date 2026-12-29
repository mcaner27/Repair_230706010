import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  ClipboardList,
  Clock,
  FileWarning,
  PlusCircle,
  Wrench,
} from 'lucide-react';
import { useRequests } from '@/api/queries';
import { AnimatedList, AnimatedListItem, HoverLiftCard } from '@/components/common/AnimatedList';
import { PageTransition } from '@/components/common/PageTransition';
import { EmptyState, ErrorState, LoadingListRows } from '@/components/common/StateBlocks';
import { RequestSummaryCard } from '@/components/requests/RequestSummaryCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
    {
      label: tr.customer.statTotal,
      value: totalCount,
      icon: ClipboardList,
      color: 'bg-indigo-500/12 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
    },
    {
      label: tr.customer.statActive,
      value: activeCount,
      icon: Wrench,
      color: 'bg-sky-500/12 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
    },
    {
      label: tr.customer.statPendingQuote,
      value: pendingQuotes.length,
      icon: Clock,
      color: 'bg-amber-500/12 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
    },
    {
      label: tr.customer.statCompleted,
      value: completedCount,
      icon: BadgeCheck,
      color: 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
    },
  ];

  return (
    <PageTransition className="space-y-8">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {tr.customer.overviewTitle}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {tr.customer.overviewSubtitle(user?.fullName ?? '')}
          </p>
        </div>
        <Button asChild variant="accent" size="lg">
          <Link to="/customer/new">
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>{tr.customer.newRequestCta}</span>
          </Link>
        </Button>
      </div>

      {/* KPI summary cards */}
      {requestsQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="p-5 space-y-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-16" />
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <HoverLiftCard key={stat.label}>
                <Card>
                  <CardContent className="flex items-center justify-between p-5">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                      <p className="mt-2 text-3xl font-bold tracking-tight text-foreground tabular-nums">
                        {stat.value}
                      </p>
                    </div>
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.color}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </CardContent>
                </Card>
              </HoverLiftCard>
            );
          })}
        </div>
      )}

      {/* Actionable alert banner if any quotation awaits decision */}
      {pendingQuotes.length > 0 && (
        <Card className="border-amber-300/80 bg-amber-50/70 dark:border-amber-800/70 dark:bg-amber-950/30">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
                <FileWarning className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  {tr.customer.pendingQuoteBannerTitle}
                </h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {tr.customer.pendingQuoteBannerDesc(pendingQuotes.length)}
                </p>
              </div>
            </div>
            <Button asChild variant="default" size="sm" className="shrink-0">
              <Link to={`/requests/${pendingQuotes[0].id}`}>
                <span>{tr.customer.inspectQuoteAction(pendingQuotes[0].requestNo)}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Recent requests */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">
            {tr.customer.recentRequestsTitle}
          </h2>
          {items.length > 0 && (
            <Button asChild variant="ghost" size="sm">
              <Link to="/customer/requests">
                <span>{tr.customer.viewAllRequests}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          )}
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
            title={tr.customer.emptyRequestsTitle}
            description={tr.customer.emptyRequestsDesc}
            action={
              <Button asChild variant="accent">
                <Link to="/customer/new">
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{tr.customer.newRequestCta}</span>
                </Link>
              </Button>
            }
          />
        ) : (
          <AnimatedList className="space-y-3">
            {items.slice(0, 5).map((req) => (
              <AnimatedListItem key={req.id} hoverLift>
                <RequestSummaryCard request={req} />
              </AnimatedListItem>
            ))}
          </AnimatedList>
        )}
      </section>
    </PageTransition>
  );
}
