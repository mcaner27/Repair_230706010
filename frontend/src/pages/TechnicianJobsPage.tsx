import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, Sparkles, Wrench } from 'lucide-react';
import { useRequests } from '@/api/queries';
import { AnimatedList, AnimatedListItem, HoverLiftCard } from '@/components/common/AnimatedList';
import { PageTransition } from '@/components/common/PageTransition';
import { EmptyState, ErrorState, LoadingListRows } from '@/components/common/StateBlocks';
import { RequestSummaryCard } from '@/components/requests/RequestSummaryCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { tr } from '@/i18n/tr';
import type { RequestStatus } from '@/types/api';

const ACTIONABLE_STATUSES = new Set<RequestStatus>([
  'ASSIGNED',
  'UNDER_INSPECTION',
  'APPROVED',
  'IN_REPAIR',
]);

type JobTab = 'actionable' | 'all' | 'waiting' | 'finished';

export function TechnicianJobsPage() {
  const [tab, setTab] = useState<JobTab>('all');
  const [search, setSearch] = useState('');

  const requestsQuery = useRequests({ sort: 'oldest' });
  const items = requestsQuery.data ?? [];

  const counts = useMemo(() => {
    const actionable = items.filter((r) => ACTIONABLE_STATUSES.has(r.status)).length;
    const waiting = items.filter((r) => r.status === 'QUOTED' || r.status === 'REPAIRED').length;
    const finished = items.filter((r) => r.status === 'DELIVERED' || r.status === 'CLOSED').length;
    return { total: items.length, actionable, waiting, finished };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    return items.filter((item) => {
      if (tab === 'actionable' && !ACTIONABLE_STATUSES.has(item.status)) return false;
      if (tab === 'waiting' && item.status !== 'QUOTED' && item.status !== 'REPAIRED') return false;
      if (tab === 'finished' && item.status !== 'DELIVERED' && item.status !== 'CLOSED') return false;
      if (!q) return true;
      return [
        item.requestNo,
        item.customer.fullName,
        item.device.brand,
        item.device.model,
        item.device.serialNumber,
        item.faultDescription,
      ]
        .join(' ')
        .toLocaleLowerCase('tr-TR')
        .includes(q);
    });
  }, [items, tab, search]);

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {tr.technician.jobsTitle}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{tr.technician.jobsSubtitle}</p>
      </div>

      {/* Quick technician workload strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <HoverLiftCard>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-muted-foreground">
                {tr.technician.statActionable}
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-teal-600 dark:text-teal-400">
                {counts.actionable}
              </p>
            </CardContent>
          </Card>
        </HoverLiftCard>
        <HoverLiftCard>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-muted-foreground">
                {tr.technician.statWaiting}
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-foreground">
                {counts.waiting}
              </p>
            </CardContent>
          </Card>
        </HoverLiftCard>
        <HoverLiftCard>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-muted-foreground">
                {tr.technician.statFinished}
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-muted-foreground">
                {counts.finished}
              </p>
            </CardContent>
          </Card>
        </HoverLiftCard>
      </div>

      {/* Filter tabs + search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={tab} onValueChange={(v) => setTab(v as JobTab)}>
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="all">{tr.technician.tabAll(counts.total)}</TabsTrigger>
            <TabsTrigger value="actionable">
              {tr.technician.tabActionable(counts.actionable)}
            </TabsTrigger>
            <TabsTrigger value="waiting">{tr.technician.tabWaiting(counts.waiting)}</TabsTrigger>
            <TabsTrigger value="finished">
              {tr.technician.tabFinished(counts.finished)}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative w-full lg:w-72">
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
      </div>

      {requestsQuery.isLoading ? (
        <LoadingListRows count={4} />
      ) : requestsQuery.isError ? (
        <ErrorState
          message={requestsQuery.error.message}
          onRetry={() => void requestsQuery.refetch()}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Wrench className="h-6 w-6" aria-hidden="true" />}
          title={tr.technician.emptyJobsTitle}
          description={
            tab !== 'all' || search.trim()
              ? tr.technician.emptyFilteredJobs
              : tr.technician.emptyJobsDesc
          }
          action={
            tab !== 'all' || search.trim() ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setTab('all');
                  setSearch('');
                }}
              >
                {tr.technician.showAllJobs}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <AnimatedList className="space-y-3">
          {filtered.map((req) => {
            const nextActionText = tr.technician.nextActionBadge[req.status];
            return (
              <AnimatedListItem key={req.id} hoverLift>
                <RequestSummaryCard
                  request={req}
                  showCustomer
                  showTechnician={false}
                  highlightBadge={
                    nextActionText ? (
                      <Badge variant="accent">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        <span>{nextActionText}</span>
                      </Badge>
                    ) : undefined
                  }
                  actionSlot={
                    nextActionText ? (
                      <Button asChild variant="accent" size="sm">
                        <Link to={`/requests/${req.id}`}>
                          <span>{nextActionText}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </Button>
                    ) : undefined
                  }
                />
              </AnimatedListItem>
            );
          })}
        </AnimatedList>
      )}
    </PageTransition>
  );
}
