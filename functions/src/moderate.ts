import { HttpsError, onCall } from 'firebase-functions/https';

import { db } from './app.js';

const MODERATABLE = /^(reports\/[^/]+|posts\/[^/]+|posts\/[^/]+\/comments\/[^/]+)$/;

export const moderate = onCall<{ path: string; action: 'restore' | 'remove' }>(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first');
  const { path, action } = request.data ?? {};
  if (typeof path !== 'string' || !MODERATABLE.test(path) || !['restore', 'remove'].includes(action)) {
    throw new HttpsError('invalid-argument', 'Bad moderation request');
  }
  const moderator = await db.doc(`users/${request.auth.uid}`).get();
  if (moderator.get('role') !== 'moderator') throw new HttpsError('permission-denied', 'Moderators only');

  await db.doc(path).update(
    action === 'restore'
      ? { hidden: false, moderation: 'approved', moderatedBy: request.auth.uid }
      : { hidden: true, moderation: 'removed', moderatedBy: request.auth.uid },
  );
  return { ok: true };
});
