import "server-only";

import { createHash } from "node:crypto";

import sharp from "sharp";

import {
  MAX_INPUT_PIXELS,
  MAX_UPLOAD_BYTES,
  MIN_CROP_EDGE,
  SOURCE_MAX_EDGE,
  THUMBNAIL_EDGE,
  WORKING_MAX_EDGE,
  type CropRect,
  type DetectedFormat,
  type Rotation,
} from "./constants";
import { detectFormat } from "./detect";
import { UploadError } from "./errors";
import { renderPdfFirstPage } from "./render-pdf";
import { sanitizeSvg } from "./sanitize-svg";

sharp.cache(false);

export type RasterFormat = "jpeg" | "png" | "webp";

export type NormalisedUpload = {
  detected: DetectedFormat;
  /** Full-resolution raster, auto-oriented, metadata stripped. */
  source: { bytes: Buffer; format: RasterFormat; width: number; height: number };
  /** Sanitised SVG text, for SVG uploads only. */
  sanitizedSvg?: string;
  sha256: string;
};

const sharpInput = (
  bytes: Buffer | Uint8Array,
  extra: NonNullable<Parameters<typeof sharp>[1]> = {},
) => sharp(bytes, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error", ...extra });

const unsupported = () =>
  new UploadError(
    "unsupported_type",
    "That file type isn’t supported. Upload a JPG, PNG, WEBP, SVG or PDF.",
    415,
  );

function wrapSharpError(error: unknown): never {
  if (error instanceof UploadError) throw error;
  const message = String((error as Error)?.message ?? "");
  if (/pixel limit/i.test(message)) {
    throw new UploadError(
      "too_many_pixels",
      "This image is too large to process. Resize it to under 8000 × 8000 pixels and try again.",
    );
  }
  throw new UploadError(
    "corrupt",
    "We couldn’t read this image. It may be damaged — try exporting it again.",
  );
}

/**
 * Validate and normalise an uploaded file into a safe raster "source".
 * The returned bytes contain no EXIF/GPS metadata.
 */
export async function normaliseUpload(input: Uint8Array): Promise<NormalisedUpload> {
  if (input.byteLength === 0) throw new UploadError("empty", "This file is empty.");
  if (input.byteLength > MAX_UPLOAD_BYTES) {
    throw new UploadError(
      "too_large",
      "This file is larger than 15 MB. Please upload a smaller version.",
      413,
    );
  }
  const detected = detectFormat(input);
  if (!detected) throw unsupported();

  const bytes = Buffer.from(input);
  const sha256 = createHash("sha256").update(bytes).digest("hex");

  try {
    if (detected === "jpeg" || detected === "png" || detected === "webp") {
      const pipeline = sharpInput(bytes)
        .rotate() // apply EXIF orientation, then metadata is dropped on output
        .resize({
          width: SOURCE_MAX_EDGE,
          height: SOURCE_MAX_EDGE,
          fit: "inside",
          withoutEnlargement: true,
        });
      const encoded =
        detected === "jpeg"
          ? pipeline.jpeg({ quality: 92, mozjpeg: true })
          : detected === "png"
            ? pipeline.png({ compressionLevel: 9 })
            : pipeline.webp({ quality: 92 });
      const { data, info } = await encoded.toBuffer({ resolveWithObject: true });
      return {
        detected,
        sha256,
        source: { bytes: data, format: detected, width: info.width, height: info.height },
      };
    }

    if (detected === "svg") {
      const sanitizedSvg = sanitizeSvg(bytes);
      const svgBytes = Buffer.from(sanitizedSvg);
      const meta = await sharpInput(svgBytes).metadata();
      const longest = Math.max(meta.width ?? 0, meta.height ?? 0) || 512;
      // Render crisp line art at ~2048px on the longest edge.
      const density = Math.min(4800, Math.max(36, (72 * WORKING_MAX_EDGE) / longest));
      const { data, info } = await sharpInput(svgBytes, { density })
        .resize({
          width: SOURCE_MAX_EDGE,
          height: SOURCE_MAX_EDGE,
          fit: "inside",
          withoutEnlargement: true,
        })
        .png()
        .toBuffer({ resolveWithObject: true });
      return {
        detected,
        sha256,
        sanitizedSvg,
        source: { bytes: data, format: "png", width: info.width, height: info.height },
      };
    }

    // PDF: first page only.
    const png = await renderPdfFirstPage(bytes);
    const { data, info } = await sharpInput(png)
      .resize({
        width: SOURCE_MAX_EDGE,
        height: SOURCE_MAX_EDGE,
        fit: "inside",
        withoutEnlargement: true,
      })
      .png({ compressionLevel: 9 })
      .toBuffer({ resolveWithObject: true });
    return {
      detected,
      sha256,
      source: { bytes: data, format: "png", width: info.width, height: info.height },
    };
  } catch (error) {
    wrapSharpError(error);
  }
}

export function rotatedSize(width: number, height: number, rotation: Rotation) {
  return rotation === 90 || rotation === 270 ? { width: height, height: width } : { width, height };
}

/**
 * Clamp a crop rectangle (in rotated-image pixels) to the image bounds.
 * Returns null for "no crop" (covers the whole image).
 */
export function normaliseCrop(
  crop: CropRect | null | undefined,
  size: { width: number; height: number },
): CropRect | null {
  if (!crop) return null;
  const values = [crop.x, crop.y, crop.width, crop.height];
  if (values.some((v) => !Number.isFinite(v))) {
    throw new UploadError("invalid_crop", "That crop area isn’t valid. Please try again.", 400);
  }
  const x = Math.max(0, Math.min(Math.round(crop.x), size.width - 1));
  const y = Math.max(0, Math.min(Math.round(crop.y), size.height - 1));
  const width = Math.min(Math.round(crop.width), size.width - x);
  const height = Math.min(Math.round(crop.height), size.height - y);
  if (width < MIN_CROP_EDGE || height < MIN_CROP_EDGE) {
    throw new UploadError(
      "invalid_crop",
      "That crop area is too small. Select a larger part of the image.",
      400,
    );
  }
  if (x === 0 && y === 0 && width === size.width && height === size.height) return null;
  return { x, y, width, height };
}

export type Derivatives = {
  working: { bytes: Buffer; width: number; height: number };
  thumbnail: Buffer;
  crop: CropRect | null;
};

/** Apply rotation + crop to the source and produce display/analysis derivatives. */
export async function createDerivatives(
  source: Buffer,
  options: { rotation?: Rotation; crop?: CropRect | null } = {},
): Promise<Derivatives> {
  const rotation = options.rotation ?? 0;
  try {
    const meta = await sharpInput(source).metadata();
    const size = rotatedSize(meta.width ?? 0, meta.height ?? 0, rotation);
    const crop = normaliseCrop(options.crop, size);

    // Materialise rotation first so extract() uses rotated coordinates.
    let image = sharpInput(source).rotate(rotation);
    if (crop) {
      image = sharpInput(await image.toBuffer()).extract({
        left: crop.x,
        top: crop.y,
        width: crop.width,
        height: crop.height,
      });
    }
    const transformed = await image.toBuffer();

    const working = await sharpInput(transformed)
      .resize({
        width: WORKING_MAX_EDGE,
        height: WORKING_MAX_EDGE,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 92 })
      .toBuffer({ resolveWithObject: true });
    const thumbnail = await sharpInput(transformed)
      .resize({
        width: THUMBNAIL_EDGE,
        height: THUMBNAIL_EDGE,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 80 })
      .toBuffer();

    return {
      working: { bytes: working.data, width: working.info.width, height: working.info.height },
      thumbnail,
      crop,
    };
  } catch (error) {
    wrapSharpError(error);
  }
}
