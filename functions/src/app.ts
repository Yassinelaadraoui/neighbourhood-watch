import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { setGlobalOptions } from 'firebase-functions';

// London is the closest region to UK users and keeps personal data in the UK.
export const REGION = 'europe-west2';
setGlobalOptions({ region: REGION, maxInstances: 10 });

initializeApp();

export const db = getFirestore();
export const bucket = () => getStorage().bucket();
