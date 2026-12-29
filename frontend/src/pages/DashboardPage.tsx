import { ClipboardList, FileText, PackageCheck, UserPlus, Wrench } from 'lucide-react';
import { StatStrip, type StatItem } from '@/components/common/StatStrip';
import { Initials } from '@/components/common/Initials';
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
  useDashboard,
  useOpenRequestsReport,
  usePendingQuotationsReport,
  useTechnicians,
} from '@/api/queries';
import { PageHeader } from '@/components/layout/PageHeader';
import { PageTransition } from '@/components/common/PageTransition';
import { EmptyState, ErrorState } from '@/components/common/StateBlocks';
import { StatusBadge } from '@/components/common/StatusBadge';
import { STATUS_VISUALS } from '@/components/common/statusConfig';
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

  const isService = user?.role === 'SERVICE_EMPLOYEE';
  const kpiItems: StatItem[] = dashboard
    ? [
        {
          label: tr.dashboard.kpiTotal,
          value: dashboard.totals.totalRequests,
          icon: ClipboardList,
          color: '#0b6cac',
          to: isService ? '/service/requests' : undefined,
        },
        {
          label: tr.dashboard.kpiOpen,
          value: dashboard.totals.openRequests,
          icon: Wrench,
          color: '#0d9488',
        },
        {
          label: tr.dashboard.kpiAwaitingAssignment,
          value: dashboard.totals.awaitingAssignment,
          icon: UserPlus,
          color: '#4f46e5',
          to: isService ? '/service/new-requests' : undefined,
        },
        {
          label: tr.dashboard.kpiPendingQuotations,
          value: dashboard.totals.pendingQuotations,
          icon: FileText,
          color: '#ea580c',
        },
        {
          label: tr.dashboard.kpiAwaitingDelivery,
          value: dashboard.totals.awaitingDelivery,
          icon: PackageCheck,
          color: '#16a34a',
          to: isService ? '/service/deliveries' : undefined,
        },
      ]
    : [];

  return (
    <PageTransition className="space-y-6">
      <PageHeader title={tr.dashboard.pageTitle} subtitle={tr.dashboard.pageSubtitle} />

      {dashboardQuery.isLoading ? (
        <Skeleton className="h-20 w-full rounded-[5px]" />
      ) : dashboardQuery.isError ? (
        <ErrorState
          message={dashboardQuery.error.message}
          onRetry={() => void dashboardQuery.refetch()}
        />
      ) : (
        <StatStrip items={kpiItems} />
      )}

      {/* Charts + Workload Table */}
      {dashboard && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Status Distribution */}
          <section className="rounded-[5px] border border-border bg-card shadow-[0_1px_3px_rgba(4,32,46,0.08)] p-5 lg:col-span-5">
            <div className="mb-4">
              <h2 className="text-base font-bold text-foreground">
                {tr.dashboard.statusChartTitle}
              </h2>
              <p className="text-xs text-muted-foreground">
                {tr.dashboard.statusChartSubtitle}
              </p>
            </div>

            {nonZeroStatuses.length === 0 ? (
              <EmptyState title={tr.common.noData} />
            ) : (
              <div className="grid items-center gap-4 sm:grid-cols-2">
                <div className="relative h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={nonZeroStatuses}
                        dataKey="count"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={76}
                        paddingAngle={1.5}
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
                          borderRadius: '4px',
                          border: '1px solid var(--border)',
                          backgroundColor: 'var(--card)',
                          color: 'var(--card-foreground)',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono text-xl font-bold tabular-nums text-foreground">
                      {dashboard.totals.totalRequests}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {tr.common.totalLabel}
                    </span>
                  </div>
                </div>

                <ul className="divide-y divide-border text-xs">
                  {dashboard.statusCounts.map((item) => (
                    <li
                      key={item.status}
                      className="flex items-center justify-between gap-2 py-1"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2 w-2 shrink-0 rounded-[2px]"
                          style={{ backgroundColor: STATUS_VISUALS[item.status].chartColor }}
                          aria-hidden="true"
                        />
                        <span className="truncate text-foreground">{item.label}</span>
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-foreground">
                        {item.count}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Last 7 Days */}
          <section className="rounded-[5px] border border-border bg-card shadow-[0_1px_3px_rgba(4,32,46,0.08)] p-5 lg:col-span-4">
            <div className="mb-4">
              <h2 className="text-base font-bold text-foreground">
                {tr.dashboard.last7DaysTitle}
              </h2>
              <p className="text-xs text-muted-foreground">
                {tr.dashboard.last7DaysSubtitle}
              </p>
            </div>

            {!hasLast7DaysActivity ? (
              <div className="flex h-48 flex-col items-center justify-center rounded-[4px] border border-dashed border-border bg-muted/25 px-4 text-center">
                <p className="text-xs font-semibold text-foreground">
                  {tr.dashboard.last7DaysEmptyTitle}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {tr.dashboard.last7DaysEmptyDesc}
                </p>
                {dashboard.last7Days.length >= 2 && (
                  <span className="mt-2.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                    {formatDate(dashboard.last7Days[0].date)} –{' '}
                    {formatDate(dashboard.last7Days[dashboard.last7Days.length - 1].date)}
                  </span>
                )}
              </div>
            ) : (
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dashboard.last7Days.map((d) => ({
                      ...d,
                      shortDate: formatShortDate(d.date),
                    }))}
                    margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="2 2"
                      vertical={false}
                      stroke="var(--border)"
                    />
                    <XAxis
                      dataKey="shortDate"
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }}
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
                        borderRadius: '4px',
                        border: '1px solid var(--border)',
                        backgroundColor: 'var(--card)',
                        color: 'var(--card-foreground)',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="count"
                      fill="var(--primary)"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={28}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Compact Technician Workload Ledger */}
          <section className="rounded-[5px] border border-border bg-card shadow-[0_1px_3px_rgba(4,32,46,0.08)] p-5 lg:col-span-3">
            <div className="mb-4">
              <h2 className="text-base font-bold text-foreground">
                {tr.dashboard.workloadTitle}
              </h2>
              <p className="text-xs text-muted-foreground">
                {tr.dashboard.workloadSubtitle}
              </p>
            </div>

            <div className="divide-y divide-border border-t border-border">
              {dashboard.technicianWorkload.map((tech) => {
                const pct = Math.round((tech.openRequestCount / maxWorkload) * 100);
                return (
                  <div key={tech.technicianId} className="py-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-medium text-foreground">
                        <Initials name={tech.fullName} />
                        {tech.fullName}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-foreground">
                        {tr.common.openJobsCount(tech.openRequestCount)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-[2px] bg-muted">
                      <div
                        style={{ width: `${tech.openRequestCount === 0 ? 0 : pct}%` }}
                        className="h-full bg-gradient-to-r from-[#0b6cac] to-[#39a5ea]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Table 1: Selected Technician's Open Requests */}
      <section className="rounded-[5px] border border-border bg-card shadow-[0_1px_3px_rgba(4,32,46,0.08)]">
        <div className="flex flex-col gap-3 border-b border-border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-foreground">
              {tr.dashboard.reportOpenTitle}
            </h2>
            <p className="text-xs text-muted-foreground">
              {tr.dashboard.reportOpenSubtitle}
            </p>
          </div>
          <select
            value={selectedTechId ? String(selectedTechId) : ''}
            onChange={(e) => setSelectedTechId(Number(e.target.value))}
            aria-label={tr.dashboard.selectTechnicianLabel}
            className="h-9 rounded-[5px] border border-input bg-background px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-60"
          >
            {technicians.map((t) => (
              <option key={t.id} value={String(t.id)}>
                {t.fullName} ({tr.common.openJobsCount(t.openRequestCount)})
              </option>
            ))}
          </select>
        </div>

        <div className="p-0">
          {openRequestsQuery.isLoading || techniciansQuery.isLoading ? (
            <div className="space-y-2 p-4" aria-busy="true">
              <Skeleton className="h-8 w-full rounded-[3px]" />
              <Skeleton className="h-10 w-full rounded-[3px]" />
            </div>
          ) : openRequestsQuery.isError ? (
            <div className="p-4">
              <ErrorState
                message={openRequestsQuery.error.message}
                onRetry={() => void openRequestsQuery.refetch()}
              />
            </div>
          ) : openRequests.length === 0 ? (
            <div className="p-4">
              <EmptyState title={tr.dashboard.reportOpenEmpty} />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-primary/[0.07] text-xs font-bold text-foreground/80">
                    <th className="whitespace-nowrap px-4 py-2.5">{tr.dashboard.colRequestNo}</th>
                    <th className="whitespace-nowrap px-4 py-2.5">{tr.dashboard.colCustomer}</th>
                    <th className="whitespace-nowrap px-4 py-2.5">{tr.dashboard.colDevice}</th>
                    <th className="whitespace-nowrap px-4 py-2.5">{tr.dashboard.colStatus}</th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right">{tr.dashboard.colAmount}</th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right">{tr.dashboard.colQuotationDate}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {openRequests.map((row) => (
                    <tr key={row.requestId} className="hover:bg-primary/[0.04]">
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs font-semibold tabular-nums">
                        <Link
                          to={`/requests/${row.requestId}`}
                          className="text-primary hover:underline"
                        >
                          {row.requestNo}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-medium text-foreground">
                        {row.customerName}
                      </td>
                      <td className="px-4 py-2.5 text-foreground">
                        {row.device.brand} {row.device.model}{' '}
                        <span className="text-xs text-muted-foreground">
                          ({tr.deviceTypes[row.device.deviceType]})
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5">
                        <StatusBadge
                          status={row.status}
                          label={row.statusLabel}
                          size="sm"
                        />
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono text-xs font-medium tabular-nums text-foreground">
                        {formatCurrency(row.totalAmount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono text-xs tabular-nums text-muted-foreground">
                        {formatDateTime(row.quotationDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Table 2: Quotations Awaiting Customer Decision */}
      <section className="rounded-[5px] border border-border bg-card shadow-[0_1px_3px_rgba(4,32,46,0.08)]">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3.5">
          <div>
            <h2 className="text-base font-bold text-foreground">
              {tr.dashboard.reportPendingTitle}
            </h2>
            <p className="text-xs text-muted-foreground">
              {tr.dashboard.reportPendingSubtitle}
            </p>
          </div>
          <span className="rounded-[4px] border border-border bg-background px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums">
            {tr.common.quotationCount(pendingQuotations.length)}
          </span>
        </div>

        <div>
          {pendingQuotationsQuery.isLoading ? (
            <div className="space-y-2 p-4" aria-busy="true">
              <Skeleton className="h-8 w-full rounded-[3px]" />
              <Skeleton className="h-10 w-full rounded-[3px]" />
            </div>
          ) : pendingQuotationsQuery.isError ? (
            <div className="p-4">
              <ErrorState
                message={pendingQuotationsQuery.error.message}
                onRetry={() => void pendingQuotationsQuery.refetch()}
              />
            </div>
          ) : pendingQuotations.length === 0 ? (
            <div className="p-4">
              <EmptyState title={tr.dashboard.reportPendingEmpty} />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-primary/[0.07] text-xs font-bold text-foreground/80">
                    <th className="whitespace-nowrap px-4 py-2.5">{tr.dashboard.colRequestNo}</th>
                    <th className="whitespace-nowrap px-4 py-2.5">{tr.dashboard.colCustomer}</th>
                    <th className="whitespace-nowrap px-4 py-2.5">{tr.dashboard.colDevice}</th>
                    <th className="whitespace-nowrap px-4 py-2.5">{tr.dashboard.colTechnician}</th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right">{tr.dashboard.colAmount}</th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right">{tr.dashboard.colValidUntil}</th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right">{tr.dashboard.colQuotationDate}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pendingQuotations.map((item) => (
                    <tr key={item.quotationId} className="hover:bg-primary/[0.04]">
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs font-semibold tabular-nums">
                        <Link
                          to={`/requests/${item.requestId}`}
                          className="text-primary hover:underline"
                        >
                          {item.requestNo}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-medium text-foreground">
                        {item.customerName}
                      </td>
                      <td className="px-4 py-2.5 text-foreground">
                        {item.device.brand} {item.device.model}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-xs text-muted-foreground">
                        {item.technicianName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono tabular-nums">
                        <div className="text-xs font-semibold text-foreground">
                          {formatCurrency(item.totalAmount)}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {formatCurrency(item.labourCost)} + {formatCurrency(item.partsCost)}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono text-xs tabular-nums text-muted-foreground">
                        <div>{formatDate(item.validUntil)}</div>
                        <div>
                          {item.estimatedDays} {tr.common.daysUnit}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono text-xs tabular-nums text-muted-foreground">
                        {formatDateTime(item.quotationDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
