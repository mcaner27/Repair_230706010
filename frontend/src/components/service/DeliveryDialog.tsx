import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { useDeliverDeviceMutation } from '@/api/queries';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { tr } from '@/i18n/tr';

const deliverySchema = z.object({
  receivedByName: z
    .string()
    .trim()
    .min(1, tr.validation.receivedByRequired)
    .max(100, tr.validation.receivedByMax),
});

type DeliveryFormValues = z.infer<typeof deliverySchema>;

interface DeliveryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requestId: number | null;
  requestNo: string;
  customerName?: string;
  onDelivered?: () => void;
}

export function DeliveryDialog({
  open,
  onOpenChange,
  requestId,
  requestNo,
  customerName,
  onDelivered,
}: DeliveryDialogProps) {
  const deliverMutation = useDeliverDeviceMutation();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<DeliveryFormValues>({
    resolver: zodResolver(deliverySchema),
    defaultValues: { receivedByName: '' },
  });

  useEffect(() => {
    if (!open) {
      reset({ receivedByName: '' });
    }
  }, [open, reset]);

  const onSubmit = async (values: DeliveryFormValues) => {
    if (!requestId) return;
    try {
      await deliverMutation.mutateAsync({
        id: requestId,
        payload: { receivedByName: values.receivedByName.trim() },
      });
      toast.success(tr.service.deliverSuccess(requestNo));
      onOpenChange(false);
      onDelivered?.();
    } catch {
      // Toast handled by mutation
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{tr.service.deliverDialogTitle}</DialogTitle>
          <DialogDescription>{tr.service.deliverDialogDesc(requestNo)}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-1" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="delivery-received-by">{tr.service.receivedByLabel}</Label>
            <Input
              id="delivery-received-by"
              placeholder={tr.service.receivedByPlaceholder}
              maxLength={100}
              aria-invalid={Boolean(errors.receivedByName)}
              aria-describedby={errors.receivedByName ? 'delivery-received-by-error' : undefined}
              {...register('receivedByName')}
            />
            <p className="text-xs text-muted-foreground">{tr.service.receivedByHint}</p>
            {errors.receivedByName && (
              <p
                id="delivery-received-by-error"
                className="text-xs font-medium text-destructive"
                role="alert"
              >
                {errors.receivedByName.message}
              </p>
            )}
          </div>

          {customerName && (
            <button
              type="button"
              onClick={() => setValue('receivedByName', customerName, { shouldValidate: true })}
              className="rounded-[4px] border border-border bg-muted/50 px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {tr.service.customerSelfChip(customerName)}
            </button>
          )}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={deliverMutation.isPending}
            >
              {tr.common.cancel}
            </Button>
            <Button type="submit" disabled={deliverMutation.isPending}>
              {deliverMutation.isPending ? tr.common.saving : tr.service.deliverConfirmBtn}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
