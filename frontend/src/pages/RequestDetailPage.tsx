import {
  ArrowRightCircle,
  MonitorSmartphone,
  PackageCheck,
  SearchCheck,
  User,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { DeviceTypeIcon } from '@/components/common/DeviceTypeIcon';
import { Initials } from '@/components/common/Initials';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useRequestDetail } from '@/api/queries';
import { PageHeader } from '@/components/layout/PageHeader';
import { PageTransition } from '@/components/common/PageTransition';
import { RequestTimeline } from '@/components/common/RequestTimeline';
import { ErrorState } from '@/components/common/StateBlocks';
import { StatusBadge } from '@/components/common/StatusBadge';
import { QuotationCard } from '@/components/requests/QuotationCard';
import { AssignTechnicianDialog } from '@/components/service/AssignTechnicianDialog';
import { DeliveryDialog } from '@/components/service/DeliveryDialog';
import { ExaminationForm } from '@/components/technician/ExaminationForm';
import { QuotationForm } from '@/components/technician/QuotationForm';
import {
  CompleteRepairForm,
  StartRepairCard,
} from '@/components/technician/RepairActionPanel';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { getHomePathForRole, useAuth } from '@/context/AuthContext';
import { tr } from '@/i18n/tr';
import { formatDateTime, formatPhone } from '@/lib/format';

export function RequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const requestId = Number(id);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [assignOpen, setAssignOpen] = useState(false);
  const [deliverOpen, setDeliverOpen] = useState(false);

  const detailQuery = useRequestDetail(requestId);

  if (detailQuery.isLoading) {
    return (
      <PageTransition className="space-y-5">
        <Skeleton className="h-8 w-36 rounded-[4px]" />
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <Skeleton className="h-44 w-full rounded-[5px]" />
            <Skeleton className="h-56 w-full rounded-[5px]" />
          </div>
          <div className="space-y-5 lg:col-span-4">
            <Skeleton className="h-44 w-full rounded-[5px]" />
          </div>
        </div>
      </PageTransition>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <PageTransition className="mx-auto max-w-xl py-10 space-y-4">
        <Button type="button" variant="outline" size="sm" onClick={() => navigate(-1)}>
          ← {tr.requestDetail.backToList}
        </Button>
        <ErrorState
          title={tr.requestDetail.notFoundTitle}
          message={detailQuery.error?.message ?? tr.requestDetail.notFoundDesc}
          onRetry={() => void detailQuery.refetch()}
        />
      </PageTransition>
    );
  }

  const detail = detailQuery.data;
  const isOwnerCustomer =
    user?.role === 'CUSTOMER' && user.id === detail.customer.id;
  const canCustomerDecide =
    isOwnerCustomer &&
    detail.status === 'QUOTED' &&
    detail.quotation?.decision === 'PENDING';
  const canServiceAssign =
    user?.role === 'SERVICE_EMPLOYEE' && detail.status === 'NEW';
  const canServiceDeliver =
    user?.role === 'SERVICE_EMPLOYEE' && detail.status === 'REPAIRED';
  const isAssignedTechnician =
    user?.role === 'TECHNICIAN' && detail.technician?.id === user.id;

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        top={
          <Link
            to={user ? getHomePathForRole(user.role) : '/'}
            className="text-xs font-semibold text-white/75 hover:text-white"
          >
            ← {tr.requestDetail.backToList}
          </Link>
        }
        title={
          <>
            <span className="tabular-nums">{detail.requestNo}</span>
            <StatusBadge status={detail.status} label={detail.statusLabel} size="lg" />
          </>
        }
        subtitle={tr.statusDescriptions[detail.status]}
        actions={
          <span className="text-sm tabular-nums text-white/80">
            {tr.common.createdAt}: {formatDateTime(detail.createdAt)}
          </span>
        }
      >
        {/* The timeline below names the steps; this bar only shows how far the request is. */}
        <div aria-hidden="true" className="flex gap-1.5">
          {detail.timeline.map((step) => (
            <span
              key={step.status}
              className={cn(
                'h-1.5 flex-1 rounded-full',
                step.state === 'UPCOMING' && 'bg-white/20',
                step.state === 'DONE' && 'bg-[#5bbcf5]',
                step.state === 'CURRENT' && (step.status === 'CLOSED' ? 'bg-rose-400' : 'bg-white')
              )}
            />
          ))}
        </div>
      </PageHeader>

      {/* Main 2-column grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left column */}
        <div className="space-y-5 lg:col-span-8">
          {/* Device & Fault info */}
          <Card>
            <CardHeader className="border-b border-border py-3.5">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <MonitorSmartphone className="h-4 w-4 text-primary" aria-hidden="true" />
                {tr.requestDetail.deviceInfoTitle}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="flex items-center gap-4">
                <DeviceTypeIcon type={detail.device.deviceType} className="h-14 w-14 shrink-0 stroke-[1.25] text-primary" />
                <dl className="grid flex-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {tr.requestDetail.deviceTypeLabel}
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {tr.deviceTypes[detail.device.deviceType]}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {tr.requestDetail.brandLabel}
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">{detail.device.brand}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {tr.requestDetail.modelLabel}
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">{detail.device.model}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{tr.common.serialNumber}</dt>
                  <dd className="mt-0.5 font-mono text-xs font-semibold text-foreground">
                    {detail.device.serialNumber}
                  </dd>
                </div>
                </dl>
              </div>

              <Separator />

              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {tr.requestDetail.faultTitle}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                  {detail.faultDescription}
                </p>
              </div>
            </CardContent>
          </Card>

          {detail.diagnosis && (
            <Card>
              <CardHeader className="border-b border-border py-3.5">
                <CardTitle className="flex items-center gap-2 text-base font-bold">
                  <SearchCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                  {tr.requestDetail.diagnosisTitle}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 pt-4">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                  {detail.diagnosis}
                </p>
                {detail.examinedAt && (
                  <p className="font-mono text-xs tabular-nums text-muted-foreground">
                    {tr.requestDetail.examinedAt}: {formatDateTime(detail.examinedAt)}
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {detail.repair && (
            <Card>
              <CardHeader className="border-b border-border py-3.5">
                <CardTitle className="flex items-center gap-2 text-base font-bold">
                  <Wrench className="h-4 w-4 text-primary" aria-hidden="true" />
                  {tr.requestDetail.repairTitle}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-4 text-sm">
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {tr.requestDetail.repairStartedAt}
                    </dt>
                    <dd className="mt-0.5 font-mono text-xs font-medium tabular-nums">
                      {formatDateTime(detail.repair.startedAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {tr.requestDetail.repairCompletedAt}
                    </dt>
                    <dd className="mt-0.5 font-mono text-xs font-medium tabular-nums">
                      {detail.repair.completedAt
                        ? formatDateTime(detail.repair.completedAt)
                        : tr.requestDetail.repairInProgress}
                    </dd>
                  </div>
                </dl>
                {detail.repair.workPerformed && (
                  <>
                    <Separator />
                    <div>
                      <p className="text-xs text-muted-foreground">
                        {tr.requestDetail.workPerformed}
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                        {detail.repair.workPerformed}
                      </p>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {detail.delivery && (
            <Card>
              <CardHeader className="border-b border-border py-3.5">
                <CardTitle className="flex items-center gap-2 text-base font-bold">
                  <PackageCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                  {tr.requestDetail.deliveryTitle}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <dl className="grid gap-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {tr.requestDetail.receivedBy}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-foreground">
                      {detail.delivery.receivedByName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {tr.requestDetail.deliveredBy}
                    </dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {detail.delivery.deliveredBy.fullName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {tr.requestDetail.deliveredAt}
                    </dt>
                    <dd className="mt-0.5 font-mono text-xs font-medium tabular-nums text-foreground">
                      {formatDateTime(detail.delivery.deliveredAt)}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          )}

          {/* Timeline */}
          <div className="space-y-2">
            <h2 className="text-base font-bold text-foreground">
              {tr.requestDetail.timelineTitle}
            </h2>
            <RequestTimeline steps={detail.timeline} />
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-5 lg:col-span-4">
          {/* Service employee workflow actions */}
          {(canServiceAssign || canServiceDeliver) && (
            <Card>
              <CardHeader className="border-b border-border py-3.5">
                <CardTitle className="flex items-center gap-2 text-base font-bold">
                  <ArrowRightCircle className="h-4 w-4 text-primary" aria-hidden="true" />
                  {tr.requestDetail.workflowActionTitle}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-4">
                {canServiceAssign && (
                  <>
                    <p className="text-xs text-muted-foreground">
                      {tr.requestDetail.serviceAssignHint}
                    </p>
                    <Button
                      type="button"
                      className="w-full"
                      onClick={() => setAssignOpen(true)}
                    >
                      {tr.service.assignTechnicianBtn}
                    </Button>
                  </>
                )}
                {canServiceDeliver && (
                  <>
                    <p className="text-xs text-muted-foreground">
                      {tr.requestDetail.serviceDeliverHint}
                    </p>
                    <Button
                      type="button"
                      className="w-full"
                      onClick={() => setDeliverOpen(true)}
                    >
                      {tr.service.deliverBtn}
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {/* Technician workflow forms */}
          {isAssignedTechnician && detail.status === 'ASSIGNED' && (
            <ExaminationForm requestId={detail.id} />
          )}
          {isAssignedTechnician && detail.status === 'UNDER_INSPECTION' && (
            <QuotationForm requestId={detail.id} />
          )}
          {isAssignedTechnician && detail.status === 'APPROVED' && (
            <StartRepairCard requestId={detail.id} />
          )}
          {isAssignedTechnician && detail.status === 'IN_REPAIR' && (
            <CompleteRepairForm requestId={detail.id} />
          )}

          {/* Quotation card */}
          {detail.quotation && (
            <QuotationCard
              requestId={detail.id}
              quotation={detail.quotation}
              canDecide={canCustomerDecide}
            />
          )}

          {/* Assignment info */}
          <Card>
            <CardHeader className="border-b border-border py-3.5">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <UserCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                {tr.requestDetail.assignmentInfoTitle}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">{tr.requestDetail.assignedTechnician}</span>
                <span className="font-medium text-foreground">
                  {detail.technician ? detail.technician.fullName : tr.common.unassigned}
                </span>
              </div>
              {detail.assignedBy && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">{tr.requestDetail.assignedBy}</span>
                  <span className="font-medium text-foreground">{detail.assignedBy.fullName}</span>
                </div>
              )}
              {detail.assignedAt && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">{tr.requestDetail.assignedAt}</span>
                  <span className="font-mono tabular-nums text-foreground">
                    {formatDateTime(detail.assignedAt)}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Customer contact card */}
          <Card>
            <CardHeader className="border-b border-border py-3.5">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <User className="h-4 w-4 text-primary" aria-hidden="true" />
                {tr.requestDetail.customerInfoTitle}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 pt-4 text-xs">
              <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Initials name={detail.customer.fullName} />
                {detail.customer.fullName}
              </p>
              <p className="font-mono tabular-nums text-muted-foreground">
                {formatPhone(detail.customer.phone)}
              </p>
              {detail.customer.email && (
                <p className="truncate font-mono text-muted-foreground">
                  {detail.customer.email}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <AssignTechnicianDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        requestId={detail.id}
        requestNo={detail.requestNo}
      />

      <DeliveryDialog
        open={deliverOpen}
        onOpenChange={setDeliverOpen}
        requestId={detail.id}
        requestNo={detail.requestNo}
        customerName={detail.customer.fullName}
      />
    </PageTransition>
  );
}
