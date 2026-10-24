import { ImageAnnotatorClient } from '@google-cloud/vision';
import { getDownloadURL } from 'firebase-admin/storage';
import { logger } from 'firebase-functions';
import { onObjectFinalized } from 'firebase-functions/storage';
import sharp from 'sharp';

import { bucket, db } from './app.js';
import { boxFromVertices, toBlurRegions, type Box } from './blur.js';

const UPLOAD_PATTERN = /^uploads\/([^/]+)\/([A-Za-z0-9]+)\.jpg$/;

export function publicPathFor(uploadPath: string) {
  const match = UPLOAD_PATTERN.exec(uploadPath);
  return match ? `public/${match[1]}/${match[2]}.jpg` : null;
}

let vision: ImageAnnotatorClient | null = null;

async function detectSensitiveRegions(image: Buffer, width: number, height: number): Promise<Box[]> {
  vision ??= new ImageAnnotatorClient();
  const [result] = await vision.annotateImage({
    image: { content: image },
    features: [
      { type: 'FACE_DETECTION', maxResults: 50 },
      { type: 'OBJECT_LOCALIZATION', maxResults: 50 },
    ],
  });
  if (result.error?.message) throw new Error(`Vision API: ${result.error.message}`);

  const boxes: Box[] = [];
  for (const face of result.faceAnnotations ?? []) {
    const box = boxFromVertices(face.boundingPoly?.vertices ?? []);
    if (box) boxes.push(box);
  }
  for (const obj of result.localizedObjectAnnotations ?? []) {
    if (!/licen[cs]e plate|person/i.test(obj.name ?? '')) continue;
    // Whole people are only blurred if face detection missed them (e.g. side-on)
    if (/person/i.test(obj.name ?? '') && (result.faceAnnotations?.length ?? 0) > 0) continue;
    const box = boxFromVertices(obj.boundingPoly?.normalizedVertices ?? [], width, height);
    if (box) boxes.push(box);
  }
  return toBlurRegions(boxes, width, height);
}

async function blurRegions(image: Buffer, regions: Box[]) {
  if (regions.length === 0) return image;
  const overlays = await Promise.all(
    regions.map(async (r) => ({
      input: await sharp(image).extract(r).blur(Math.max(12, Math.min(r.width, r.height) / 4)).toBuffer(),
      left: r.left,
      top: r.top,
    })),
  );
  return sharp(image).composite(overlays).jpeg({ quality: 82 }).toBuffer();
}

/**
 * Every upload lands in a private folder. We strip metadata, blur faces and
 * number plates, then publish the safe copy and delete the original.
 */
export const processUpload = onObjectFinalized({ memory: '1GiB', timeoutSeconds: 120, retry: true }, async (event) => {
  const path = event.data.name;
  const target = publicPathFor(path);
  if (!target) return;

  const storage = bucket();
  const [original] = await storage.file(path).download();
  // rotate() applies EXIF orientation; re-encoding drops EXIF (including GPS) entirely
  const normalised = await sharp(original).rotate().jpeg({ quality: 85 }).toBuffer();
  const { width = 0, height = 0 } = await sharp(normalised).metadata();
  const regions = await detectSensitiveRegions(normalised, width, height);
  const safe = await blurRegions(normalised, regions);

  const file = storage.file(target);
  await file.save(safe, { contentType: 'image/jpeg', resumable: false });
  const url = await getDownloadURL(file);
  logger.info('Published photo', { path: target, blurred: regions.length });

  for (const collection of ['reports', 'posts']) {
    const docs = await db.collection(collection).where('photoPath', '==', path).get();
    await Promise.all(docs.docs.map((d) => d.ref.update({ photoUrl: url })));
  }
  await storage.file(path).delete({ ignoreNotFound: true });
});

/**
 * The upload can finish before the report/post document is written. In that
 * case the document trigger picks up the already-published photo.
 */
export async function attachPublishedPhoto(photoPath: unknown, photoUrl: unknown) {
  if (typeof photoPath !== 'string' || photoUrl) return {};
  const target = publicPathFor(photoPath);
  if (!target) return { photoPath: null };
  const file = bucket().file(target);
  const [exists] = await file.exists();
  return exists ? { photoUrl: await getDownloadURL(file) } : {};
}
