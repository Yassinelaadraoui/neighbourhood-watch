import { useEffect, useState } from 'react';

import { subscribeReportsNear } from '@/lib/reports';
import type { Report } from '@/lib/types';

type Result = { key: string; reports: Report[]; error: string | null };

/** Live reports around a point. Pass a stable (rounded) center to avoid resubscribing on every pan. */
export function useReportsNear(center: { lat: number; lng: number } | null, radiusM: number) {
  const lat = center?.lat;
  const lng = center?.lng;
  const key = `${lat}:${lng}:${radiusM}`;
  const [result, setResult] = useState<Result>({ key: '', reports: [], error: null });

  useEffect(() => {
    if (lat === undefined || lng === undefined) return;
    return subscribeReportsNear(
      { lat, lng },
      radiusM,
      (reports) => setResult({ key, reports, error: null }),
      (e) => setResult((prev) => ({ key, reports: prev.reports, error: e.message })),
    );
  }, [key, lat, lng, radiusM]);

  // Keep showing the previous area's reports while the new query loads, so the map doesn't flicker.
  return { reports: result.reports, loading: result.key !== key, error: result.error };
}
