import { z } from "zod";

const uuid = z.uuid();
const crop = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().finite().positive(),
  height: z.number().finite().positive(),
});

export const prepareUploadSchema = z.object({
  filename: z.string().min(1).max(255),
  size: z.number().int().positive(),
  contentType: z.string().max(100).default(""),
  replaceAssetId: uuid.optional(),
});

export const finaliseUploadSchema = z.object({
  uploadId: uuid,
  filename: z.string().min(1).max(255),
  kind: z.enum(["primary", "reference"]),
  replaceAssetId: uuid.optional(),
});

export const editAssetSchema = z
  .object({
    rotation: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).optional(),
    crop: crop.nullable().optional(),
    makePrimary: z.boolean().optional(),
  })
  .refine((v) => v.rotation !== undefined || v.crop !== undefined || v.makePrimary, {
    message: "Nothing to change",
  });
