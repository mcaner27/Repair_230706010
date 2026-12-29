import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { useRecordExaminationMutation } from '@/api/queries';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { tr } from '@/i18n/tr';

const examinationSchema = z.object({
  diagnosis: z
    .string()
    .trim()
    .min(1, tr.validation.diagnosisRequired)
    .max(1000, tr.validation.diagnosisMax),
});

type ExaminationFormValues = z.infer<typeof examinationSchema>;

interface ExaminationFormProps {
  requestId: number;
  onSuccess?: () => void;
}

export function ExaminationForm({ requestId, onSuccess }: ExaminationFormProps) {
  const mutation = useRecordExaminationMutation();
  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<ExaminationFormValues>({
    resolver: zodResolver(examinationSchema),
    defaultValues: { diagnosis: '' },
  });

  const diagnosisValue = watch('diagnosis');

  const onSubmit = async (values: ExaminationFormValues) => {
    try {
      await mutation.mutateAsync({
        id: requestId,
        payload: { diagnosis: values.diagnosis.trim() },
      });
      toast.success(tr.technician.diagnosisSuccess);
      onSuccess?.();
    } catch {
      // Toast handled by mutation
    }
  };

  return (
    <Card>
      <CardHeader className="border-b border-border py-3.5">
        <CardTitle className="text-sm font-semibold">{tr.technician.examinationTitle}</CardTitle>
        <CardDescription className="text-xs">{tr.technician.examinationDesc}</CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="tech-diagnosis">{tr.technician.diagnosisLabel}</Label>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {diagnosisValue.length} / 1000
              </span>
            </div>
            <Textarea
              id="tech-diagnosis"
              rows={4}
              maxLength={1000}
              placeholder={tr.technician.diagnosisPlaceholder}
              aria-invalid={Boolean(errors.diagnosis)}
              {...register('diagnosis')}
            />
            {errors.diagnosis && (
              <p className="text-xs font-medium text-destructive" role="alert">
                {errors.diagnosis.message}
              </p>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? tr.common.saving : tr.technician.diagnosisSubmitBtn}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
