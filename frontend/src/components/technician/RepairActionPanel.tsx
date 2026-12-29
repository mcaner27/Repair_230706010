import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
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
    <Card>
      <CardHeader className="border-b border-border py-3.5">
        <CardTitle className="text-sm font-semibold">{tr.technician.startRepairTitle}</CardTitle>
        <CardDescription className="text-xs">{tr.technician.startRepairDesc}</CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <Button
          type="button"
          className="w-full"
          onClick={() => void handleStart()}
          disabled={startMutation.isPending}
        >
          {startMutation.isPending ? tr.common.saving : tr.technician.startRepairBtn}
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
    <Card>
      <CardHeader className="border-b border-border py-3.5">
        <CardTitle className="text-sm font-semibold">{tr.technician.completeRepairTitle}</CardTitle>
        <CardDescription className="text-xs">{tr.technician.completeRepairDesc}</CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="tech-work-performed">{tr.technician.workPerformedLabel}</Label>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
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
              <p className="text-xs font-medium text-destructive" role="alert">
                {errors.workPerformed.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={completeMutation.isPending}
          >
            {completeMutation.isPending ? tr.common.saving : tr.technician.completeRepairBtn}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
