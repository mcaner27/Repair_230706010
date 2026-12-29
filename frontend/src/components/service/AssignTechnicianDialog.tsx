import { useEffect, useState } from 'react';
import { Check, Loader2, UserCheck, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { useAssignTechnicianMutation, useTechnicians } from '@/api/queries';
import { ErrorState } from '@/components/common/StateBlocks';
import { Badge } from '@/components/ui/badge';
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
  const maxWorkload = Math.max(1, ...technicians.map((t) => t.openRequestCount));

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
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
            <span>{tr.service.assignDialogTitle}</span>
          </DialogTitle>
          <DialogDescription>{tr.service.assignDialogDesc(requestNo)}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {techniciansQuery.isLoading ? (
            <div className="space-y-2.5" aria-busy="true">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full rounded-xl" />
              ))}
            </div>
          ) : techniciansQuery.isError ? (
            <ErrorState
              message={techniciansQuery.error.message}
              onRetry={() => void techniciansQuery.refetch()}
            />
          ) : (
            <div role="radiogroup" aria-label={tr.service.assignDialogTitle} className="space-y-2.5">
              {technicians.map((tech) => {
                const isSelected = selectedTechId === tech.id;
                const barWidth = Math.round((tech.openRequestCount / maxWorkload) * 100);
                const isFree = tech.openRequestCount === 0;

                return (
                  <button
                    key={tech.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedTechId(tech.id)}
                    className={cn(
                      'w-full rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      isSelected
                        ? 'border-teal-600 bg-teal-500/8 ring-2 ring-teal-500/20 dark:border-teal-400'
                        : 'border-border bg-background hover:border-slate-300 hover:bg-muted/40 dark:hover:border-slate-700'
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={cn(
                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                            isSelected
                              ? 'bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950'
                              : 'bg-muted text-muted-foreground'
                          )}
                        >
                          {isSelected ? (
                            <Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                          ) : (
                            <Wrench className="h-4 w-4" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {tech.fullName}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">{tech.email}</p>
                        </div>
                      </div>

                      <Badge variant={isFree ? 'accent' : 'secondary'} className="shrink-0 tabular-nums">
                        {isFree
                          ? tr.service.availableBadge
                          : tr.common.openJobsCount(tech.openRequestCount)}
                      </Badge>
                    </div>

                    <div className="mt-3 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>{tr.service.workloadLabel}</span>
                        <span className="tabular-nums font-medium">
                          {tr.common.openJobsCount(tech.openRequestCount)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          style={{ width: `${isFree ? 4 : barWidth}%` }}
                          className={cn(
                            'h-full rounded-full transition-all duration-300',
                            isFree
                              ? 'bg-emerald-500'
                              : tech.openRequestCount >= 4
                                ? 'bg-amber-500'
                                : 'bg-indigo-500'
                          )}
                        />
                      </div>
                    </div>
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
            variant="accent"
            onClick={() => void handleAssign()}
            disabled={!selectedTechId || assignMutation.isPending}
          >
            {assignMutation.isPending && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>{tr.service.assignConfirmBtn}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
