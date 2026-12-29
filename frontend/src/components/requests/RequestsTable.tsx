import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { DeviceTypeIcon } from '@/components/common/DeviceTypeIcon';
import { Initials } from '@/components/common/Initials';
import { STATUS_VISUALS } from '@/components/common/statusConfig';
import { StatusBadge } from '@/components/common/StatusBadge';
import { tr } from '@/i18n/tr';
import { formatCurrency, formatDateTime } from '@/lib/format';
import type { RequestSummary } from '@/types/api';

interface RequestsTableProps {
  items: RequestSummary[];
  showCustomer?: boolean;
  showTechnician?: boolean;
  /** The review list of FR-02 needs the fault description instead of an amount that cannot exist yet. */
  showFault?: boolean;
  renderAction?: (request: RequestSummary) => ReactNode;
}

export function RequestsTable({
  items,
  showCustomer = false,
  showTechnician = true,
  showFault = false,
  renderAction,
}: RequestsTableProps) {
  return (
    <div className="overflow-x-auto rounded-[5px] border border-border bg-card shadow-[0_1px_3px_rgba(4,32,46,0.08)]">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-primary/[0.07] text-xs font-bold text-foreground/80">
            <th className="whitespace-nowrap px-3.5 py-2.5">{tr.dashboard.colRequestNo}</th>
            <th className="whitespace-nowrap px-3.5 py-2.5">{tr.common.createdAt}</th>
            {showCustomer && (
              <th className="whitespace-nowrap px-3.5 py-2.5">{tr.common.customer}</th>
            )}
            <th className="whitespace-nowrap px-3.5 py-2.5">{tr.common.device}</th>
            {showFault && (
              <th className="px-3.5 py-2.5">{tr.common.faultDescription}</th>
            )}
            <th className="whitespace-nowrap px-3.5 py-2.5">{tr.common.status}</th>
            {showTechnician && (
              <th className="whitespace-nowrap px-3.5 py-2.5">{tr.common.technician}</th>
            )}
            {!showFault && (
              <th className="whitespace-nowrap px-3.5 py-2.5 text-right">{tr.common.amount}</th>
            )}
            <th className="whitespace-nowrap px-3.5 py-2.5 text-right">{tr.common.action}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((req) => (
            <tr
              key={req.id}
              className="transition-colors hover:bg-primary/[0.04]"
            >
              <td
                className="whitespace-nowrap px-3.5 py-3 text-[13px] font-bold tabular-nums"
                style={{ boxShadow: `inset 4px 0 0 0 ${STATUS_VISUALS[req.status].chartColor}` }}
              >
                <Link
                  to={`/requests/${req.id}`}
                  className="text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-[2px]"
                >
                  {req.requestNo}
                </Link>
              </td>

              <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-xs tabular-nums text-muted-foreground">
                {formatDateTime(req.createdAt)}
              </td>

              {showCustomer && (
                <td className="whitespace-nowrap px-3.5 py-2.5 font-medium text-foreground">
                  {req.customer.fullName}
                </td>
              )}

              <td className="min-w-52 px-3.5 py-2.5">
                <div className="flex items-center gap-3">
                  <DeviceTypeIcon
                    type={req.device.deviceType}
                    className="h-6 w-6 shrink-0 stroke-[1.5] text-primary"
                  />
                  <div>
                    <div className="font-semibold text-foreground">
                      {req.device.brand} {req.device.model}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <span>{tr.deviceTypes[req.device.deviceType]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{req.device.serialNumber}</span>
                    </div>
                  </div>
                </div>
              </td>

              {showFault && (
                <td className="min-w-48 max-w-md px-3.5 py-2.5 leading-relaxed text-foreground">
                  <span className="line-clamp-3">{req.faultDescription}</span>
                </td>
              )}

              <td className="whitespace-nowrap px-3.5 py-2.5">
                <StatusBadge status={req.status} label={req.statusLabel} size="sm" />
              </td>

              {showTechnician && (
                <td className="whitespace-nowrap px-3.5 py-2.5 text-xs text-muted-foreground">
                  {req.technician ? (
                    <span className="flex items-center gap-2 text-foreground">
                      <Initials name={req.technician.fullName} />
                      {req.technician.fullName}
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
              )}

              {!showFault && (
                <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono text-xs font-medium tabular-nums text-foreground">
                  {formatCurrency(req.quotationTotal)}
                </td>
              )}

              <td className="whitespace-nowrap px-3.5 py-2.5 text-right">
                <div className="inline-flex items-center justify-end gap-2">
                  {renderAction?.(req)}
                  <Link
                    to={`/requests/${req.id}`}
                    className="rounded-[4px] border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {tr.common.viewDetail}
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
