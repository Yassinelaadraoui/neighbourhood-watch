import { Timestamp } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { onSchedule } from 'firebase-functions/scheduler';

import { db } from './app.js';
import { CATEGORY_PLURAL } from './categories.js';
import { distanceMeters } from './geo.js';
import { sendPush } from './push.js';

const DIGEST_MIN_RADIUS_M = 1000;

type DigestReport = { lat: number; lng: number; category: string; status: string; source: string };

export function summarise(reports: DigestReport[]) {
  const counts = new Map<string, number>();
  let resolved = 0;
  for (const r of reports) {
    counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
    if (r.status === 'resolved') resolved += 1;
  }
  if (counts.size === 0) return null;
  const parts = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([category, n]) => {
      const [one, many] = CATEGORY_PLURAL[category] ?? ['issue', 'issues'];
      return `${n} ${n === 1 ? one : many}`;
    });
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
  return `${list} reported near you.${resolved ? ` ${resolved} already resolved.` : ''}`;
}

/** Monday morning summary of resident reports near each person's home. */
export const weeklyDigest = onSchedule(
  { schedule: 'every monday 08:00', timeZone: 'Europe/London', timeoutSeconds: 540, memory: '512MiB' },
  async () => {
    const since = Timestamp.fromMillis(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [reportSnap, userSnap] = await Promise.all([
      db.collection('reports').where('createdAt', '>=', since).get(),
      db.collection('users').where('digestEnabled', '==', true).get(),
    ]);
    const reports = reportSnap.docs
      .map((d) => d.data() as DigestReport & { hidden: boolean })
      .filter((r) => !r.hidden && r.source === 'resident');

    const bodies = new Map<string, string>();
    const recipients = [];
    for (const doc of userSnap.docs) {
      const user = doc.data();
      if (!user.verifiedAt || !user.pushTokens?.length) continue;
      const radius = Math.max(DIGEST_MIN_RADIUS_M, user.alertRadiusM ?? 0);
      const home = { lat: user.homeLat, lng: user.homeLng };
      const body = summarise(reports.filter((r) => distanceMeters(home, r) <= radius));
      if (!body) continue;
      bodies.set(doc.id, body);
      recipients.push({ uid: doc.id, tokens: user.pushTokens as string[] });
    }

    const sent = await sendPush(recipients, (uid) => ({
      title: 'Your week in the neighbourhood',
      body: bodies.get(uid)!,
      data: { screen: 'nearby' },
    }));
    logger.info('Weekly digest sent', { residents: recipients.length, devices: sent });
  },
);
