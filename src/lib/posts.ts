import {
  addDoc,
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import { areaWithNeighbours } from '@/lib/geo';
import type { Comment, Post } from '@/lib/types';

const postsCol = collection(db, 'posts');
const FEED_LIMIT = 60;

export function subscribeFeed(area: string, onChange: (posts: Post[]) => void, onError?: (e: Error) => void) {
  return onSnapshot(
    query(
      postsCol,
      where('hidden', '==', false),
      where('area', 'in', areaWithNeighbours(area)),
      orderBy('createdAt', 'desc'),
      limit(FEED_LIMIT),
    ),
    (snap) => onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Post)),
    (error) => onError?.(error),
  );
}

export function subscribePost(id: string, onChange: (post: Post | null) => void) {
  return onSnapshot(
    doc(postsCol, id),
    (snap) => onChange(snap.exists() ? ({ id: snap.id, ...snap.data() } as Post) : null),
    () => onChange(null),
  );
}

export function subscribeComments(postId: string, onChange: (comments: Comment[]) => void) {
  return onSnapshot(
    query(
      collection(db, 'posts', postId, 'comments'),
      where('hidden', '==', false),
      orderBy('createdAt', 'asc'),
      limit(200),
    ),
    (snap) => onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Comment)),
  );
}

export async function createPost(input: {
  uid: string;
  authorName: string;
  area: string;
  areaName: string;
  text: string;
  photoPath: string | null;
}) {
  const ref = await addDoc(postsCol, {
    text: input.text.trim(),
    area: input.area,
    areaName: input.areaName,
    photoPath: input.photoPath,
    photoUrl: null,
    authorId: input.uid,
    authorName: input.authorName,
    createdAt: serverTimestamp(),
    commentCount: 0,
    flagCount: 0,
    hidden: false,
    moderation: 'ok',
  });
  return ref.id;
}

export async function addComment(postId: string, input: { uid: string; authorName: string; text: string }) {
  await addDoc(collection(db, 'posts', postId, 'comments'), {
    text: input.text.trim(),
    authorId: input.uid,
    authorName: input.authorName,
    createdAt: serverTimestamp(),
    flagCount: 0,
    hidden: false,
    moderation: 'ok',
  });
}
