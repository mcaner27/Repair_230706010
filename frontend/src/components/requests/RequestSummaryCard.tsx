import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, User as UserIcon, Wrench } from 'lucide-react';
import { DecisionBadge } from '@/components/common/DecisionBadge';
import { DeviceTypeIcon } from '@/components/common/DeviceTypeIcon';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { tr } from '@/i18n/tr';
import { formatCurrency, formatDateTime } from '@/lib/format';
import type { RequestSummary } from '@/types/api';

interface RequestSummaryCardProps {
  request: RequestSummary;
  showCustomer?: boolean;
  showTechnician?: boolean;
  actionSlot?: ReactNode;
  highlightBadge?: ReactNode;
}

export function RequestSummaryCard({
  request,
  showCustomer = false,
  showTechnician = true,
  actionSlot,
  highlightBadge,
}: RequestSummaryCardProps) {
  return (
    <Card className="transition-colors hover:border-slate-300 dark:hover:border-slate-700">
      <CardContent className="p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to={`/requests/${request.id}`}
                className="text-base font-bold tracking-tight text-foreground tabular-nums hover:text-teal-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md dark:hover:text-teal-400"
              >
                {request.requestNo}
              </Link>
              <StatusBadge status={request.status} label={request.statusLabel} />
              {request.quotationDecision && (
                <DecisionBadge decision={request.quotationDecision} />
              )}
              {highlightBadge}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <DeviceTypeIcon
                  type={request.device.deviceType}
                  className="h-4 w-4 text-teal-600 dark:text-teal-400"
                />
                <span>
                  {request.device.brand} {request.device.model}
                </span>
                <span className="text-xs text-muted-foreground">
                  ({request.device.serialNumber})
                </span>
              </span>
            </div>

            <p className="line-clamp-2 text-sm text-muted-foreground">
              {request.faultDescription}
            </p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-0.5 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {formatDateTime(request.createdAt)}
              </span>

              {showCustomer && (
                <span className="inline-flex items-center gap-1.5">
                  <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  {request.customer.fullName}
                </span>
              )}

              {showTechnician && (
                <span className="inline-flex items-center gap-1.5">
                  <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                  {request.technician ? request.technician.fullName : tr.common.unassigned}
                </span>
              )}

              {request.quotationTotal !== null && (
                <span className="font-semibold text-foreground tabular-nums">
                  {formatCurrency(request.quotationTotal)}
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 md:flex-col md:items-end lg:flex-row">
            {actionSlot}
            <Button asChild variant="outline" size="sm">
              <Link to={`/requests/${request.id}`}>
                <span>{tr.common.viewDetail}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
