import {
  BadgeCheck,
  CheckCircle2,
  FileText,
  Inbox,
  Laptop,
  Monitor,
  Package,
  PackageCheck,
  SearchCheck,
  Smartphone,
  Tablet,
  Tv,
  UserCheck,
  WashingMachine,
  Wrench,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import type { DeviceType, QuotationDecision, RequestStatus } from '@/types/api';

export interface StatusVisual {
  icon: LucideIcon;
  badgeClass: string;
  dotClass: string;
  chartColor: string;
  ringClass: string;
}

export const STATUS_VISUALS: Record<RequestStatus, StatusVisual> = {
  NEW: {
    icon: Inbox,
    badgeClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70',
    dotClass: 'bg-indigo-500',
    chartColor: '#4f46e5',
    ringClass: 'ring-indigo-500/30',
  },
  ASSIGNED: {
    icon: UserCheck,
    badgeClass:
      'bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70',
    dotClass: 'bg-violet-500',
    chartColor: '#7c3aed',
    ringClass: 'ring-violet-500/30',
  },
  UNDER_INSPECTION: {
    icon: SearchCheck,
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
    dotClass: 'bg-amber-500',
    chartColor: '#d97706',
    ringClass: 'ring-amber-500/30',
  },
  QUOTED: {
    icon: FileText,
    badgeClass:
      'bg-orange-50 text-orange-800 border-orange-200/80 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/70',
    dotClass: 'bg-orange-500',
    chartColor: '#ea580c',
    ringClass: 'ring-orange-500/30',
  },
  APPROVED: {
    icon: CheckCircle2,
    badgeClass:
      'bg-teal-50 text-teal-800 border-teal-200/80 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/70',
    dotClass: 'bg-teal-500',
    chartColor: '#0d9488',
    ringClass: 'ring-teal-500/30',
  },
  IN_REPAIR: {
    icon: Wrench,
    badgeClass:
      'bg-sky-50 text-sky-800 border-sky-200/80 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70',
    dotClass: 'bg-sky-500',
    chartColor: '#0284c7',
    ringClass: 'ring-sky-500/30',
  },
  REPAIRED: {
    icon: PackageCheck,
    badgeClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
    dotClass: 'bg-emerald-500',
    chartColor: '#059669',
    ringClass: 'ring-emerald-500/30',
  },
  DELIVERED: {
    icon: BadgeCheck,
    badgeClass:
      'bg-green-50 text-green-800 border-green-200/80 dark:bg-green-950/60 dark:text-green-300 dark:border-green-800/70',
    dotClass: 'bg-green-600',
    chartColor: '#16a34a',
    ringClass: 'ring-green-500/30',
  },
  CLOSED: {
    icon: XCircle,
    badgeClass:
      'bg-rose-50 text-rose-800 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
    dotClass: 'bg-rose-500',
    chartColor: '#e11d48',
    ringClass: 'ring-rose-500/30',
  },
};

export const DECISION_VISUALS: Record<QuotationDecision, string> = {
  PENDING:
    'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  ACCEPTED:
    'bg-emerald-50 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
  REJECTED:
    'bg-rose-50 text-rose-800 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
};

export const DEVICE_TYPE_ICONS: Record<DeviceType, LucideIcon> = {
  PHONE: Smartphone,
  LAPTOP: Laptop,
  TABLET: Tablet,
  DESKTOP: Monitor,
  TV: Tv,
  APPLIANCE: WashingMachine,
  OTHER: Package,
};

export const ALL_DEVICE_TYPES: DeviceType[] = [
  'PHONE',
  'LAPTOP',
  'TABLET',
  'DESKTOP',
  'TV',
  'APPLIANCE',
  'OTHER',
];

export const ALL_REQUEST_STATUSES: RequestStatus[] = [
  'NEW',
  'ASSIGNED',
  'UNDER_INSPECTION',
  'QUOTED',
  'APPROVED',
  'IN_REPAIR',
  'REPAIRED',
  'DELIVERED',
  'CLOSED',
];
