import { Timestamp } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { HttpsError, onCall } from 'firebase-functions/https';
import { defineString } from 'firebase-functions/params';
import { onSchedule } from 'firebase-functions/scheduler';

import { db } from './app.js';
import { geohash } from './geo.js';

const API = 'https://data.police.uk/api';

/**
 * Launch area as "lat,lng,radiusKm", e.g. "51.752,-1.2577,4" for central Oxford.
 * Set in functions/.env (see .env.example).
 */
const LAUNCH_AREA = defineString('LAUNCH_AREA', { default: '' });

export type PoliceCrime = {
  id: number;
  persistent_id: string;
  category: string;
  month: string;
  location: { latitude: string; longitude: string; street?: { name?: string } };
};

export type Bounds = { south: number; west: number; north: number; east: number };

export function parseLaunchArea(value: string) {
  const [lat, lng, radiusKm] = value.split(',').map((s) => Number(s.trim()));
  if (![lat, lng, radiusKm].every(Number.isFinite) || radiusKm <= 0) return null;
  const dLat = radiusKm / 111;
  const dLng = radiusKm / (111 * Math.cos((lat * Math.PI) / 180));
  return { south: lat - dLat, north: lat + dLat, west: lng - dLng, east: lng + dLng };
}

export function polyParam(b: Bounds) {
  const f = (n: number) => n.toFixed(5);
  return [
    `${f(b.north)},${f(b.west)}`,
    `${f(b.north)},${f(b.east)}`,
    `${f(b.south)},${f(b.east)}`,
    `${f(b.south)},${f(b.west)}`,
  ].join(':');
}

export function quarter(b: Bounds): Bounds[] {
  const midLat = (b.south + b.north) / 2;
  const midLng = (b.west + b.east) / 2;
  return [
    { south: midLat, west: b.west, north: b.north, east: midLng },
    { south: midLat, west: midLng, north: b.north, east: b.east },
    { south: b.south, west: b.west, north: midLat, east: midLng },
    { south: b.south, west: midLng, north: midLat, east: b.east },
  ];
}

function titleCase(slug: string) {
  const text = slug.replaceAll('-', ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Maps a police.uk street-level record to our report shape. */
export function toReport(crime: PoliceCrime) {
  const lat = Number(crime.location.latitude);
  const lng = Number(crime.location.longitude);
  const hash = geohash(lat, lng);
  const [year, month] = crime.month.split('-').map(Number);
  return {
    id: `police_${crime.persistent_id || crime.id}`,
    data: {
      category: crime.category === 'anti-social-behaviour' ? 'asb' : 'crime',
      policeCategory: titleCase(crime.category),
      description: '',
      streetName: crime.location.street?.name ?? '',
      lat,
      lng,
      geohash: hash,
      area: hash.slice(0, 5),
      photoPath: null,
      photoUrl: null,
      status: 'open',
      source: 'police_uk',
      authorId: null,
      authorName: 'police.uk',
      createdAt: Timestamp.fromDate(new Date(Date.UTC(year, month - 1, 1))),
      confirmations: 0,
      flagCount: 0,
      hidden: false,
      moderation: 'ok',
    },
  };
}

/** police.uk refuses areas with more than 10,000 crimes (HTTP 503), so split and retry. */
async function fetchCrimes(bounds: Bounds, month: string, depth = 0): Promise<PoliceCrime[]> {
  const res = await fetch(`${API}/crimes-street/all-crime`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ poly: polyParam(bounds), date: month }),
  });
  if (res.status === 503 && depth < 3) {
    const parts = await Promise.all(quarter(bounds).map((b) => fetchCrimes(b, month, depth + 1)));
    return parts.flat();
  }
  if (!res.ok) throw new Error(`police.uk ${res.status} for ${month}`);
  return (await res.json()) as PoliceCrime[];
}

async function latestMonth() {
  const res = await fetch(`${API}/crimes-street-dates`);
  if (!res.ok) throw new Error(`police.uk dates ${res.status}`);
  const dates = (await res.json()) as { date: string }[];
  return dates[0]?.date ?? null;
}

export async function importPoliceData(force = false) {
  const bounds = parseLaunchArea(LAUNCH_AREA.value());
  if (!bounds) {
    logger.warn('LAUNCH_AREA is not set; skipping police.uk import');
    return { imported: 0, month: null };
  }
  const month = await latestMonth();
  const meta = db.doc('meta/policeUk');
  const last = (await meta.get()).get('lastMonth');
  if (!month || (!force && last === month)) return { imported: 0, month };

  const crimes = await fetchCrimes(bounds, month);
  for (let i = 0; i < crimes.length; i += 400) {
    const batch = db.batch();
    for (const crime of crimes.slice(i, i + 400)) {
      const { id, data } = toReport(crime);
      batch.set(db.doc(`reports/${id}`), data, { merge: true });
    }
    await batch.commit();
  }
  await meta.set({ lastMonth: month, importedAt: Timestamp.now(), count: crimes.length });
  logger.info('Imported police.uk data', { month, count: crimes.length });
  return { imported: crimes.length, month };
}

// police.uk publishes monthly with no fixed date, so check weekly and import when a new month appears.
export const policeUkImport = onSchedule(
  { schedule: 'every monday 05:00', timeZone: 'Europe/London', timeoutSeconds: 540, memory: '512MiB' },
  async () => {
    await importPoliceData();
  },
);

/** Lets a moderator seed the map straight after launch instead of waiting for Monday. */
export const importPoliceUkNow = onCall({ timeoutSeconds: 540, memory: '512MiB' }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first');
  const user = await db.doc(`users/${request.auth.uid}`).get();
  if (user.get('role') !== 'moderator') throw new HttpsError('permission-denied', 'Moderators only');
  return importPoliceData(true);
});
