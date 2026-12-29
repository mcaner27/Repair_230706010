import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Mail,
  PackageCheck,
  Phone,
  Stethoscope,
  User as UserIcon,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useRequestDetail } from '@/api/queries';
import { DeviceTypeIcon } from '@/components/common/DeviceTypeIcon';
import { PageTransition } from '@/components/common/PageTransition';
import { RequestTimeline } from '@/components/common/RequestTimeline';
import { ErrorState } from '@/components/common/StateBlocks';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SuccessCheck } from '@/components/common/SuccessCheck';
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
  const [recentSuccess, setRecentSuccess] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [deliverOpen, setDeliverOpen] = useState(false);

  const detailQuery = useRequestDetail(requestId);

  const triggerSuccessPulse = () => {
    setRecentSuccess(true);
    window.setTimeout(() => setRecentSuccess(false), 2600);
  };

  if (detailQuery.isLoading) {
    return (
      <PageTransition className="space-y-6">
        <Skeleton className="h-9 w-36" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Card className="p-6 space-y-4">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-48 w-full" />
            </Card>
          </div>
          <div className="space-y-6 lg:col-span-4">
            <Card className="p-6 space-y-4">
              <Skeleton className="h-6 w-36" />
              <Skeleton className="h-24 w-full" />
            </Card>
          </div>
        </div>
      </PageTransition>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <PageTransition className="mx-auto max-w-xl py-10 space-y-4">
        <Button type="button" variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{tr.requestDetail.backToList}</span>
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
    <PageTransition className="space-y-6">
      {/* Top breadcrumb & summary bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="-ml-2 text-muted-foreground"
          >
            <Link to={user ? getHomePathForRole(user.role) : '/'}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{tr.requestDetail.backToList}</span>
            </Link>
          </Button>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-3xl">
              {detail.requestNo}
            </h1>
            <StatusBadge status={detail.status} label={detail.statusLabel} size="lg" />
            {recentSuccess && <SuccessCheck size="sm" />}
          </div>

          <p className="text-sm text-muted-foreground">
            {tr.statusDescriptions[detail.status]}
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-xl border border-border bg-card px-3.5 py-2 text-xs text-muted-foreground tabular-nums">
          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {tr.common.createdAt}: {formatDateTime(detail.createdAt)}
          </span>
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Device & Fault info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <DeviceTypeIcon
                  type={detail.device.deviceType}
                  className="h-4 w-4 text-teal-600 dark:text-teal-400"
                />
                <span>{tr.requestDetail.deviceInfoTitle}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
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

              <Separator />

              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {tr.requestDetail.faultTitle}
                </p>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                  {detail.faultDescription}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Diagnosis / Repair / Delivery records when available */}
          {detail.diagnosis && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2">
                  <Stethoscope className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  <span>{tr.requestDetail.diagnosisTitle}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                  {detail.diagnosis}
                </p>
                {detail.examinedAt && (
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {tr.requestDetail.examinedAt}: {formatDateTime(detail.examinedAt)}
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {detail.repair && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                  <span>{tr.requestDetail.repairTitle}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {tr.requestDetail.repairStartedAt}
                    </dt>
                    <dd className="mt-0.5 font-medium tabular-nums">
                      {formatDateTime(detail.repair.startedAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {tr.requestDetail.repairCompletedAt}
                    </dt>
                    <dd className="mt-0.5 font-medium tabular-nums">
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
            <Card className="border-green-500/30">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2">
                  <PackageCheck className="h-4 w-4 text-green-600 dark:text-green-400" aria-hidden="true" />
                  <span>{tr.requestDetail.deliveryTitle}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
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
                    <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                      {formatDateTime(detail.delivery.deliveredAt)}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          )}

          {/* Animated Timeline */}
          <Card>
            <CardHeader>
              <CardTitle>{tr.requestDetail.timelineTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <RequestTimeline steps={detail.timeline} />
            </CardContent>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6 lg:col-span-4">
          {/* Service employee workflow actions */}
          {(canServiceAssign || canServiceDeliver) && (
            <Card className="border-teal-500/45 ring-1 ring-teal-500/15">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{tr.requestDetail.workflowActionTitle}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {canServiceAssign && (
                  <>
                    <p className="text-sm text-muted-foreground">
                      {tr.requestDetail.serviceAssignHint}
                    </p>
                    <Button
                      type="button"
                      variant="accent"
                      className="w-full"
                      onClick={() => setAssignOpen(true)}
                    >
                      <UserCheck className="h-4 w-4" aria-hidden="true" />
                      <span>{tr.service.assignTechnicianBtn}</span>
                    </Button>
                  </>
                )}
                {canServiceDeliver && (
                  <>
                    <p className="text-sm text-muted-foreground">
                      {tr.requestDetail.serviceDeliverHint}
                    </p>
                    <Button
                      type="button"
                      variant="accent"
                      className="w-full"
                      onClick={() => setDeliverOpen(true)}
                    >
                      <PackageCheck className="h-4 w-4" aria-hidden="true" />
                      <span>{tr.service.deliverBtn}</span>
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {/* Technician workflow forms (FR-03, FR-04, FR-06) */}
          {isAssignedTechnician && detail.status === 'ASSIGNED' && (
            <ExaminationForm requestId={detail.id} onSuccess={triggerSuccessPulse} />
          )}
          {isAssignedTechnician && detail.status === 'UNDER_INSPECTION' && (
            <QuotationForm requestId={detail.id} onSuccess={triggerSuccessPulse} />
          )}
          {isAssignedTechnician && detail.status === 'APPROVED' && (
            <StartRepairCard requestId={detail.id} onSuccess={triggerSuccessPulse} />
          )}
          {isAssignedTechnician && detail.status === 'IN_REPAIR' && (
            <CompleteRepairForm requestId={detail.id} onSuccess={triggerSuccessPulse} />
          )}

          {/* Quotation card (with Accept / Reject confirmation dialog for owner customer) */}
          {detail.quotation && (
            <QuotationCard
              requestId={detail.id}
              quotation={detail.quotation}
              canDecide={canCustomerDecide}
              onDecided={triggerSuccessPulse}
            />
          )}

          {/* Assignment & Technician info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{tr.requestDetail.assignmentInfoTitle}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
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
                  <span className="tabular-nums text-foreground">
                    {formatDateTime(detail.assignedAt)}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Customer contact card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <UserIcon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <span>{tr.requestDetail.customerInfoTitle}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              <p className="font-semibold text-foreground">{detail.customer.fullName}</p>
              <p className="flex items-center gap-2 text-muted-foreground tabular-nums">
                <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{formatPhone(detail.customer.phone)}</span>
              </p>
              {detail.customer.email && (
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{detail.customer.email}</span>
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
        onAssigned={triggerSuccessPulse}
      />

      <DeliveryDialog
        open={deliverOpen}
        onOpenChange={setDeliverOpen}
        requestId={detail.id}
        requestNo={detail.requestNo}
        customerName={detail.customer.fullName}
        onDelivered={triggerSuccessPulse}
      />
    </PageTransition>
  );
}
