import { arrayUnion, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

import { CATEGORIES, type Category } from '@/lib/categories';
import { db } from '@/lib/firebase';
import { areaFor, geohash } from '@/lib/geo';

export const DEFAULT_ALERT_RADIUS_M = 1000;
export const ALERT_RADIUS_OPTIONS_M = [250, 500, 1000, 2000, 5000];

export function userRef(uid: string) {
  return doc(db, 'users', uid);
}

export async function createProfile(uid: string, displayName: string) {
  await setDoc(userRef(uid), {
    displayName,
    verifiedAt: null,
    homeLat: 0,
    homeLng: 0,
    homeGeohash: '',
    area: '',
    areaName: '',
    alertRadiusM: DEFAULT_ALERT_RADIUS_M,
    alertCategories: [...CATEGORIES],
    digestEnabled: true,
    pushTokens: [],
    role: 'member',
    createdAt: serverTimestamp(),
  });
}

/**
 * Called after the device location check. We store the home point so that
 * alerts and the feed can be scoped to the neighbourhood.
 */
export async function setHomeNeighbourhood(uid: string, lat: number, lng: number, areaName: string) {
  await updateDoc(userRef(uid), {
    homeLat: lat,
    homeLng: lng,
    homeGeohash: geohash(lat, lng),
    area: areaFor(lat, lng),
    areaName,
    verifiedAt: serverTimestamp(),
  });
}

export async function updateAlertSettings(
  uid: string,
  settings: { alertRadiusM?: number; alertCategories?: Category[]; digestEnabled?: boolean },
) {
  await updateDoc(userRef(uid), settings);
}

export async function addPushToken(uid: string, token: string) {
  await updateDoc(userRef(uid), { pushTokens: arrayUnion(token) });
}
