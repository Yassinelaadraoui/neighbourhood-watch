import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { ref, uploadBytes } from 'firebase/storage';

import { storage } from '@/lib/firebase';

function randomId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Uploads to a private staging folder. A Cloud Function blurs faces and number
 * plates, publishes the safe copy and fills in `photoUrl` on the document.
 */
export async function uploadPhoto(uid: string, localUri: string) {
  const image = await ImageManipulator.manipulate(localUri).resize({ width: 1600 }).renderAsync();
  const resized = await image.saveAsync({ compress: 0.7, format: SaveFormat.JPEG });
  const blob = await (await fetch(resized.uri)).blob();
  const path = `uploads/${uid}/${randomId()}.jpg`;
  await uploadBytes(ref(storage, path), blob, { contentType: 'image/jpeg' });
  return path;
}
