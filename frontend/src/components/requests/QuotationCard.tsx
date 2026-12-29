import { useState } from 'react';
import { Calendar, CheckCircle2, Clock, FileText, Loader2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useDecideQuotationMutation } from '@/api/queries';
import { DecisionBadge } from '@/components/common/DecisionBadge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { tr } from '@/i18n/tr';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { QuotationDetail } from '@/types/api';

interface QuotationCardProps {
  requestId: number;
  quotation: QuotationDetail;
  canDecide: boolean;
  onDecided?: () => void;
}

export function QuotationCard({
  requestId,
  quotation,
  canDecide,
  onDecided,
}: QuotationCardProps) {
  const [confirmMode, setConfirmMode] = useState<'ACCEPTED' | 'REJECTED' | null>(null);
  const decideMutation = useDecideQuotationMutation();

  const handleConfirmDecision = async () => {
    if (!confirmMode) return;
    const targetDecision = confirmMode;
    try {
      await decideMutation.mutateAsync({
        id: requestId,
        payload: { decision: targetDecision },
      });
      setConfirmMode(null);
      toast.success(
        targetDecision === 'ACCEPTED'
          ? tr.requestDetail.acceptSuccess
          : tr.requestDetail.rejectSuccess
      );
      onDecided?.();
    } catch {
      setConfirmMode(null);
    }
  };

  return (
    <>
      <Card
        className={cn(
          canDecide && quotation.decision === 'PENDING'
            ? 'border-teal-500/50 ring-1 ring-teal-500/20'
            : ''
        )}
      >
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              <span>{tr.requestDetail.quotationTitle}</span>
            </CardTitle>
            <DecisionBadge decision={quotation.decision} />
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <dl className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">{tr.requestDetail.labourCost}</dt>
              <dd className="font-medium tabular-nums">{formatCurrency(quotation.labourCost)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">{tr.requestDetail.partsCost}</dt>
              <dd className="font-medium tabular-nums">{formatCurrency(quotation.partsCost)}</dd>
            </div>

            <Separator className="my-2" />

            <div className="flex items-center justify-between">
              <dt className="font-semibold text-foreground">{tr.requestDetail.totalAmount}</dt>
              <dd className="text-lg font-bold text-primary tabular-nums dark:text-teal-300">
                {formatCurrency(quotation.totalAmount)}
              </dd>
            </div>
          </dl>

          <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/60 p-3.5 text-xs">
            <div className="space-y-1">
              <span className="flex items-center gap-1 text-muted-foreground">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {tr.requestDetail.estimatedDays}
              </span>
              <p className="font-semibold text-foreground tabular-nums">
                {quotation.estimatedDays} {tr.common.daysUnit}
              </p>
            </div>
            <div className="space-y-1">
              <span className="flex items-center gap-1 text-muted-foreground">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {tr.requestDetail.validUntil}
              </span>
              <p className="font-semibold text-foreground tabular-nums">
                {formatDate(quotation.validUntil)}
              </p>
            </div>
          </div>

          <div className="space-y-1 text-xs text-muted-foreground tabular-nums">
            <p>
              {tr.requestDetail.quotationDate}: {formatDateTime(quotation.createdAt)}
            </p>
            {quotation.decidedAt && (
              <p>
                {tr.requestDetail.decidedAt}: {formatDateTime(quotation.decidedAt)}
              </p>
            )}
          </div>

          {canDecide && quotation.decision === 'PENDING' && (
            <div className="grid gap-2.5 pt-2 sm:grid-cols-2">
              <Button
                type="button"
                variant="accent"
                onClick={() => setConfirmMode('ACCEPTED')}
                disabled={decideMutation.isPending}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{tr.requestDetail.acceptQuotationBtn}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-rose-300 text-rose-700 hover:bg-rose-50 hover:text-rose-800 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/60"
                onClick={() => setConfirmMode('REJECTED')}
                disabled={decideMutation.isPending}
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
                <span>{tr.requestDetail.rejectQuotationBtn}</span>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={confirmMode !== null}
        onOpenChange={(open) => {
          if (!open && !decideMutation.isPending) setConfirmMode(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmMode === 'ACCEPTED'
                ? tr.requestDetail.acceptDialogTitle
                : tr.requestDetail.rejectDialogTitle}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmMode === 'ACCEPTED'
                ? tr.requestDetail.acceptDialogDesc(
                    formatCurrency(quotation.totalAmount),
                    quotation.estimatedDays
                  )
                : tr.requestDetail.rejectDialogDesc}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={decideMutation.isPending}>
              {tr.common.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void handleConfirmDecision();
              }}
              disabled={decideMutation.isPending}
              className={cn(
                confirmMode === 'REJECTED'
                  ? buttonVariants({ variant: 'destructive' })
                  : buttonVariants({ variant: 'accent' })
              )}
            >
              {decideMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {confirmMode === 'ACCEPTED'
                  ? tr.requestDetail.acceptQuotationBtn
                  : tr.requestDetail.rejectQuotationBtn}
              </span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
