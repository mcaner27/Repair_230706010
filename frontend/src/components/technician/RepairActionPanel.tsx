import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Loader2, Play, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { useCompleteRepairMutation, useStartRepairMutation } from '@/api/queries';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { tr } from '@/i18n/tr';

const completionSchema = z.object({
  workPerformed: z
    .string()
    .trim()
    .min(1, tr.validation.workPerformedRequired)
    .max(1000, tr.validation.workPerformedMax),
});

type CompletionFormValues = z.infer<typeof completionSchema>;

export function StartRepairCard({
  requestId,
  onSuccess,
}: {
  requestId: number;
  onSuccess?: () => void;
}) {
  const startMutation = useStartRepairMutation();

  const handleStart = async () => {
    try {
      await startMutation.mutateAsync(requestId);
      toast.success(tr.technician.startRepairSuccess);
      onSuccess?.();
    } catch {
      // Toast handled by mutation
    }
  };

  return (
    <Card className="border-teal-500/45 ring-1 ring-teal-500/15">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Wrench className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          <span>{tr.technician.startRepairTitle}</span>
        </CardTitle>
        <CardDescription>{tr.technician.startRepairDesc}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          type="button"
          variant="accent"
          className="w-full"
          onClick={() => void handleStart()}
          disabled={startMutation.isPending}
        >
          {startMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{tr.technician.startRepairBtn}</span>
        </Button>
      </CardContent>
    </Card>
  );
}

export function CompleteRepairForm({
  requestId,
  onSuccess,
}: {
  requestId: number;
  onSuccess?: () => void;
}) {
  const completeMutation = useCompleteRepairMutation();
  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<CompletionFormValues>({
    resolver: zodResolver(completionSchema),
    defaultValues: { workPerformed: '' },
  });

  const workValue = watch('workPerformed');

  const onSubmit = async (values: CompletionFormValues) => {
    try {
      await completeMutation.mutateAsync({
        id: requestId,
        payload: { workPerformed: values.workPerformed.trim() },
      });
      toast.success(tr.technician.completeRepairSuccess);
      onSuccess?.();
    } catch {
      // Toast handled by mutation
    }
  };

  return (
    <Card className="border-sky-500/45 ring-1 ring-sky-500/15">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <CheckCircle2 className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
          <span>{tr.technician.completeRepairTitle}</span>
        </CardTitle>
        <CardDescription>{tr.technician.completeRepairDesc}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="tech-work-performed">{tr.technician.workPerformedLabel}</Label>
              <span className="text-xs tabular-nums text-muted-foreground">
                {workValue.length} / 1000
              </span>
            </div>
            <Textarea
              id="tech-work-performed"
              rows={4}
              maxLength={1000}
              placeholder={tr.technician.workPerformedPlaceholder}
              aria-invalid={Boolean(errors.workPerformed)}
              {...register('workPerformed')}
            />
            {errors.workPerformed && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                {errors.workPerformed.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="accent"
            className="w-full"
            disabled={completeMutation.isPending}
          >
            {completeMutation.isPending && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>{tr.technician.completeRepairBtn}</span>
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
