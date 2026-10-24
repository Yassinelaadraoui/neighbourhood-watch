import { TIME_WINDOWS, type Category, type TimeWindowKey } from '@/lib/categories';
import type { Report } from '@/lib/types';

export function filterReports(
  reports: Report[],
  categories: ReadonlySet<Category>,
  window: TimeWindowKey,
  now = Date.now(),
) {
  const days = TIME_WINDOWS.find((w) => w.key === window)?.days ?? 30;
  const since = now - days * 24 * 60 * 60 * 1000;
  return reports.filter(
    (r) => categories.has(r.category) && (r.createdAt ? r.createdAt.toMillis() >= since : true),
  );
}

/** Confirmed reports count for more; resolved ones fade out of the heat layer. */
export function heatWeight(report: Report) {
  if (report.status === 'resolved') return 0.25;
  return 1 + Math.min(report.confirmations, 10) * 0.3;
}
