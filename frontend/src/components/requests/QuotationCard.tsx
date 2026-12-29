import { useState } from 'react';
import { Loader2 } from 'lucide-react';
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
      <Card>
        <CardHeader className="border-b border-border py-3.5">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-sm font-semibold">
              {tr.requestDetail.quotationTitle}
            </CardTitle>
            <DecisionBadge decision={quotation.decision} />
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          <dl className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">{tr.requestDetail.labourCost}</dt>
              <dd className="font-mono text-xs font-medium tabular-nums">
                {formatCurrency(quotation.labourCost)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">{tr.requestDetail.partsCost}</dt>
              <dd className="font-mono text-xs font-medium tabular-nums">
                {formatCurrency(quotation.partsCost)}
              </dd>
            </div>

            <Separator className="my-2" />

            <div className="flex items-center justify-between">
              <dt className="font-semibold text-foreground">{tr.requestDetail.totalAmount}</dt>
              <dd className="font-mono text-base font-bold tabular-nums text-foreground">
                {formatCurrency(quotation.totalAmount)}
              </dd>
            </div>
          </dl>

          <div className="grid grid-cols-2 divide-x divide-border rounded-[4px] border border-border bg-muted/40 text-xs">
            <div className="p-2.5 space-y-0.5">
              <span className="text-muted-foreground">{tr.requestDetail.estimatedDays}</span>
              <p className="font-mono font-semibold tabular-nums text-foreground">
                {quotation.estimatedDays} {tr.common.daysUnit}
              </p>
            </div>
            <div className="p-2.5 space-y-0.5">
              <span className="text-muted-foreground">{tr.requestDetail.validUntil}</span>
              <p className="font-mono font-semibold tabular-nums text-foreground">
                {formatDate(quotation.validUntil)}
              </p>
            </div>
          </div>

          <div className="space-y-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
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
            <div className="grid gap-2 border-t border-border pt-3 sm:grid-cols-2">
              <Button
                type="button"
                onClick={() => setConfirmMode('ACCEPTED')}
                disabled={decideMutation.isPending}
              >
                {tr.requestDetail.acceptQuotationBtn}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-destructive/40 text-destructive hover:bg-destructive/10"
                onClick={() => setConfirmMode('REJECTED')}
                disabled={decideMutation.isPending}
              >
                {tr.requestDetail.rejectQuotationBtn}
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
                  : buttonVariants({ variant: 'default' })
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
