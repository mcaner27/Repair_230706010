import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function AnimatedList({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}

export function AnimatedListItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
  hoverLift?: boolean;
}) {
  return <div className={cn(className)}>{children}</div>;
}

export function HoverLiftCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn(className)}>{children}</div>;
}
