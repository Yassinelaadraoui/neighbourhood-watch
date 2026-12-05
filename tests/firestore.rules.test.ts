/// <reference types="node" />
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;

const AREA = 'gcpn7';
const HASH = 'gcpn7abcde';

function profile(overrides: Record<string, unknown> = {}) {
  return {
    displayName: 'Sam K.',
    verifiedAt: new Date(),
    homeLat: 51.75,
    homeLng: -1.25,
    homeGeohash: HASH,
    area: AREA,
    areaName: 'Jericho',
    alertRadiusM: 1000,
    alertCategories: ['crime'],
    digestEnabled: true,
    pushTokens: [],
    role: 'member',
    createdAt: new Date(),
    ...overrides,
  };
}

function newReport(uid: string, overrides: Record<string, unknown> = {}) {
  return {
    category: 'pothole',
    description: 'Deep pothole by the bus stop',
    lat: 51.75,
    lng: -1.25,
    geohash: HASH,
    area: AREA,
    photoPath: null,
    photoUrl: null,
    status: 'open',
    source: 'resident',
    authorId: uid,
    authorName: 'Sam K.',
    createdAt: serverTimestamp(),
    confirmations: 0,
    flagCount: 0,
    hidden: false,
    moderation: 'ok',
    ...overrides,
  };
}

const member = (uid: string) => env.authenticatedContext(uid, { email_verified: true }).firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-neighbourhood',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});

afterAll(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/alice'), profile());
    await setDoc(doc(db, 'users/bob'), profile({ displayName: 'Bob L.' }));
    await setDoc(doc(db, 'users/mod'), profile({ displayName: 'Mo D.', role: 'moderator' }));
    await setDoc(doc(db, 'users/newbie'), profile({ verifiedAt: null }));
    await setDoc(doc(db, 'reports/r1'), { ...newReport('alice'), createdAt: new Date() });
    await setDoc(doc(db, 'reports/hidden1'), { ...newReport('alice'), createdAt: new Date(), hidden: true, moderation: 'pending' });
  });
});

describe('users', () => {
  it('lets people create their own member profile but not a moderator one', async () => {
    const db = env.authenticatedContext('carol').firestore();
    const fresh = { ...profile({ verifiedAt: null }), createdAt: serverTimestamp() };
    await assertFails(setDoc(doc(db, 'users/carol'), { ...fresh, role: 'moderator' }));
    await assertSucceeds(setDoc(doc(db, 'users/carol'), fresh));
  });

  it('keeps home locations private', async () => {
    await assertSucceeds(getDoc(doc(member('alice'), 'users/alice')));
    await assertFails(getDoc(doc(member('alice'), 'users/bob')));
  });

  it('blocks self-promotion to moderator', async () => {
    await assertFails(updateDoc(doc(member('alice'), 'users/alice'), { role: 'moderator' }));
    await assertSucceeds(updateDoc(doc(member('alice'), 'users/alice'), { alertRadiusM: 2000 }));
    await assertFails(updateDoc(doc(member('alice'), 'users/alice'), { alertRadiusM: 50000 }));
  });
});

describe('reports', () => {
  it('requires a verified email and neighbourhood check to post', async () => {
    const unverifiedEmail = env.authenticatedContext('alice', { email_verified: false }).firestore();
    await assertFails(setDoc(doc(unverifiedEmail, 'reports/x'), newReport('alice')));
    await assertFails(setDoc(doc(member('newbie'), 'reports/x'), newReport('newbie')));
    await assertSucceeds(setDoc(doc(member('alice'), 'reports/x'), newReport('alice')));
  });

  it('rejects spoofed or server-owned fields', async () => {
    const db = member('alice');
    await assertFails(setDoc(doc(db, 'reports/x'), newReport('bob')));
    await assertFails(setDoc(doc(db, 'reports/x'), newReport('alice', { authorName: 'Someone else' })));
    await assertFails(setDoc(doc(db, 'reports/x'), newReport('alice', { photoUrl: 'https://evil.example/x.jpg' })));
    await assertFails(setDoc(doc(db, 'reports/x'), newReport('alice', { confirmations: 50 })));
    await assertFails(setDoc(doc(db, 'reports/x'), newReport('alice', { source: 'police_uk' })));
    await assertFails(setDoc(doc(db, 'reports/x'), newReport('alice', { photoPath: 'uploads/bob/abc.jpg' })));
    await assertSucceeds(setDoc(doc(db, 'reports/x'), newReport('alice', { photoPath: 'uploads/alice/abc123.jpg' })));
  });

  it('lets only the reporter or a moderator change status, and nothing else', async () => {
    await assertFails(updateDoc(doc(member('bob'), 'reports/r1'), { status: 'resolved' }));
    await assertFails(updateDoc(doc(member('alice'), 'reports/r1'), { description: 'edited' }));
    await assertSucceeds(updateDoc(doc(member('alice'), 'reports/r1'), { status: 'resolved' }));
    await assertSucceeds(updateDoc(doc(member('mod'), 'reports/r1'), { status: 'in_progress' }));
  });

  it('hides hidden reports from everyone but the author and moderators', async () => {
    await assertFails(getDoc(doc(member('bob'), 'reports/hidden1')));
    await assertSucceeds(getDoc(doc(member('alice'), 'reports/hidden1')));
    await assertSucceeds(getDoc(doc(member('mod'), 'reports/hidden1')));
    await assertSucceeds(getDocs(query(collection(member('bob'), 'reports'), where('hidden', '==', false))));
    await assertFails(getDocs(collection(member('bob'), 'reports')));
  });

  it('allows one confirmation per neighbour, not by the reporter', async () => {
    const ts = { createdAt: serverTimestamp() };
    await assertFails(setDoc(doc(member('alice'), 'reports/r1/confirmations/alice'), ts));
    await assertFails(setDoc(doc(member('bob'), 'reports/r1/confirmations/alice'), ts));
    await assertSucceeds(setDoc(doc(member('bob'), 'reports/r1/confirmations/bob'), ts));
    await assertFails(setDoc(doc(member('bob'), 'reports/r1/confirmations/bob'), ts));
  });
});

describe('posts', () => {
  const post = (overrides: Record<string, unknown> = {}) => ({
    text: 'Litter pick on Saturday, all welcome',
    area: AREA,
    areaName: 'Jericho',
    photoPath: null,
    photoUrl: null,
    authorId: 'alice',
    authorName: 'Sam K.',
    createdAt: serverTimestamp(),
    commentCount: 0,
    flagCount: 0,
    hidden: false,
    moderation: 'ok',
    ...overrides,
  });

  it('only lets residents post into their own neighbourhood', async () => {
    await assertSucceeds(setDoc(doc(member('alice'), 'posts/p1'), post()));
    await assertFails(setDoc(doc(member('alice'), 'posts/p2'), post({ area: 'u10hb' })));
  });
});

describe('flags', () => {
  it('requires the one-flag-per-person id format', async () => {
    const flag = { targetPath: 'reports/r1', reason: 'spam', uid: 'bob', createdAt: serverTimestamp() };
    await assertFails(setDoc(doc(member('bob'), 'flags/whatever'), flag));
    await assertSucceeds(setDoc(doc(member('bob'), 'flags/reports_r1_bob'), flag));
    await assertFails(setDoc(doc(member('bob'), 'flags/reports_r1_bob'), flag));
  });
});
