import {
  addDoc,
  collection,
  doc,
  endAt,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAt,
  updateDoc,
  where,
} from 'firebase/firestore';
import { geohashQueryBounds } from 'geofire-common';

import type { Category, ReportStatus } from '@/lib/categories';
import { db } from '@/lib/firebase';
import { areaFor, distanceMeters, geohash } from '@/lib/geo';
import type { Report } from '@/lib/types';

const reportsCol = collection(db, 'reports');
const PER_BOUND_LIMIT = 400;

function toReport(id: string, data: Record<string, unknown>) {
  return { id, ...data } as Report;
}

/**
 * Live reports within `radiusM` of `center`. Geohash range queries return a
 * slightly larger square, so results are trimmed to the circle client side.
 */
export function subscribeReportsNear(
  center: { lat: number; lng: number },
  radiusM: number,
  onChange: (reports: Report[]) => void,
  onError?: (error: Error) => void,
) {
  const bounds = geohashQueryBounds([center.lat, center.lng], radiusM);
  const perBound = new Map<number, Report[]>();
  const emit = () => {
    const merged = new Map<string, Report>();
    for (const list of perBound.values()) for (const r of list) merged.set(r.id, r);
    onChange([...merged.values()].filter((r) => distanceMeters(center, r) <= radiusM));
  };
  const unsubs = bounds.map(([start, end], i) =>
    onSnapshot(
      query(
        reportsCol,
        where('hidden', '==', false),
        orderBy('geohash'),
        startAt(start),
        endAt(end),
        limit(PER_BOUND_LIMIT),
      ),
      (snap) => {
        perBound.set(
          i,
          snap.docs.map((d) => toReport(d.id, d.data())),
        );
        emit();
      },
      (error) => onError?.(error),
    ),
  );
  return () => unsubs.forEach((u) => u());
}

export function subscribeReport(id: string, onChange: (report: Report | null) => void) {
  return onSnapshot(
    doc(reportsCol, id),
    (snap) => onChange(snap.exists() ? toReport(snap.id, snap.data()) : null),
    () => onChange(null),
  );
}

export async function createReport(input: {
  uid: string;
  authorName: string;
  category: Category;
  description: string;
  lat: number;
  lng: number;
  photoPath: string | null;
}) {
  const ref = await addDoc(reportsCol, {
    category: input.category,
    description: input.description.trim(),
    lat: input.lat,
    lng: input.lng,
    geohash: geohash(input.lat, input.lng),
    area: areaFor(input.lat, input.lng),
    photoPath: input.photoPath,
    photoUrl: null,
    status: 'open',
    source: 'resident',
    authorId: input.uid,
    authorName: input.authorName,
    createdAt: serverTimestamp(),
    confirmations: 0,
    flagCount: 0,
    hidden: false,
    moderation: 'ok',
  });
  return ref.id;
}

/** One confirmation per resident; a Cloud Function keeps the counter in sync. */
export async function confirmReport(reportId: string, uid: string) {
  await setDoc(doc(db, 'reports', reportId, 'confirmations', uid), {
    createdAt: serverTimestamp(),
  });
}

export async function hasConfirmed(reportId: string, uid: string) {
  const snap = await getDoc(doc(db, 'reports', reportId, 'confirmations', uid));
  return snap.exists();
}

export async function setReportStatus(reportId: string, status: ReportStatus) {
  await updateDoc(doc(reportsCol, reportId), { status });
}
