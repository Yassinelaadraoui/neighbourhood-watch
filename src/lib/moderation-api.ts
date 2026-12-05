import {
  collection,
  collectionGroup,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { db, functions } from '@/lib/firebase';
import type { FlagTarget } from '@/lib/types';

export const FLAG_REASONS = [
  { key: 'names_person', label: 'Names or identifies a person' },
  { key: 'harassment', label: 'Harassment or hate' },
  { key: 'false', label: 'False or misleading' },
  { key: 'spam', label: 'Spam or advertising' },
  { key: 'other', label: 'Something else' },
] as const;
export type FlagReason = (typeof FLAG_REASONS)[number]['key'];

export function targetPath(target: FlagTarget) {
  switch (target.kind) {
    case 'report':
      return `reports/${target.id}`;
    case 'post':
      return `posts/${target.id}`;
    case 'comment':
      return `posts/${target.postId}/comments/${target.id}`;
  }
}

/** One flag per resident per item. Three flags hide the item until a moderator reviews it. */
export async function flagContent(target: FlagTarget, uid: string, reason: FlagReason) {
  const path = targetPath(target);
  const id = `${path.replaceAll('/', '_')}_${uid}`;
  await setDoc(doc(db, 'flags', id), {
    targetPath: path,
    reason,
    uid,
    createdAt: serverTimestamp(),
  });
}

export type QueueItem = {
  path: string;
  kind: 'report' | 'post' | 'comment';
  text: string;
  authorName: string;
  photoUrl: string | null;
  flagCount: number;
  moderation: string;
  moderationReason?: string;
};

/** Hidden items waiting for a moderator. Only readable by moderators (see firestore.rules). */
export function subscribeModerationQueue(onChange: (items: QueueItem[]) => void) {
  const sources = [
    { kind: 'report' as const, q: collection(db, 'reports'), textKey: 'description' },
    { kind: 'post' as const, q: collection(db, 'posts'), textKey: 'text' },
    { kind: 'comment' as const, q: collectionGroup(db, 'comments'), textKey: 'text' },
  ];
  const results = new Map<string, QueueItem[]>();
  const unsubs = sources.map(({ kind, q, textKey }) =>
    onSnapshot(
      query(q, where('moderation', '==', 'pending'), orderBy('createdAt', 'desc'), limit(100)),
      (snap) => {
        results.set(
          kind,
          snap.docs.map((d) => {
            const data = d.data();
            return {
              path: d.ref.path,
              kind,
              text: String(data[textKey] ?? ''),
              authorName: String(data.authorName ?? ''),
              photoUrl: (data.photoUrl as string | null) ?? null,
              flagCount: Number(data.flagCount ?? 0),
              moderation: String(data.moderation),
              moderationReason: data.moderationReason as string | undefined,
            };
          }),
        );
        onChange([...results.values()].flat());
      },
    ),
  );
  return () => unsubs.forEach((u) => u());
}

const moderateCallable = httpsCallable<{ path: string; action: 'restore' | 'remove' }, { ok: boolean }>(
  functions,
  'moderate',
);

export async function moderate(path: string, action: 'restore' | 'remove') {
  await moderateCallable({ path, action });
}
