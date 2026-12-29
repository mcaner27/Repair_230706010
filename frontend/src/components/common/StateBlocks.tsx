import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { tr } from '@/i18n/tr';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <Card className={cn('border-dashed', className)}>
      <CardContent className="flex flex-col items-center justify-center py-10 px-5 text-center">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {description && (
          <p className="mt-1 max-w-md text-xs text-muted-foreground">{description}</p>
        )}
        {action && <div className="mt-4">{action}</div>}
      </CardContent>
    </Card>
  );
}

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = tr.common.dataLoadErrorTitle,
  message = tr.common.unexpectedError,
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <Card className={cn('border-destructive/40', className)} role="alert">
      <CardContent className="flex flex-col items-center justify-center py-8 px-5 text-center">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">{message}</p>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
            {tr.common.retry}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export function LoadingListRows({ count = 4 }: { count?: number }) {
  return (
    <div
      className="space-y-2 rounded-[5px] border border-border bg-card p-4"
      aria-busy="true"
      aria-label={tr.common.loading}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <Skeleton key={idx} className="h-10 w-full rounded-[3px]" />
      ))}
    </div>
  );
}
