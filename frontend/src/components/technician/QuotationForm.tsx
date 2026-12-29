import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Calculator, FileText, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useCreateQuotationMutation } from '@/api/queries';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { tr } from '@/i18n/tr';
import { addDaysIsoDate, formatCurrency, getTodayIsoDate } from '@/lib/format';
import type { QuotationPayload } from '@/types/api';

function hasAtMostTwoDecimals(value: number): boolean {
  return Math.round(value * 100) === Number((value * 100).toFixed(6));
}

function parseCostInput(raw: unknown): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  if (typeof raw === 'string') {
    const normalized = raw.trim().replace(',', '.');
    if (!normalized) return 0;
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

const quotationSchema = z
  .object({
    labourCost: z.coerce
      .number({ invalid_type_error: tr.validation.required })
      .min(0, tr.validation.costNonNegative)
      .refine(hasAtMostTwoDecimals, tr.validation.costPrecision),
    partsCost: z.coerce
      .number({ invalid_type_error: tr.validation.required })
      .min(0, tr.validation.costNonNegative)
      .refine(hasAtMostTwoDecimals, tr.validation.costPrecision),
    estimatedDays: z.coerce
      .number({ invalid_type_error: tr.validation.required })
      .int(tr.validation.estimatedDaysInt)
      .min(1, tr.validation.estimatedDaysMin),
    validUntil: z
      .string()
      .min(1, tr.validation.validUntilRequired)
      .refine((date) => date >= getTodayIsoDate(), tr.validation.validUntilNotPast),
  })
  .refine((data) => data.labourCost + data.partsCost > 0, {
    path: ['partsCost'],
    message: tr.validation.totalMustBePositive,
  });

type QuotationFormInput = z.input<typeof quotationSchema>;
type QuotationFormValues = z.output<typeof quotationSchema>;

interface QuotationFormProps {
  requestId: number;
  onSuccess?: () => void;
  onSubmitOverride?: (payload: QuotationPayload) => Promise<void> | void;
}

export function QuotationForm({
  requestId,
  onSuccess,
  onSubmitOverride,
}: QuotationFormProps) {
  const mutation = useCreateQuotationMutation();
  const todayIso = getTodayIsoDate();

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<QuotationFormInput, unknown, QuotationFormValues>({
    resolver: zodResolver(quotationSchema),
    defaultValues: {
      labourCost: 0,
      partsCost: 0,
      estimatedDays: 2,
      validUntil: addDaysIsoDate(14),
    },
  });

  const watchedLabour = watch('labourCost');
  const watchedParts = watch('partsCost');
  const liveLabour = Math.max(0, parseCostInput(watchedLabour));
  const liveParts = Math.max(0, parseCostInput(watchedParts));
  const liveTotal = Number((liveLabour + liveParts).toFixed(2));

  const onSubmit = async (values: QuotationFormValues) => {
    const payload: QuotationPayload = {
      labourCost: Number(values.labourCost.toFixed(2)),
      partsCost: Number(values.partsCost.toFixed(2)),
      estimatedDays: values.estimatedDays,
      validUntil: values.validUntil,
    };

    if (onSubmitOverride) {
      await onSubmitOverride(payload);
      return;
    }

    try {
      await mutation.mutateAsync({ id: requestId, payload });
      toast.success(tr.technician.quotationSuccess);
      onSuccess?.();
    } catch {
      // Toast handled by mutation
    }
  };

  const pending = mutation.isPending || isSubmitting;

  return (
    <Card className="border-orange-500/40 ring-1 ring-orange-500/15">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <FileText className="h-4 w-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
          <span>{tr.technician.quotationTitle}</span>
        </CardTitle>
        <CardDescription>{tr.technician.quotationDesc}</CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="quote-labour">{tr.technician.labourCostLabel}</Label>
              <Input
                id="quote-labour"
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                aria-invalid={Boolean(errors.labourCost)}
                {...register('labourCost')}
              />
              {errors.labourCost && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                  {errors.labourCost.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="quote-parts">{tr.technician.partsCostLabel}</Label>
              <Input
                id="quote-parts"
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                aria-invalid={Boolean(errors.partsCost)}
                {...register('partsCost')}
              />
              {errors.partsCost && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                  {errors.partsCost.message}
                </p>
              )}
            </div>
          </div>

          {/* Live Total Calculation Box */}
          <div className="flex items-center justify-between rounded-xl border border-teal-500/30 bg-teal-500/8 px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Calculator className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              <span>{tr.technician.totalAmountLabel}</span>
            </div>
            <span
              data-testid="quotation-live-total"
              className="text-lg font-bold tabular-nums text-primary dark:text-teal-300"
            >
              {formatCurrency(liveTotal)}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="quote-days">{tr.technician.estimatedDaysLabel}</Label>
              <Input
                id="quote-days"
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                aria-invalid={Boolean(errors.estimatedDays)}
                {...register('estimatedDays')}
              />
              {errors.estimatedDays && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                  {errors.estimatedDays.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="quote-valid-until">{tr.technician.validUntilLabel}</Label>
              <Input
                id="quote-valid-until"
                type="date"
                min={todayIso}
                aria-invalid={Boolean(errors.validUntil)}
                {...register('validUntil')}
              />
              {errors.validUntil && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                  {errors.validUntil.message}
                </p>
              )}
            </div>
          </div>

          <Button type="submit" variant="accent" className="w-full" disabled={pending}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{tr.technician.quotationSubmitBtn}</span>
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
