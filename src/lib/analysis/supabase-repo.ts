import "server-only";

import { serverEnv } from "@/lib/env/server";
import { supabaseStorage } from "@/lib/storage/supabase-storage";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { DESIGN_BUCKET } from "@/lib/uploads/constants";

import { createAnthropicAnalysisProvider } from "./providers/anthropic";
import { createMockAnalysisProvider } from "./providers/mock";
import type { AnalysisProvider } from "./providers/types";
import {
  ActiveAnalysisExistsError,
  createAnalysisService,
  type AnalysisRepository,
} from "./service";

/**
 * Service-role repository: design_analyses and usage_records are written only
 * by the server. Every query filters by the authorised user's id explicitly.
 */
export function supabaseAnalysisRepository(): AnalysisRepository {
  const db = () => createAdminClient();
  const fail = (op: string, message: string): never => {
    throw new Error(`${op}: ${message}`);
  };
  return {
    async getProject(userId, projectId) {
      const { data, error } = await db()
        .from("projects")
        .select("id, status, title, description")
        .eq("id", projectId)
        .eq("user_id", userId)
        .maybeSingle();
      if (error) fail("getProject", error.message);
      return data;
    },
    async getPrimaryAsset(userId, projectId) {
      const { data, error } = await db()
        .from("project_assets")
        .select("*")
        .eq("project_id", projectId)
        .eq("user_id", userId)
        .eq("kind", "primary")
        .maybeSingle();
      if (error) fail("getPrimaryAsset", error.message);
      return data;
    },
    async getAsset(userId, assetId) {
      const { data, error } = await db()
        .from("project_assets")
        .select("*")
        .eq("id", assetId)
        .eq("user_id", userId)
        .maybeSingle();
      if (error) fail("getAsset", error.message);
      return data;
    },
    async getSkillLevel(userId) {
      const { data, error } = await db()
        .from("profiles")
        .select("skill_level")
        .eq("id", userId)
        .maybeSingle();
      if (error) fail("getSkillLevel", error.message);
      return data?.skill_level ?? null;
    },
    async latestAnalysis(userId, projectId) {
      const { data, error } = await db()
        .from("design_analyses")
        .select("*")
        .eq("project_id", projectId)
        .eq("user_id", userId)
        .order("version", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) fail("latestAnalysis", error.message);
      return data;
    },
    async hasSucceededAnalysis(userId, projectId) {
      const { count, error } = await db()
        .from("design_analyses")
        .select("id", { count: "exact", head: true })
        .eq("project_id", projectId)
        .eq("user_id", userId)
        .eq("status", "succeeded");
      if (error) fail("hasSucceededAnalysis", error.message);
      return (count ?? 0) > 0;
    },
    async getAnalysis(analysisId) {
      const { data, error } = await db()
        .from("design_analyses")
        .select("*")
        .eq("id", analysisId)
        .maybeSingle();
      if (error) fail("getAnalysis", error.message);
      return data;
    },
    async claimAnalysis(analysisId, startedAt) {
      const { data, error } = await db()
        .from("design_analyses")
        .update({ status: "running", started_at: startedAt })
        .eq("id", analysisId)
        .eq("status", "queued")
        .select("*")
        .maybeSingle();
      if (error) fail("claimAnalysis", error.message);
      return data;
    },
    async countAnalysesSince(userId, projectId, sinceIso) {
      const { count, error } = await db()
        .from("design_analyses")
        .select("id", { count: "exact", head: true })
        .eq("project_id", projectId)
        .eq("user_id", userId)
        .gte("created_at", sinceIso);
      if (error) fail("countAnalysesSince", error.message);
      return count ?? 0;
    },
    async insertAnalysis(row) {
      const { data, error } = await db().from("design_analyses").insert(row).select("*").single();
      // 23505 = unique_violation: another job is active, or a concurrent insert took this version.
      if (error?.code === "23505") throw new ActiveAnalysisExistsError(error.message);
      if (error || !data) return fail("insertAnalysis", error?.message ?? "no row");
      return data;
    },
    async updateAnalysis(id, patch) {
      const { error } = await db()
        .from("design_analyses")
        .update({ ...patch, result: patch.result as Json | undefined })
        .eq("id", id);
      if (error) fail("updateAnalysis", error.message);
    },
    async setProjectStatus(userId, projectId, status) {
      const { error } = await db()
        .from("projects")
        .update({ status, last_activity_at: new Date().toISOString() })
        .eq("id", projectId)
        .eq("user_id", userId);
      if (error) fail("setProjectStatus", error.message);
    },
    async recordUsage(row) {
      const { error } = await db().from("usage_records").insert(row);
      if (error) fail("recordUsage", error.message);
    },
  };
}

/** Provider chosen by AI_PROVIDER. Mock output is always stored and shown as mock. */
export function analysisProviderFromEnv(): AnalysisProvider {
  const env = serverEnv();
  if (env.AI_PROVIDER === "anthropic" && env.ANTHROPIC_API_KEY) {
    return createAnthropicAnalysisProvider({
      apiKey: env.ANTHROPIC_API_KEY,
      model: env.AI_MODEL_REASONING,
    });
  }
  return createMockAnalysisProvider({ delayMs: env.NODE_ENV === "test" ? 0 : 2500 });
}

export function getAnalysisService() {
  return createAnalysisService({
    repo: supabaseAnalysisRepository(),
    storage: supabaseStorage(DESIGN_BUCKET),
    provider: analysisProviderFromEnv(),
  });
}
