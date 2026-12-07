import sharp from "sharp";

/**
 * Image sizing for Claude vision. Claude 4.7+ models process images up to a
 * 2576px long edge and 4784 visual tokens (ceil(w/28) * ceil(h/28)); larger
 * images are silently downscaled, which would shift any pixel coordinates the
 * model returns. We resize to exactly the size the API would use so returned
 * coordinates map 1:1 onto the image we sent.
 */
export const VISION_LIMITS = { maxEdge: 2576, maxTokens: 4784 } as const;

/** Python-style round(): exact halves go to the even neighbour (matches the API). */
export function roundHalfEven(value: number): number {
  const floor = Math.floor(value);
  const diff = value - floor;
  if (diff > 0.5) return floor + 1;
  if (diff < 0.5) return floor;
  return floor % 2 === 0 ? floor : floor + 1;
}

export function visualTokens(width: number, height: number): number {
  return Math.ceil(width / 28) * Math.ceil(height / 28);
}

/** The largest aspect-preserving size the API keeps without resizing. */
export function resizedSize(
  width: number,
  height: number,
  limits: { maxEdge: number; maxTokens: number } = VISION_LIMITS,
): { width: number; height: number } {
  const fits = (w: number, h: number) =>
    Math.ceil(w / 28) * 28 <= limits.maxEdge &&
    Math.ceil(h / 28) * 28 <= limits.maxEdge &&
    visualTokens(w, h) <= limits.maxTokens;
  if (fits(width, height)) return { width, height };
  if (height > width) {
    const swapped = resizedSize(height, width, limits);
    return { width: swapped.height, height: swapped.width };
  }
  const aspect = width / height;
  let lo = 1;
  let hi = width;
  while (lo + 1 < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (fits(mid, Math.max(roundHalfEven(mid / aspect), 1))) lo = mid;
    else hi = mid;
  }
  return { width: lo, height: Math.max(roundHalfEven(lo / aspect), 1) };
}

export type PreparedImage = {
  bytes: Buffer;
  mediaType: "image/webp" | "image/png" | "image/jpeg";
  width: number;
  height: number;
};

/** Resize (never enlarge) to the model's native size and re-encode as WEBP. */
export async function prepareImageForModel(input: Uint8Array): Promise<PreparedImage> {
  const meta = await sharp(input).metadata();
  if (!meta.width || !meta.height) throw new Error("Image has no dimensions");
  const target = resizedSize(meta.width, meta.height);
  const { data, info } = await sharp(input)
    .resize(target.width, target.height, { fit: "fill" })
    .flatten({ background: "#ffffff" })
    .webp({ quality: 90 })
    .toBuffer({ resolveWithObject: true });
  return { bytes: data, mediaType: "image/webp", width: info.width, height: info.height };
}
