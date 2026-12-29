import { DEVICE_TYPE_ICONS } from '@/components/common/statusConfig';
import { tr } from '@/i18n/tr';
import { cn } from '@/lib/utils';
import type { DeviceType } from '@/types/api';

interface DeviceTypeIconProps {
  type: DeviceType;
  className?: string;
  showLabel?: boolean;
}

export function DeviceTypeIcon({ type, className, showLabel = false }: DeviceTypeIconProps) {
  const Icon = DEVICE_TYPE_ICONS[type];
  if (showLabel) {
    return (
      <span className={cn('inline-flex items-center gap-1.5 text-sm', className)}>
        <Icon className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" aria-hidden="true" />
        <span>{tr.deviceTypes[type]}</span>
      </span>
    );
  }
  return <Icon className={cn('h-4 w-4', className)} aria-hidden="true" />;
}
