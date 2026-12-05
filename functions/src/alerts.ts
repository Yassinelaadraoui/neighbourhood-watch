import { geohashQueryBounds } from 'geofire-common';
import { logger } from 'firebase-functions';

import { db } from './app.js';
import { CATEGORY_LABEL } from './categories.js';
import { distanceMeters } from './geo.js';
import { sendPush } from './push.js';

/** Largest radius a resident can choose in the app. */
const MAX_ALERT_RADIUS_M = 5000;

export function formatDistance(meters: number) {
  if (meters < 1000) return `${Math.max(50, Math.round(meters / 50) * 50)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

type UserDoc = {
  homeLat: number;
  homeLng: number;
  alertRadiusM?: number;
  alertCategories?: string[];
  pushTokens?: string[];
  verifiedAt?: unknown;
};

/** Whether a resident's alert settings cover a report at the given distance. */
export function wantsAlert(user: UserDoc, category: string, distanceM: number) {
  return (
    Boolean(user.verifiedAt) &&
    (user.pushTokens?.length ?? 0) > 0 &&
    (user.alertCategories ?? []).includes(category) &&
    distanceM <= (user.alertRadiusM ?? 1000)
  );
}

export async function notifyNearbyResidents(
  reportId: string,
  report: { lat: number; lng: number; category: string; description?: string; authorId?: string | null },
) {
  const center: [number, number] = [report.lat, report.lng];
  const snaps = await Promise.all(
    geohashQueryBounds(center, MAX_ALERT_RADIUS_M).map(([start, end]) =>
      db.collection('users').orderBy('homeGeohash').startAt(start).endAt(end).get(),
    ),
  );

  const recipients = new Map<string, { tokens: string[]; distance: number }>();
  for (const snap of snaps) {
    for (const doc of snap.docs) {
      if (doc.id === report.authorId) continue;
      const user = doc.data() as UserDoc;
      const distance = distanceMeters({ lat: user.homeLat, lng: user.homeLng }, report);
      if (wantsAlert(user, report.category, distance)) {
        recipients.set(doc.id, { tokens: user.pushTokens ?? [], distance });
      }
    }
  }

  const label = CATEGORY_LABEL[report.category] ?? 'Issue';
  const sent = await sendPush(
    [...recipients.entries()].map(([uid, r]) => ({ uid, tokens: r.tokens })),
    (uid) => ({
      title: `${label} reported ${formatDistance(recipients.get(uid)!.distance)} from home`,
      body: (report.description ?? '').slice(0, 140) || 'Tap to see it on the map.',
      data: { reportId },
      sound: 'default',
    }),
  );
  logger.info('Report alerts sent', { reportId, residents: recipients.size, devices: sent });
}
