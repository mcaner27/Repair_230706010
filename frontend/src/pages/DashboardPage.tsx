import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  CalendarDays,
  ClipboardList,
  Clock,
  FolderOpen,
  Inbox,
  PackageCheck,
  Users,
} from 'lucide-react';
import {
  useDashboard,
  useOpenRequestsReport,
  usePendingQuotationsReport,
  useTechnicians,
} from '@/api/queries';
import { HoverLiftCard } from '@/components/common/AnimatedList';
import { DeviceTypeIcon } from '@/components/common/DeviceTypeIcon';
import { PageTransition } from '@/components/common/PageTransition';
import { EmptyState, ErrorState } from '@/components/common/StateBlocks';
import { StatusBadge } from '@/components/common/StatusBadge';
import { STATUS_VISUALS } from '@/components/common/statusConfig';
import { CountUpNumber } from '@/components/dashboard/CountUpNumber';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/AuthContext';
import { tr } from '@/i18n/tr';
import { formatCurrency, formatDate, formatDateTime, formatShortDate } from '@/lib/format';

export function DashboardPage() {
  const { user } = useAuth();
  const dashboardQuery = useDashboard();
  const techniciansQuery = useTechnicians();
  const pendingQuotationsQuery = usePendingQuotationsReport();

  const [selectedTechId, setSelectedTechId] = useState<number | null>(null);

  // Pick a sensible initial technician once data loads
  useEffect(() => {
    if (selectedTechId !== null) return;
    const technicians = techniciansQuery.data;
    if (!technicians || technicians.length === 0) return;

    if (user?.role === 'TECHNICIAN' && technicians.some((t) => t.id === user.id)) {
      setSelectedTechId(user.id);
      return;
    }

    const busiest = dashboardQuery.data?.technicianWorkload[0]?.technicianId;
    if (busiest && technicians.some((t) => t.id === busiest)) {
      setSelectedTechId(busiest);
    } else {
      setSelectedTechId(technicians[0].id);
    }
  }, [selectedTechId, techniciansQuery.data, dashboardQuery.data, user]);

  const openRequestsQuery = useOpenRequestsReport(selectedTechId);

  const dashboard = dashboardQuery.data;
  const technicians = techniciansQuery.data ?? [];
  const pendingQuotations = pendingQuotationsQuery.data ?? [];
  const openRequests = openRequestsQuery.data ?? [];

  const nonZeroStatuses = (dashboard?.statusCounts ?? []).filter((s) => s.count > 0);
  const hasLast7DaysActivity = (dashboard?.last7Days ?? []).some((d) => d.count > 0);
  const maxWorkload = Math.max(
    1,
    ...(dashboard?.technicianWorkload ?? []).map((t) => t.openRequestCount)
  );

  const kpiCards = dashboard
    ? [
        {
          label: tr.dashboard.kpiTotal,
          value: dashboard.totals.totalRequests,
          icon: ClipboardList,
          iconStyle: 'bg-indigo-500/12 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
        },
        {
          label: tr.dashboard.kpiOpen,
          value: dashboard.totals.openRequests,
          icon: FolderOpen,
          iconStyle: 'bg-sky-500/12 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
        },
        {
          label: tr.dashboard.kpiAwaitingAssignment,
          value: dashboard.totals.awaitingAssignment,
          icon: Inbox,
          iconStyle: 'bg-violet-500/12 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
        },
        {
          label: tr.dashboard.kpiPendingQuotations,
          value: dashboard.totals.pendingQuotations,
          icon: Clock,
          iconStyle: 'bg-amber-500/12 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
        },
        {
          label: tr.dashboard.kpiAwaitingDelivery,
          value: dashboard.totals.awaitingDelivery,
          icon: PackageCheck,
          iconStyle: 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
        },
      ]
    : [];

  return (
    <PageTransition className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {tr.dashboard.pageTitle}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{tr.dashboard.pageSubtitle}</p>
      </div>

      {/* KPI Row */}
      {dashboardQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i} className="p-5 space-y-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-14" />
            </Card>
          ))}
        </div>
      ) : dashboardQuery.isError ? (
        <ErrorState
          message={dashboardQuery.error.message}
          onRetry={() => void dashboardQuery.refetch()}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <HoverLiftCard key={card.label}>
                <Card>
                  <CardContent className="flex items-center justify-between p-5">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">{card.label}</p>
                      <p className="mt-2 text-3xl font-bold tracking-tight text-foreground tabular-nums">
                        <CountUpNumber value={card.value} />
                      </p>
                    </div>
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.iconStyle}`}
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

      {/* Charts + Workload Row */}
      {dashboard && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Status Distribution Donut Chart */}
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>{tr.dashboard.statusChartTitle}</CardTitle>
              <CardDescription>{tr.dashboard.statusChartSubtitle}</CardDescription>
            </CardHeader>
            <CardContent>
              {nonZeroStatuses.length === 0 ? (
                <EmptyState title={tr.common.noData} />
              ) : (
                <div className="grid items-center gap-6 sm:grid-cols-2">
                  <div className="relative h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={nonZeroStatuses}
                          dataKey="count"
                          nameKey="label"
                          cx="50%"
                          cy="50%"
                          innerRadius={56}
                          outerRadius={86}
                          paddingAngle={2.5}
                          strokeWidth={0}
                        >
                          {nonZeroStatuses.map((entry) => (
                            <Cell
                              key={entry.status}
                              fill={STATUS_VISUALS[entry.status].chartColor}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value: number) => [
                            tr.common.requestsUnit(value),
                            tr.common.countLabel,
                          ]}
                          contentStyle={{
                            borderRadius: '12px',
                            border: '1px solid var(--border)',
                            backgroundColor: 'var(--card)',
                            color: 'var(--card-foreground)',
                            fontSize: '12px',
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-bold tabular-nums text-foreground">
                        {dashboard.totals.totalRequests}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {tr.common.totalLabel}
                      </span>
                    </div>
                  </div>

                  <ul className="space-y-2 text-xs">
                    {dashboard.statusCounts.map((item) => (
                      <li
                        key={item.status}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: STATUS_VISUALS[item.status].chartColor }}
                            aria-hidden="true"
                          />
                          <span className="truncate text-foreground">{item.label}</span>
                        </span>
                        <span className="font-semibold tabular-nums text-muted-foreground">
                          {item.count}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Last 7 Days Bar Chart */}
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>{tr.dashboard.last7DaysTitle}</CardTitle>
              <CardDescription>{tr.dashboard.last7DaysSubtitle}</CardDescription>
            </CardHeader>
            <CardContent>
              {!hasLast7DaysActivity ? (
                <div className="flex h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/30 px-6 text-center">
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                    <CalendarDays className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-foreground">
                    {tr.dashboard.last7DaysEmptyTitle}
                  </p>
                  <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                    {tr.dashboard.last7DaysEmptyDesc}
                  </p>
                  {dashboard.last7Days.length >= 2 && (
                    <span className="mt-3 rounded-full bg-card px-3 py-1 text-[11px] font-medium tabular-nums text-muted-foreground border border-border">
                      {formatDate(dashboard.last7Days[0].date)} –{' '}
                      {formatDate(dashboard.last7Days[dashboard.last7Days.length - 1].date)}
                    </span>
                  )}
                </div>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={dashboard.last7Days.map((d) => ({
                        ...d,
                        shortDate: formatShortDate(d.date),
                      }))}
                      margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="var(--border)"
                      />
                      <XAxis
                        dataKey="shortDate"
                        tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(value: number) => [
                          tr.common.requestsUnit(value),
                          tr.common.newRequestSeriesLabel,
                        ]}
                        labelFormatter={(label) => tr.common.datePrefix(String(label))}
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid var(--border)',
                          backgroundColor: 'var(--card)',
                          color: 'var(--card-foreground)',
                          fontSize: '12px',
                        }}
                      />
                      <Bar
                        dataKey="count"
                        fill="#0d9488"
                        radius={[8, 8, 0, 0]}
                        maxBarSize={36}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Technician Workload Overview */}
          <Card className="lg:col-span-12">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                    <span>{tr.dashboard.workloadTitle}</span>
                  </CardTitle>
                  <CardDescription>{tr.dashboard.workloadSubtitle}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {dashboard.technicianWorkload.map((tech) => {
                  const pct = Math.round((tech.openRequestCount / maxWorkload) * 100);
                  return (
                    <div
                      key={tech.technicianId}
                      className="rounded-xl border border-border bg-muted/30 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-foreground">
                          {tech.fullName}
                        </span>
                        <Badge
                          variant={tech.openRequestCount === 0 ? 'accent' : 'secondary'}
                          className="tabular-nums"
                        >
                          {tr.common.openJobsCount(tech.openRequestCount)}
                        </Badge>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          style={{ width: `${tech.openRequestCount === 0 ? 4 : pct}%` }}
                          className={`h-full rounded-full transition-all duration-300 ${
                            tech.openRequestCount === 0
                              ? 'bg-emerald-500'
                              : tech.openRequestCount >= 4
                                ? 'bg-amber-500'
                                : 'bg-indigo-600 dark:bg-indigo-400'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* FR-08 (a): Selected Technician's Open Requests */}
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>{tr.dashboard.reportOpenTitle}</CardTitle>
            <CardDescription>{tr.dashboard.reportOpenSubtitle}</CardDescription>
          </div>
          <div className="w-full sm:w-64">
            <Select
              value={selectedTechId ? String(selectedTechId) : ''}
              onValueChange={(val) => setSelectedTechId(Number(val))}
            >
              <SelectTrigger aria-label={tr.dashboard.selectTechnicianLabel}>
                <SelectValue placeholder={tr.dashboard.selectTechnicianLabel} />
              </SelectTrigger>
              <SelectContent>
                {technicians.map((t) => (
                  <SelectItem key={t.id} value={String(t.id)}>
                    {t.fullName} ({tr.common.openJobsCount(t.openRequestCount)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent>
          {openRequestsQuery.isLoading || techniciansQuery.isLoading ? (
            <div className="space-y-3" aria-busy="true">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : openRequestsQuery.isError ? (
            <ErrorState
              message={openRequestsQuery.error.message}
              onRetry={() => void openRequestsQuery.refetch()}
            />
          ) : openRequests.length === 0 ? (
            <EmptyState title={tr.dashboard.reportOpenEmpty} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 pr-4">{tr.dashboard.colRequestNo}</th>
                    <th className="py-3 pr-4">{tr.dashboard.colCustomer}</th>
                    <th className="py-3 pr-4">{tr.dashboard.colDevice}</th>
                    <th className="py-3 pr-4">{tr.dashboard.colStatus}</th>
                    <th className="py-3 pr-4 text-right">{tr.dashboard.colAmount}</th>
                    <th className="py-3 text-right">{tr.dashboard.colQuotationDate}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {openRequests.map((row) => (
                    <tr
                      key={row.requestId}
                      className="transition-colors hover:bg-muted/40"
                    >
                      <td className="py-3.5 pr-4 font-semibold tabular-nums">
                        <Link
                          to={`/requests/${row.requestId}`}
                          className="inline-flex items-center gap-1 text-primary hover:underline dark:text-teal-300"
                        >
                          <span>{row.requestNo}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </td>
                      <td className="py-3.5 pr-4 font-medium text-foreground">
                        {row.customerName}
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-2">
                          <DeviceTypeIcon
                            type={row.device.deviceType}
                            className="h-4 w-4 text-teal-600 dark:text-teal-400"
                          />
                          <span className="text-foreground">
                            {row.device.brand} {row.device.model}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusBadge
                          status={row.status}
                          label={row.statusLabel}
                          size="sm"
                        />
                      </td>
                      <td className="py-3.5 pr-4 text-right font-semibold tabular-nums text-foreground">
                        {formatCurrency(row.totalAmount)}
                      </td>
                      <td className="py-3.5 text-right text-xs tabular-nums text-muted-foreground">
                        {formatDateTime(row.quotationDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* FR-08 (b): Quotations Awaiting Customer Decision */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>{tr.dashboard.reportPendingTitle}</CardTitle>
              <CardDescription>{tr.dashboard.reportPendingSubtitle}</CardDescription>
            </div>
            <Badge variant="secondary" className="tabular-nums">
              {tr.common.quotationCount(pendingQuotations.length)}
            </Badge>
          </div>
        </CardHeader>

        <CardContent>
          {pendingQuotationsQuery.isLoading ? (
            <div className="space-y-3" aria-busy="true">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : pendingQuotationsQuery.isError ? (
            <ErrorState
              message={pendingQuotationsQuery.error.message}
              onRetry={() => void pendingQuotationsQuery.refetch()}
            />
          ) : pendingQuotations.length === 0 ? (
            <EmptyState title={tr.dashboard.reportPendingEmpty} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 pr-4">{tr.dashboard.colRequestNo}</th>
                    <th className="py-3 pr-4">{tr.dashboard.colCustomer}</th>
                    <th className="py-3 pr-4">{tr.dashboard.colDevice}</th>
                    <th className="py-3 pr-4">{tr.dashboard.colTechnician}</th>
                    <th className="py-3 pr-4 text-right">{tr.dashboard.colAmount}</th>
                    <th className="py-3 pr-4 text-right">{tr.dashboard.colValidUntil}</th>
                    <th className="py-3 text-right">{tr.dashboard.colQuotationDate}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pendingQuotations.map((item) => (
                    <tr
                      key={item.quotationId}
                      className="transition-colors hover:bg-muted/40"
                    >
                      <td className="py-3.5 pr-4 font-semibold tabular-nums">
                        <Link
                          to={`/requests/${item.requestId}`}
                          className="inline-flex items-center gap-1 text-primary hover:underline dark:text-teal-300"
                        >
                          <span>{item.requestNo}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </td>
                      <td className="py-3.5 pr-4 font-medium text-foreground">
                        {item.customerName}
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-2">
                          <DeviceTypeIcon
                            type={item.device.deviceType}
                            className="h-4 w-4 text-teal-600 dark:text-teal-400"
                          />
                          <span className="text-foreground">
                            {item.device.brand} {item.device.model}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-muted-foreground">
                        {item.technicianName}
                      </td>
                      <td className="py-3.5 pr-4 text-right tabular-nums">
                        <div className="font-semibold text-foreground">
                          {formatCurrency(item.totalAmount)}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {formatCurrency(item.labourCost)} + {formatCurrency(item.partsCost)}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-right text-xs tabular-nums text-muted-foreground">
                        <div>{formatDate(item.validUntil)}</div>
                        <div>
                          {item.estimatedDays} {tr.common.daysUnit}
                        </div>
                      </td>
                      <td className="py-3.5 text-right text-xs tabular-nums text-muted-foreground">
                        {formatDateTime(item.quotationDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </PageTransition>
  );
}
