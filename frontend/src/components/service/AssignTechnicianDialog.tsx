import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useAssignTechnicianMutation, useTechnicians } from '@/api/queries';
import { ErrorState } from '@/components/common/StateBlocks';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { tr } from '@/i18n/tr';
import { cn } from '@/lib/utils';

interface AssignTechnicianDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requestId: number | null;
  requestNo: string;
  onAssigned?: () => void;
}

export function AssignTechnicianDialog({
  open,
  onOpenChange,
  requestId,
  requestNo,
  onAssigned,
}: AssignTechnicianDialogProps) {
  const [selectedTechId, setSelectedTechId] = useState<number | null>(null);
  const techniciansQuery = useTechnicians(open);
  const assignMutation = useAssignTechnicianMutation();

  useEffect(() => {
    if (!open) {
      setSelectedTechId(null);
    }
  }, [open]);

  const technicians = techniciansQuery.data ?? [];

  const handleAssign = async () => {
    if (!requestId || !selectedTechId) return;
    const chosen = technicians.find((t) => t.id === selectedTechId);
    try {
      await assignMutation.mutateAsync({
        id: requestId,
        payload: { technicianId: selectedTechId },
      });
      toast.success(tr.service.assignSuccess(requestNo, chosen?.fullName ?? ''));
      onOpenChange(false);
      onAssigned?.();
    } catch {
      // Toast handled by mutation
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{tr.service.assignDialogTitle}</DialogTitle>
          <DialogDescription>{tr.service.assignDialogDesc(requestNo)}</DialogDescription>
        </DialogHeader>

        <div className="py-1">
          {techniciansQuery.isLoading ? (
            <div className="space-y-2" aria-busy="true">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-[4px]" />
              ))}
            </div>
          ) : techniciansQuery.isError ? (
            <ErrorState
              message={techniciansQuery.error.message}
              onRetry={() => void techniciansQuery.refetch()}
            />
          ) : (
            <div
              role="radiogroup"
              aria-label={tr.service.assignDialogTitle}
              className="divide-y divide-border rounded-[5px] border border-border"
            >
              {technicians.map((tech) => {
                const isSelected = selectedTechId === tech.id;
                const isFree = tech.openRequestCount === 0;

                return (
                  <button
                    key={tech.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedTechId(tech.id)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                      isSelected
                        ? 'bg-primary/[0.07] shadow-[inset_3px_0_0_0_var(--primary)]'
                        : 'hover:bg-muted/50'
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                          isSelected ? 'border-primary bg-primary' : 'border-input bg-card'
                        )}
                      >
                        {isSelected && (
                          <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {tech.fullName}
                        </p>
                        <p className="truncate font-mono text-xs text-muted-foreground">
                          {tech.email}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-[3px] border border-border bg-muted/50 px-2 py-0.5 font-mono text-xs tabular-nums text-foreground">
                      {isFree
                        ? tr.service.availableBadge
                        : tr.common.openJobsCount(tech.openRequestCount)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={assignMutation.isPending}
          >
            {tr.common.cancel}
          </Button>
          <Button
            type="button"
            onClick={() => void handleAssign()}
            disabled={!selectedTechId || assignMutation.isPending}
          >
            {assignMutation.isPending ? tr.common.saving : tr.service.assignConfirmBtn}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
