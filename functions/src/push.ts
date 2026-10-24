import { FieldValue } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { Expo, type ExpoPushMessage } from 'expo-server-sdk';

import { db } from './app.js';

const expo = new Expo();

export type Recipient = { uid: string; tokens: string[] };

/** Sends one message per device and prunes tokens Expo says are dead. */
export async function sendPush(
  recipients: Recipient[],
  build: (uid: string) => Omit<ExpoPushMessage, 'to'>,
) {
  const messages: ExpoPushMessage[] = [];
  const owners: { uid: string; token: string }[] = [];
  for (const r of recipients) {
    const message = build(r.uid);
    for (const token of r.tokens) {
      if (!Expo.isExpoPushToken(token)) continue;
      messages.push({ ...message, to: token, channelId: 'alerts' });
      owners.push({ uid: r.uid, token });
    }
  }

  let offset = 0;
  for (const chunk of expo.chunkPushNotifications(messages)) {
    try {
      const tickets = await expo.sendPushNotificationsAsync(chunk);
      await Promise.all(
        tickets.map((ticket, i) => {
          if (ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered') {
            const owner = owners[offset + i];
            return db.doc(`users/${owner.uid}`).update({ pushTokens: FieldValue.arrayRemove(owner.token) });
          }
          return null;
        }),
      );
    } catch (error) {
      logger.error('Push chunk failed', error);
    }
    offset += chunk.length;
  }
  return messages.length;
}
