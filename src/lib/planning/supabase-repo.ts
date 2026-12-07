import "server-only";

import { supabaseAnalysisRepository } from "@/lib/analysis/supabase-repo";
import { serverEnv } from "@/lib/env/server";
import { supabaseStorage } from "@/lib/storage/supabase-storage";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { DESIGN_BUCKET } from "@/lib/uploads/constants";

import { createAnthropicPlanProvider } from "./providers/anthropic";
import { createMockPlanProvider } from "./providers/mock";
import type { PlanProvider } from "./providers/types";
import { ActivePlanExistsError, createPlanningService, type PlanningRepository } from "./service";

/**
 * Service-role repository: plans, confirmations and usage are written only by
 * the server. Every query filters by the authorised user's id explicitly.
 */
export function supabasePlanningRepository(): PlanningRepository {
  const analyses = supabaseAnalysisRepository();
  const db = () => createAdminClient();
  const fail = (op: string, message: string): never => {
    throw new Error(`${op}: ${message}`);
  };
  return {
    getProject: analyses.getProject,
    getPrimaryAsset: analyses.getPrimaryAsset,
    latestAnalysis: analyses.latestAnalysis,
    getAnalysis: analyses.getAnalysis,
    setProjectStatus: analyses.setProjectStatus,
    recordUsage: analyses.recordUsage,
    async getLearner(userId) {
      const { data, error } = await db()
        .from("profiles")
        .select("skill_level, operating_system, illustrator_version")
        .eq("id", userId)
        .maybeSingle();
      if (error) fail("getLearner", error.message);
      return {
        skillLevel: data?.skill_level ?? null,
        os: data?.operating_system ?? null,
        illustratorVersion: data?.illustrator_version ?? null,
      };
    },
    async saveReview(analysisId, patch) {
      const { error } = await db()
        .from("design_analyses")
        .update({ ...patch, user_corrections: patch.user_corrections as Json | null })
        .eq("id", analysisId);
      if (error) fail("saveReview", error.message);
    },
    async latestPlan(userId, projectId) {
      const { data, error } = await db()
        .from("construction_plans")
        .select("*")
        .eq("project_id", projectId)
        .eq("user_id", userId)
        .order("version", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) fail("latestPlan", error.message);
      return data;
    },
    async hasSucceededPlan(userId, projectId) {
      const { count, error } = await db()
        .from("construction_plans")
        .select("id", { count: "exact", head: true })
        .eq("project_id", projectId)
        .eq("user_id", userId)
        .eq("status", "succeeded");
      if (error) fail("hasSucceededPlan", error.message);
      return (count ?? 0) > 0;
    },
    async claimPlan(planId, startedAt) {
      const { data, error } = await db()
        .from("construction_plans")
        .update({ status: "running", started_at: startedAt })
        .eq("id", planId)
        .eq("status", "queued")
        .select("*")
        .maybeSingle();
      if (error) fail("claimPlan", error.message);
      return data;
    },
    async countPlansSince(userId, projectId, sinceIso) {
      const { count, error } = await db()
        .from("construction_plans")
        .select("id", { count: "exact", head: true })
        .eq("project_id", projectId)
        .eq("user_id", userId)
        .gte("created_at", sinceIso);
      if (error) fail("countPlansSince", error.message);
      return count ?? 0;
    },
    async insertPlan(row) {
      const { data, error } = await db()
        .from("construction_plans")
        .insert(row)
        .select("*")
        .single();
      // 23505 = unique_violation: another plan is active, or a concurrent insert took this version.
      if (error?.code === "23505") throw new ActivePlanExistsError(error.message);
      if (error || !data) return fail("insertPlan", error?.message ?? "no row");
      return data;
    },
    async updatePlan(id, patch) {
      const { error } = await db()
        .from("construction_plans")
        .update({ ...patch, result: patch.result as Json | undefined })
        .eq("id", id);
      if (error) fail("updatePlan", error.message);
    },
  };
}

/** Provider chosen by AI_PROVIDER. Mock plans are always stored and shown as mock. */
export function planProviderFromEnv(): PlanProvider {
  const env = serverEnv();
  if (env.AI_PROVIDER === "anthropic" && env.ANTHROPIC_API_KEY) {
    return createAnthropicPlanProvider({
      apiKey: env.ANTHROPIC_API_KEY,
      model: env.AI_MODEL_REASONING,
    });
  }
  return createMockPlanProvider({ delayMs: env.NODE_ENV === "test" ? 0 : 2000 });
}

export function getPlanningService() {
  return createPlanningService({
    repo: supabasePlanningRepository(),
    storage: supabaseStorage(DESIGN_BUCKET),
    provider: planProviderFromEnv(),
  });
}
