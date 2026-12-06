/** Minimal object-storage interface so upload logic is testable without Supabase. */
export interface ObjectStorage {
  createSignedUploadUrl(path: string): Promise<{ signedUrl: string; token: string; path: string }>;
  download(path: string): Promise<Uint8Array | null>;
  upload(path: string, bytes: Uint8Array, contentType: string): Promise<void>;
  remove(paths: string[]): Promise<void>;
  /** All object paths under a folder prefix (recursive). */
  list(prefix: string): Promise<string[]>;
  signedUrls(paths: string[], expiresInSeconds: number): Promise<Record<string, string>>;
}

/** Storage layout for reference images. The first segment must be the user id (RLS). */
export const assetPaths = (userId: string, projectId: string, assetId: string) => {
  const base = `${userId}/${projectId}/${assetId}`;
  return {
    folder: base,
    source: (ext: string) => `${base}/source.${ext}`,
    originalSvg: `${base}/original.svg`,
    working: `${base}/working.webp`,
    thumbnail: `${base}/thumb.webp`,
  };
};

export const incomingPath = (userId: string, projectId: string, uploadId: string) =>
  `${userId}/${projectId}/incoming/${uploadId}`;

export const projectFolder = (userId: string, projectId: string) => `${userId}/${projectId}`;
