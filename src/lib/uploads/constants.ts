export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
/** Primary reference + additional references per project. */
export const MAX_REFERENCES_PER_PROJECT = 4;
/** Refuse decompression bombs: max decoded pixels for any input. */
export const MAX_INPUT_PIXELS = 60_000_000;
export const SOURCE_MAX_EDGE = 4096;
export const WORKING_MAX_EDGE = 2048;
export const THUMBNAIL_EDGE = 480;
export const MIN_CROP_EDGE = 16;
export const PDF_RENDER_MAX_EDGE = 3000;

export const DESIGN_BUCKET = "design-uploads";

export type DetectedFormat = "jpeg" | "png" | "webp" | "svg" | "pdf";

export const FORMAT_INFO: Record<
  DetectedFormat,
  { label: string; mime: string; extensions: string[] }
> = {
  jpeg: { label: "JPG", mime: "image/jpeg", extensions: [".jpg", ".jpeg"] },
  png: { label: "PNG", mime: "image/png", extensions: [".png"] },
  webp: { label: "WEBP", mime: "image/webp", extensions: [".webp"] },
  svg: { label: "SVG", mime: "image/svg+xml", extensions: [".svg"] },
  pdf: { label: "PDF", mime: "application/pdf", extensions: [".pdf"] },
};

export const ACCEPTED_MIME_TYPES = Object.values(FORMAT_INFO).map((f) => f.mime);
export const ACCEPTED_EXTENSIONS = Object.values(FORMAT_INFO).flatMap((f) => f.extensions);
/** Value for <input accept>. */
export const ACCEPT_ATTRIBUTE = [...ACCEPTED_MIME_TYPES, ...ACCEPTED_EXTENSIONS].join(",");

export type Rotation = 0 | 90 | 180 | 270;
export type CropRect = { x: number; y: number; width: number; height: number };
