export type Box = { left: number; top: number; width: number; height: number };

/**
 * Turns detected face/plate boxes into blur regions: padded so edges of a face
 * aren't left sharp, clamped to the image, and dropping anything degenerate.
 */
export function toBlurRegions(boxes: Box[], imageWidth: number, imageHeight: number, padding = 0.2): Box[] {
  return boxes
    .map((b) => {
      const padX = b.width * padding;
      const padY = b.height * padding;
      const left = Math.max(0, Math.floor(b.left - padX));
      const top = Math.max(0, Math.floor(b.top - padY));
      const right = Math.min(imageWidth, Math.ceil(b.left + b.width + padX));
      const bottom = Math.min(imageHeight, Math.ceil(b.top + b.height + padY));
      return { left, top, width: right - left, height: bottom - top };
    })
    .filter((b) => b.width >= 2 && b.height >= 2);
}

/** Vision returns pixel vertices for faces and 0-1 normalised vertices for objects. */
export function boxFromVertices(vertices: { x?: number | null; y?: number | null }[], scaleX = 1, scaleY = 1): Box | null {
  if (vertices.length === 0) return null;
  const xs = vertices.map((v) => (v.x ?? 0) * scaleX);
  const ys = vertices.map((v) => (v.y ?? 0) * scaleY);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}
