import type { AssetRepository } from "@/lib/projects/asset-service";
import type { ObjectStorage } from "@/lib/storage/object-storage";
import type { ProjectAssetRow, ProjectStatus } from "@/lib/supabase/database.types";

/** In-memory stand-ins for Supabase used by asset service tests. */
export function memoryDeps() {
  const files = new Map<string, Uint8Array>();
  const projects = new Map<string, { id: string; user_id: string; status: ProjectStatus }>();
  let assets: ProjectAssetRow[] = [];

  const storage: ObjectStorage = {
    async createSignedUploadUrl(path) {
      return { signedUrl: `https://storage.test/upload/${path}?token=t`, token: "t", path };
    },
    async download(path) {
      return files.get(path) ?? null;
    },
    async upload(path, bytes) {
      files.set(path, bytes);
    },
    async remove(paths) {
      paths.forEach((p) => files.delete(p));
    },
    async list(prefix) {
      return [...files.keys()].filter((k) => k.startsWith(`${prefix}/`));
    },
    async signedUrls(paths) {
      return Object.fromEntries(paths.map((p) => [p, `https://storage.test/sign/${p}`]));
    },
  };

  const repo: AssetRepository = {
    async getProject(userId, projectId) {
      const p = projects.get(projectId);
      return p && p.user_id === userId ? { id: p.id, status: p.status } : null;
    },
    async listAssets(userId, projectId) {
      return assets.filter((a) => a.user_id === userId && a.project_id === projectId);
    },
    async insertAsset(row) {
      if (
        row.kind === "primary" &&
        assets.some((a) => a.project_id === row.project_id && a.kind === "primary")
      ) {
        throw new Error("unique violation: one primary per project");
      }
      const full = {
        ...row,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      assets.push(full);
      return full;
    },
    async updateAsset(userId, assetId, patch) {
      const a = assets.find((x) => x.id === assetId && x.user_id === userId);
      if (!a) throw new Error("not found");
      if (
        patch.kind === "primary" &&
        assets.some((x) => x.project_id === a.project_id && x.kind === "primary" && x.id !== a.id)
      ) {
        throw new Error("unique violation: one primary per project");
      }
      Object.assign(a, patch);
      return a;
    },
    async deleteAsset(userId, assetId) {
      assets = assets.filter((a) => !(a.id === assetId && a.user_id === userId));
    },
    async setProjectStatus(userId, projectId, status) {
      const p = projects.get(projectId);
      if (p && p.user_id === userId) p.status = status;
    },
  };

  return {
    files,
    projects,
    get assets() {
      return assets;
    },
    storage,
    repo,
  };
}
