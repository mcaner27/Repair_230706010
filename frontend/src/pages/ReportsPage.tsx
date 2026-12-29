import { useMemo, useState } from 'react';
import { isApiClientError } from '@/api/errors';
import { useRequestsReport } from '@/api/queries';
import { PageTransition } from '@/components/common/PageTransition';
import { EmptyState, ErrorState } from '@/components/common/StateBlocks';
import { ALL_DEVICE_TYPES, ALL_REQUEST_STATUSES } from '@/components/common/statusConfig';
import { RequestsTable } from '@/components/requests/RequestsTable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { tr } from '@/i18n/tr';
import { cn } from '@/lib/utils';
import type { DeviceType, RequestsReportParams, RequestStatus } from '@/types/api';

export function ReportsPage() {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedStatuses, setSelectedStatuses] = useState<RequestStatus[]>([]);
  const [deviceType, setDeviceType] = useState<DeviceType | 'ALL'>('ALL');

  const queryParams = useMemo<RequestsReportParams>(() => {
    const params: RequestsReportParams = {};
    if (fromDate) params.from = fromDate;
    if (toDate) params.to = toDate;
    if (selectedStatuses.length > 0) params.status = selectedStatuses;
    if (deviceType !== 'ALL') params.deviceType = deviceType;
    return params;
  }, [fromDate, toDate, selectedStatuses, deviceType]);

  const reportQuery = useRequestsReport(queryParams);

  const fieldErrors = useMemo<Record<string, string>>(() => {
    if (
      reportQuery.isError &&
      isApiClientError(reportQuery.error) &&
      reportQuery.error.httpStatus === 400 &&
      reportQuery.error.fields
    ) {
      return reportQuery.error.fields;
    }
    return {};
  }, [reportQuery.isError, reportQuery.error]);

  const hasNonValidationError =
    reportQuery.isError && Object.keys(fieldErrors).length === 0;

  const toggleStatus = (status: RequestStatus) => {
    setSelectedStatuses((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
  };

  const handleClearFilters = () => {
    setFromDate('');
    setToDate('');
    setSelectedStatuses([]);
    setDeviceType('ALL');
  };

  const hasActiveFilters =
    Boolean(fromDate) ||
    Boolean(toDate) ||
    selectedStatuses.length > 0 ||
    deviceType !== 'ALL';

  const count = reportQuery.data?.count ?? 0;
  const items = reportQuery.data?.items ?? [];

  return (
    <PageTransition className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {tr.reports.pageTitle}
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {tr.reports.pageSubtitle}
          </p>
        </div>
      </div>

      {/* Filter Panel */}
      <section
        aria-label="Rapor filtreleri"
        className="rounded-[5px] border border-border bg-card p-4 space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          {/* From Date */}
          <div className="space-y-1.5">
            <Label htmlFor="report-from">{tr.reports.fromLabel}</Label>
            <Input
              id="report-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-invalid={Boolean(fieldErrors.from)}
              aria-describedby={fieldErrors.from ? 'report-from-error' : undefined}
              className="font-mono text-xs"
            />
            {fieldErrors.from && (
              <p
                id="report-from-error"
                role="alert"
                className="text-xs font-medium text-destructive"
              >
                {fieldErrors.from}
              </p>
            )}
          </div>

          {/* To Date */}
          <div className="space-y-1.5">
            <Label htmlFor="report-to">{tr.reports.toLabel}</Label>
            <Input
              id="report-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-invalid={Boolean(fieldErrors.to)}
              aria-describedby={fieldErrors.to ? 'report-to-error' : undefined}
              className="font-mono text-xs"
            />
            {fieldErrors.to && (
              <p
                id="report-to-error"
                role="alert"
                className="text-xs font-medium text-destructive"
              >
                {fieldErrors.to}
              </p>
            )}
          </div>

          {/* Device Type */}
          <div className="space-y-1.5">
            <Label htmlFor="report-device-type">{tr.reports.deviceTypeLabel}</Label>
            <select
              id="report-device-type"
              value={deviceType}
              onChange={(e) => setDeviceType(e.target.value as DeviceType | 'ALL')}
              aria-invalid={Boolean(fieldErrors.deviceType)}
              aria-describedby={
                fieldErrors.deviceType ? 'report-device-type-error' : undefined
              }
              className="flex h-10 w-full rounded-[5px] border border-input bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="ALL">{tr.reports.allDeviceTypes}</option>
              {ALL_DEVICE_TYPES.map((dt) => (
                <option key={dt} value={dt}>
                  {tr.deviceTypes[dt]}
                </option>
              ))}
            </select>
            {fieldErrors.deviceType && (
              <p
                id="report-device-type-error"
                role="alert"
                className="text-xs font-medium text-destructive"
              >
                {fieldErrors.deviceType}
              </p>
            )}
          </div>
        </div>

        {/* Multi-select Status Filter */}
        <div className="space-y-2 border-t border-border pt-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-foreground">
              {tr.reports.statusLabel}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClearFilters}
              disabled={!hasActiveFilters}
            >
              {tr.common.clearFilters}
            </Button>
          </div>

          <div
            role="group"
            aria-label={tr.reports.statusLabel}
            className="flex flex-wrap gap-1.5"
          >
            {ALL_REQUEST_STATUSES.map((st) => {
              const checked = selectedStatuses.includes(st);
              return (
                <label
                  key={st}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-xs font-medium transition-colors select-none',
                    checked
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-foreground hover:bg-muted'
                  )}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleStatus(st)}
                    className="sr-only"
                  />
                  <span>{tr.statuses[st]}</span>
                </label>
              );
            })}
          </div>

          {fieldErrors.status && (
            <p
              id="report-status-error"
              role="alert"
              className="text-xs font-medium text-destructive"
            >
              {fieldErrors.status}
            </p>
          )}
        </div>
      </section>

      {/* Results Header & Table */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">
            {tr.reports.resultsHeading}
          </h2>
          {!reportQuery.isLoading && !reportQuery.isError && (
            <span
              data-testid="reports-record-count"
              className="rounded-[4px] border border-border bg-card px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-foreground"
            >
              {tr.common.recordCount(count)}
            </span>
          )}
        </div>

        {reportQuery.isLoading ? (
          <div className="space-y-2 rounded-[5px] border border-border bg-card p-4" aria-busy="true">
            <Skeleton className="h-8 w-full rounded-[3px]" />
            <Skeleton className="h-10 w-full rounded-[3px]" />
            <Skeleton className="h-10 w-full rounded-[3px]" />
          </div>
        ) : hasNonValidationError ? (
          <ErrorState
            message={reportQuery.error.message}
            onRetry={() => void reportQuery.refetch()}
          />
        ) : Object.keys(fieldErrors).length > 0 ? null : items.length === 0 ? (
          <EmptyState
            title={tr.reports.emptyTitle}
            description={tr.reports.emptyDesc}
          />
        ) : (
          <RequestsTable items={items} showCustomer showTechnician />
        )}
      </section>
    </PageTransition>
  );
}
