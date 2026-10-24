import type { IconName } from '@/components/ui/icon';

export const CATEGORIES = ['crime', 'asb', 'litter', 'pothole', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

type CategoryInfo = {
  label: string;
  shortLabel: string;
  color: string;
  icon: IconName;
  hint: string;
};

export const CATEGORY_INFO: Record<Category, CategoryInfo> = {
  crime: {
    label: 'Crime',
    shortLabel: 'Crime',
    color: '#DC2626',
    icon: { ios: 'exclamationmark.shield.fill', android: 'local_police' },
    hint: 'Break-ins, theft, vandalism. In an emergency call 999 first.',
  },
  asb: {
    label: 'Antisocial behaviour',
    shortLabel: 'ASB',
    color: '#EA580C',
    icon: { ios: 'speaker.wave.3.fill', android: 'campaign' },
    hint: 'Noise, intimidation, drug use in public places.',
  },
  litter: {
    label: 'Litter & fly-tipping',
    shortLabel: 'Litter',
    color: '#65A30D',
    icon: { ios: 'trash.fill', android: 'delete' },
    hint: 'Dumped rubbish, overflowing bins, fly-tipping.',
  },
  pothole: {
    label: 'Roads & potholes',
    shortLabel: 'Roads',
    color: '#CA8A04',
    icon: { ios: 'road.lanes', android: 'construction' },
    hint: 'Potholes, broken paving, damaged signs or lights.',
  },
  other: {
    label: 'Other issue',
    shortLabel: 'Other',
    color: '#7C3AED',
    icon: { ios: 'questionmark.circle.fill', android: 'help' },
    hint: 'Anything else neighbours should know about.',
  },
};

export const TIME_WINDOWS = [
  { key: '7d', label: '7 days', days: 7 },
  { key: '30d', label: '30 days', days: 30 },
  { key: '3m', label: '3 months', days: 92 },
  { key: '12m', label: '12 months', days: 365 },
] as const;
export type TimeWindowKey = (typeof TIME_WINDOWS)[number]['key'];

export const REPORT_STATUSES = ['open', 'in_progress', 'resolved'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const STATUS_LABEL: Record<ReportStatus, string> = {
  open: 'Open',
  in_progress: 'Being fixed',
  resolved: 'Resolved',
};
