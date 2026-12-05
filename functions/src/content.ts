import { FieldValue } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { onDocumentCreated } from 'firebase-functions/firestore';

import { db } from './app.js';
import { geohash, isValidLatLng } from './geo.js';
import { checkText, shouldAutoHide } from './moderation.js';
import { attachPublishedPhoto } from './photos.js';
import { notifyNearbyResidents } from './alerts.js';

function moderationPatch(text: string) {
  const issues = checkText(text);
  if (issues.length === 0) return null;
  return {
    hidden: true,
    moderation: 'pending',
    moderationReason: issues.map((i) => i.message).join(', '),
  };
}

export const onReportCreated = onDocumentCreated('reports/{reportId}', async (event) => {
  const snap = event.data;
  if (!snap) return;
  const report = snap.data();
  if (report.source !== 'resident') return;

  const patch: Record<string, unknown> = {};
  if (!isValidLatLng(report.lat, report.lng)) {
    await snap.ref.update({ hidden: true, moderation: 'removed', moderationReason: 'Invalid location' });
    return;
  }
  // Clients compute the geohash; recompute so a bad client can't misplace a report on the map.
  const expected = geohash(report.lat, report.lng);
  if (report.geohash !== expected || report.area !== expected.slice(0, 5)) {
    patch.geohash = expected;
    patch.area = expected.slice(0, 5);
  }
  const moderation = moderationPatch(String(report.description ?? ''));
  if (moderation) Object.assign(patch, moderation);
  Object.assign(patch, await attachPublishedPhoto(report.photoPath, report.photoUrl));

  if (Object.keys(patch).length) await snap.ref.update(patch);
  if (!moderation) {
    await notifyNearbyResidents(snap.id, {
      lat: report.lat,
      lng: report.lng,
      category: String(report.category),
      description: String(report.description ?? ''),
      authorId: report.authorId ?? null,
    });
  }
});

export const onPostCreated = onDocumentCreated('posts/{postId}', async (event) => {
  const snap = event.data;
  if (!snap) return;
  const post = snap.data();
  const patch = {
    ...moderationPatch(String(post.text ?? '')),
    ...(await attachPublishedPhoto(post.photoPath, post.photoUrl)),
  };
  if (Object.keys(patch).length) await snap.ref.update(patch);
});

export const onCommentCreated = onDocumentCreated('posts/{postId}/comments/{commentId}', async (event) => {
  const snap = event.data;
  if (!snap) return;
  const moderation = moderationPatch(String(snap.data().text ?? ''));
  if (moderation) await snap.ref.update(moderation);
  else await db.doc(`posts/${event.params.postId}`).update({ commentCount: FieldValue.increment(1) });
});

export const onConfirmationCreated = onDocumentCreated(
  'reports/{reportId}/confirmations/{uid}',
  async (event) => {
    await db.doc(`reports/${event.params.reportId}`).update({ confirmations: FieldValue.increment(1) });
  },
);

export const onFlagCreated = onDocumentCreated('flags/{flagId}', async (event) => {
  const flag = event.data?.data();
  if (!flag) return;
  const target = db.doc(String(flag.targetPath));
  await db.runTransaction(async (tx) => {
    const doc = await tx.get(target);
    if (!doc.exists) return;
    const flagCount = Number(doc.get('flagCount') ?? 0) + 1;
    const update: Record<string, unknown> = { flagCount };
    if (shouldAutoHide(flagCount, String(doc.get('moderation')))) {
      update.hidden = true;
      update.moderation = 'pending';
      update.moderationReason = 'Flagged by neighbours';
      logger.info('Auto-hidden after flags', { path: target.path, flagCount });
    }
    tx.update(target, update);
  });
});
