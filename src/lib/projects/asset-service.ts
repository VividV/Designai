import { randomUUID } from "node:crypto";

import type { ObjectStorage } from "@/lib/storage/object-storage";
import { assetPaths, incomingPath } from "@/lib/storage/object-storage";
import type { AssetKind, ProjectAssetRow, ProjectStatus } from "@/lib/supabase/database.types";
import {
  ACCEPTED_EXTENSIONS,
  ACCEPTED_MIME_TYPES,
  MAX_REFERENCES_PER_PROJECT,
  MAX_UPLOAD_BYTES,
  type CropRect,
  type Rotation,
} from "@/lib/uploads/constants";
import { UploadError } from "@/lib/uploads/errors";
import { createDerivatives, normaliseUpload, type RasterFormat } from "@/lib/uploads/process";

import type { AssetDTO } from "./types";

export const MAX_ASSETS_PER_PROJECT = 1 + MAX_REFERENCES_PER_PROJECT;
export const SIGNED_URL_TTL_SECONDS = 60 * 60;

/** Data access needed by the asset service (implemented with Supabase in production). */
export interface AssetRepository {
  getProject(
    userId: string,
    projectId: string,
  ): Promise<{ id: string; status: ProjectStatus } | null>;
  listAssets(userId: string, projectId: string): Promise<ProjectAssetRow[]>;
  insertAsset(row: Omit<ProjectAssetRow, "created_at" | "updated_at">): Promise<ProjectAssetRow>;
  updateAsset(
    userId: string,
    assetId: string,
    patch: Partial<ProjectAssetRow>,
  ): Promise<ProjectAssetRow>;
  deleteAsset(userId: string, assetId: string): Promise<void>;
  setProjectStatus(userId: string, projectId: string, status: ProjectStatus): Promise<void>;
}

export class NotFoundError extends Error {
  constructor(message = "Not found") {
    super(message);
    this.name = "NotFoundError";
  }
}

const RASTER_MIME: Record<RasterFormat, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};
const RASTER_EXT: Record<RasterFormat, string> = { jpeg: "jpg", png: "png", webp: "webp" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function extensionOf(filename: string) {
  const match = /\.[a-z0-9]+$/i.exec(filename.trim());
  return match ? match[0].toLowerCase() : "";
}

/** Strip path components and control characters from a display filename. */
export function cleanFilename(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  return base.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 255) || "upload";
}

export function createAssetService(deps: { repo: AssetRepository; storage: ObjectStorage }) {
  const { repo, storage } = deps;

  async function requireProject(userId: string, projectId: string) {
    const project = UUID.test(projectId) ? await repo.getProject(userId, projectId) : null;
    if (!project) throw new NotFoundError("Project not found");
    return project;
  }

  /** Images can't change while the analysis is reading them. */
  async function requireEditableProject(userId: string, projectId: string) {
    const project = await requireProject(userId, projectId);
    if (project.status === "analysing" || project.status === "generating") {
      throw new UploadError(
        "busy",
        project.status === "analysing"
          ? "Your design is being analysed. Please wait for it to finish before changing images."
          : "Your build plan or tutorial is being made. Please wait for it to finish before changing images.",
        409,
      );
    }
    return project;
  }

  /** Keep project status in step with whether a primary reference exists. */
  async function syncStatus(userId: string, projectId: string, status: ProjectStatus) {
    const assets = await repo.listAssets(userId, projectId);
    const hasPrimary = assets.some((a) => a.kind === "primary");
    if (hasPrimary && status === "draft")
      await repo.setProjectStatus(userId, projectId, "uploaded");
    if (!hasPrimary && status === "uploaded")
      await repo.setProjectStatus(userId, projectId, "draft");
  }

  function pathsOf(asset: ProjectAssetRow) {
    return [
      asset.storage_path,
      asset.original_path,
      asset.working_path,
      asset.thumbnail_path,
    ].filter((p): p is string => Boolean(p));
  }

  return {
    /** Step 1: validate intent and issue a one-time signed upload URL for the raw file. */
    async prepareUpload(input: {
      userId: string;
      projectId: string;
      filename: string;
      size: number;
      contentType: string;
      replaceAssetId?: string;
    }) {
      await requireEditableProject(input.userId, input.projectId);
      if (!Number.isFinite(input.size) || input.size <= 0)
        throw new UploadError("empty", "This file is empty.");
      if (input.size > MAX_UPLOAD_BYTES) {
        throw new UploadError(
          "too_large",
          "This file is larger than 15 MB. Please upload a smaller version.",
          413,
        );
      }
      const ext = extensionOf(input.filename);
      if (!ACCEPTED_EXTENSIONS.includes(ext) && !ACCEPTED_MIME_TYPES.includes(input.contentType)) {
        throw new UploadError(
          "unsupported_type",
          "That file type isn’t supported. Upload a JPG, PNG, WEBP, SVG or PDF.",
          415,
        );
      }
      const assets = await repo.listAssets(input.userId, input.projectId);
      if (!input.replaceAssetId && assets.length >= MAX_ASSETS_PER_PROJECT) {
        throw new UploadError(
          "limit_reached",
          `A project can have up to ${MAX_ASSETS_PER_PROJECT} images. Remove one to add another.`,
          409,
        );
      }
      const uploadId = randomUUID();
      const signed = await storage.createSignedUploadUrl(
        incomingPath(input.userId, input.projectId, uploadId),
      );
      return { uploadId, signedUrl: signed.signedUrl, token: signed.token };
    },

    /** Step 2: validate the uploaded bytes, sanitise, derive previews and record the asset. */
    async finaliseUpload(input: {
      userId: string;
      projectId: string;
      uploadId: string;
      filename: string;
      kind: AssetKind;
      replaceAssetId?: string;
    }): Promise<ProjectAssetRow> {
      const project = await requireEditableProject(input.userId, input.projectId);
      if (!UUID.test(input.uploadId)) throw new NotFoundError("Upload not found");
      const incoming = incomingPath(input.userId, input.projectId, input.uploadId);

      try {
        const raw = await storage.download(incoming);
        if (!raw)
          throw new NotFoundError("Upload not found — it may have expired. Please try again.");

        const existing = await repo.listAssets(input.userId, input.projectId);
        const replacing = input.replaceAssetId
          ? existing.find((a) => a.id === input.replaceAssetId)
          : undefined;
        if (input.replaceAssetId && !replacing)
          throw new NotFoundError("Image to replace not found");
        if (!replacing && existing.length >= MAX_ASSETS_PER_PROJECT) {
          throw new UploadError(
            "limit_reached",
            `A project can have up to ${MAX_ASSETS_PER_PROJECT} images.`,
            409,
          );
        }

        const normalised = await normaliseUpload(raw);
        const derived = await createDerivatives(normalised.source.bytes);

        const assetId = randomUUID();
        const paths = assetPaths(input.userId, input.projectId, assetId);
        const sourcePath = paths.source(RASTER_EXT[normalised.source.format]);
        await storage.upload(
          sourcePath,
          normalised.source.bytes,
          RASTER_MIME[normalised.source.format],
        );
        if (normalised.sanitizedSvg) {
          await storage.upload(
            paths.originalSvg,
            Buffer.from(normalised.sanitizedSvg),
            "image/svg+xml",
          );
        }
        await storage.upload(paths.working, derived.working.bytes, "image/webp");
        await storage.upload(paths.thumbnail, derived.thumbnail, "image/webp");

        let kind: AssetKind = replacing?.kind ?? input.kind;
        if (
          kind === "reference" &&
          !existing.some((a) => a.kind === "primary" && a.id !== replacing?.id)
        ) {
          kind = "primary"; // the first image always becomes the main reference
        }
        const currentPrimary = existing.find((a) => a.kind === "primary");

        // Replacing: remove the old asset first so its slot (and primary index) is free.
        if (replacing) {
          await repo.deleteAsset(input.userId, replacing.id);
          await storage.remove(pathsOf(replacing));
        } else if (kind === "primary" && currentPrimary) {
          await repo.updateAsset(input.userId, currentPrimary.id, { kind: "reference" });
        }

        const position =
          replacing?.position ?? existing.reduce((max, a) => Math.max(max, a.position + 1), 0);
        const row = await repo.insertAsset({
          id: assetId,
          project_id: input.projectId,
          user_id: input.userId,
          kind,
          position,
          storage_path: sourcePath,
          original_path: normalised.sanitizedSvg ? paths.originalSvg : null,
          working_path: paths.working,
          thumbnail_path: paths.thumbnail,
          original_filename: cleanFilename(input.filename),
          mime_type: RASTER_MIME[normalised.source.format],
          source_format: normalised.detected,
          byte_size: raw.byteLength,
          width: derived.working.width,
          height: derived.working.height,
          sha256: normalised.sha256,
          rotation: 0,
          crop: null,
        });
        await syncStatus(input.userId, input.projectId, project.status);
        return row;
      } finally {
        // The raw upload is never kept, whether processing succeeded or not.
        await storage.remove([incoming]).catch(() => undefined);
      }
    },

    /** Re-derive previews with a new crop/rotation, or promote to the primary reference. */
    async editAsset(input: {
      userId: string;
      projectId: string;
      assetId: string;
      rotation?: Rotation;
      crop?: CropRect | null;
      makePrimary?: boolean;
    }): Promise<ProjectAssetRow> {
      await requireEditableProject(input.userId, input.projectId);
      const assets = await repo.listAssets(input.userId, input.projectId);
      const asset = assets.find((a) => a.id === input.assetId);
      if (!asset) throw new NotFoundError("Image not found");

      let updated = asset;
      if (input.rotation !== undefined || input.crop !== undefined) {
        const source = await storage.download(asset.storage_path);
        if (!source)
          throw new NotFoundError("The original image is missing. Please upload it again.");
        const rotation = input.rotation ?? (asset.rotation as Rotation);
        const derived = await createDerivatives(Buffer.from(source), {
          rotation,
          crop: input.crop === undefined ? (asset.crop as CropRect | null) : input.crop,
        });
        const paths = assetPaths(input.userId, input.projectId, asset.id);
        await storage.upload(paths.working, derived.working.bytes, "image/webp");
        await storage.upload(paths.thumbnail, derived.thumbnail, "image/webp");
        updated = await repo.updateAsset(input.userId, asset.id, {
          rotation,
          crop: derived.crop,
          width: derived.working.width,
          height: derived.working.height,
          working_path: paths.working,
          thumbnail_path: paths.thumbnail,
        });
      }

      if (input.makePrimary && asset.kind !== "primary") {
        const current = assets.find((a) => a.kind === "primary");
        if (current) await repo.updateAsset(input.userId, current.id, { kind: "reference" });
        updated = await repo.updateAsset(input.userId, asset.id, { kind: "primary" });
      }
      return updated;
    },

    async deleteAsset(input: { userId: string; projectId: string; assetId: string }) {
      const project = await requireEditableProject(input.userId, input.projectId);
      const assets = await repo.listAssets(input.userId, input.projectId);
      const asset = assets.find((a) => a.id === input.assetId);
      if (!asset) throw new NotFoundError("Image not found");
      await repo.deleteAsset(input.userId, asset.id);
      await storage.remove(pathsOf(asset));
      // Promote the next reference so the project keeps a main image when possible.
      if (asset.kind === "primary") {
        const next = assets
          .filter((a) => a.id !== asset.id)
          .sort((a, b) => a.position - b.position)[0];
        if (next) await repo.updateAsset(input.userId, next.id, { kind: "primary" });
      }
      await syncStatus(input.userId, input.projectId, project.status);
    },

    /** Convert rows to browser-safe DTOs with short-lived signed URLs. */
    async toDTOs(rows: ProjectAssetRow[]): Promise<AssetDTO[]> {
      const urls = await storage.signedUrls(
        rows.flatMap((r) =>
          [r.thumbnail_path, r.working_path, r.storage_path].filter((p): p is string => Boolean(p)),
        ),
        SIGNED_URL_TTL_SECONDS,
      );
      return [...rows]
        .sort((a, b) =>
          a.kind === b.kind ? a.position - b.position : a.kind === "primary" ? -1 : 1,
        )
        .map((r) => ({
          id: r.id,
          kind: r.kind,
          position: r.position,
          originalFilename: r.original_filename,
          sourceFormat: r.source_format,
          width: r.width,
          height: r.height,
          rotation: r.rotation as Rotation,
          crop: (r.crop as CropRect | null) ?? null,
          thumbnailUrl: (r.thumbnail_path && urls[r.thumbnail_path]) || null,
          workingUrl: (r.working_path && urls[r.working_path]) || null,
          sourceUrl: urls[r.storage_path] ?? null,
        }));
    },
  };
}

export type AssetService = ReturnType<typeof createAssetService>;
