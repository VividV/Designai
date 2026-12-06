import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { ProjectAssetRow } from "@/lib/supabase/database.types";
import { supabaseStorage } from "@/lib/storage/supabase-storage";
import { DESIGN_BUCKET } from "@/lib/uploads/constants";

import { createAssetService, type AssetRepository } from "./asset-service";

/**
 * Service-role repository. Every query filters by the authorised user's id
 * explicitly, because the service role bypasses Row Level Security.
 */
export function supabaseAssetRepository(): AssetRepository {
  const db = () => createAdminClient();
  return {
    async getProject(userId, projectId) {
      const { data, error } = await db()
        .from("projects")
        .select("id, status")
        .eq("id", projectId)
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw new Error(`getProject: ${error.message}`);
      return data;
    },
    async listAssets(userId, projectId) {
      const { data, error } = await db()
        .from("project_assets")
        .select("*")
        .eq("project_id", projectId)
        .eq("user_id", userId)
        .order("position");
      if (error) throw new Error(`listAssets: ${error.message}`);
      return data ?? [];
    },
    async insertAsset(row) {
      const { data, error } = await db().from("project_assets").insert(row).select("*").single();
      if (error || !data) throw new Error(`insertAsset: ${error?.message}`);
      return data;
    },
    async updateAsset(userId, assetId, patch: Partial<ProjectAssetRow>) {
      const { data, error } = await db()
        .from("project_assets")
        .update(patch)
        .eq("id", assetId)
        .eq("user_id", userId)
        .select("*")
        .single();
      if (error || !data) throw new Error(`updateAsset: ${error?.message}`);
      return data;
    },
    async deleteAsset(userId, assetId) {
      const { error } = await db()
        .from("project_assets")
        .delete()
        .eq("id", assetId)
        .eq("user_id", userId);
      if (error) throw new Error(`deleteAsset: ${error.message}`);
    },
    async setProjectStatus(userId, projectId, status) {
      const { error } = await db()
        .from("projects")
        .update({ status, last_activity_at: new Date().toISOString() })
        .eq("id", projectId)
        .eq("user_id", userId);
      if (error) throw new Error(`setProjectStatus: ${error.message}`);
    },
  };
}

export function getAssetService() {
  return createAssetService({
    repo: supabaseAssetRepository(),
    storage: supabaseStorage(DESIGN_BUCKET),
  });
}
