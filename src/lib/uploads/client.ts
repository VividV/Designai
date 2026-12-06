"use client";

import type { AssetDTO } from "@/lib/projects/types";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

import { ACCEPTED_EXTENSIONS, FORMAT_INFO, MAX_UPLOAD_BYTES } from "./constants";

export type UploadPhase = "uploading" | "processing";

export class ClientUploadError extends Error {}

const MIME_BY_EXT: Record<string, string> = Object.fromEntries(
  Object.values(FORMAT_INFO).flatMap((f) => f.extensions.map((ext) => [ext, f.mime])),
);

/** Quick checks before uploading. The server re-validates everything from the file bytes. */
export function precheckFile(file: File): string | null {
  const ext = /\.[a-z0-9]+$/i.exec(file.name)?.[0]?.toLowerCase() ?? "";
  if (!ACCEPTED_EXTENSIONS.includes(ext)) {
    return `“${file.name}” isn’t a supported file. Upload a JPG, PNG, WEBP, SVG or PDF.`;
  }
  if (file.size === 0) return `“${file.name}” is empty.`;
  if (file.size > MAX_UPLOAD_BYTES) return `“${file.name}” is larger than 15 MB.`;
  return null;
}

async function api<T>(url: string, init: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: { "Content-Type": "application/json", ...init.headers },
    });
  } catch {
    throw new ClientUploadError("You appear to be offline. Check your connection and try again.");
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ClientUploadError(body?.error?.message ?? "Something went wrong. Please try again.");
  }
  return body as T;
}

/** PUT the file to the signed storage URL, reporting progress (0–1). */
function putToStorage(signedUrl: string, file: File, onProgress: (p: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const ext = /\.[a-z0-9]+$/i.exec(file.name)?.[0]?.toLowerCase() ?? "";
    const blob = file.type
      ? file
      : new Blob([file], { type: MIME_BY_EXT[ext] ?? "application/octet-stream" });
    const form = new FormData();
    form.append("cacheControl", "3600");
    form.append("", blob, file.name);

    const xhr = new XMLHttpRequest();
    xhr.open("PUT", signedUrl);
    xhr.setRequestHeader("x-upsert", "false");
    // The public anon key identifies the project to Supabase's API gateway; the
    // signed URL's token is what authorises this single upload.
    const anonKey = getSupabasePublicConfig()?.anonKey;
    if (anonKey) xhr.setRequestHeader("apikey", anonKey);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new ClientUploadError("The upload was interrupted. Please try again."));
    xhr.onerror = () =>
      reject(new ClientUploadError("The upload failed. Check your connection and try again."));
    xhr.send(form);
  });
}

/** Full upload flow: request URL → send file → server validates and processes. */
export async function uploadAsset(options: {
  projectId: string;
  file: File;
  kind: "primary" | "reference";
  replaceAssetId?: string;
  onProgress?: (phase: UploadPhase, progress: number) => void;
}): Promise<AssetDTO> {
  const { projectId, file, kind, replaceAssetId, onProgress = () => {} } = options;
  const problem = precheckFile(file);
  if (problem) throw new ClientUploadError(problem);

  const base = `/api/projects/${projectId}`;
  const { uploadId, signedUrl } = await api<{ uploadId: string; signedUrl: string }>(
    `${base}/uploads`,
    {
      method: "POST",
      body: JSON.stringify({
        filename: file.name,
        size: file.size,
        contentType: file.type,
        replaceAssetId,
      }),
    },
  );
  onProgress("uploading", 0);
  await putToStorage(signedUrl, file, (p) => onProgress("uploading", p));
  onProgress("processing", 1);
  const { asset } = await api<{ asset: AssetDTO }>(`${base}/assets`, {
    method: "POST",
    body: JSON.stringify({ uploadId, filename: file.name, kind, replaceAssetId }),
  });
  return asset;
}

export function editAsset(
  projectId: string,
  assetId: string,
  body: {
    rotation?: number;
    crop?: { x: number; y: number; width: number; height: number } | null;
    makePrimary?: boolean;
  },
) {
  return api<{ asset: AssetDTO }>(`/api/projects/${projectId}/assets/${assetId}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function deleteAsset(projectId: string, assetId: string) {
  return api<void>(`/api/projects/${projectId}/assets/${assetId}`, { method: "DELETE" });
}
