import "server-only";

import { supabaseAnalysisRepository } from "@/lib/analysis/supabase-repo";
import { serverEnv } from "@/lib/env/server";
import { getPlanningService, supabasePlanningRepository } from "@/lib/planning/supabase-repo";
import { supabaseStorage } from "@/lib/storage/supabase-storage";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { DESIGN_BUCKET } from "@/lib/uploads/constants";

import { createAnthropicTutorialProvider } from "./providers/anthropic";
import { createMockTutorialProvider } from "./providers/mock";
import type { TutorialProvider } from "./providers/types";
import {
  ActiveTutorialExistsError,
  createTutorialService,
  type TutorialRepository,
} from "./service";

/**
 * Service-role repository: tutorials and their steps are written only by the
 * server. Every query filters by the authorised user's id explicitly.
 */
export function supabaseTutorialRepository(): TutorialRepository {
  const analyses = supabaseAnalysisRepository();
  const plans = supabasePlanningRepository();
  const db = () => createAdminClient();
  const fail = (op: string, message: string): never => {
    throw new Error(`${op}: ${message}`);
  };
  return {
    getProject: analyses.getProject,
    getPrimaryAsset: analyses.getPrimaryAsset,
    getAnalysis: analyses.getAnalysis,
    setProjectStatus: analyses.setProjectStatus,
    recordUsage: analyses.recordUsage,
    getLearner: plans.getLearner,
    async getPlan(planId) {
      const { data, error } = await db()
        .from("construction_plans")
        .select("*")
        .eq("id", planId)
        .maybeSingle();
      if (error) fail("getPlan", error.message);
      return data;
    },
    async latestTutorial(userId, projectId) {
      const { data, error } = await db()
        .from("tutorials")
        .select("*")
        .eq("project_id", projectId)
        .eq("user_id", userId)
        .order("version", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) fail("latestTutorial", error.message);
      return data;
    },
    async getSteps(tutorialId) {
      const { data, error } = await db()
        .from("tutorial_steps")
        .select("*")
        .eq("tutorial_id", tutorialId)
        .order("step_number", { ascending: true });
      if (error) fail("getSteps", error.message);
      return data ?? [];
    },
    async hasSucceededTutorial(userId, projectId) {
      const { count, error } = await db()
        .from("tutorials")
        .select("id", { count: "exact", head: true })
        .eq("project_id", projectId)
        .eq("user_id", userId)
        .eq("status", "succeeded");
      if (error) fail("hasSucceededTutorial", error.message);
      return (count ?? 0) > 0;
    },
    async claimTutorial(tutorialId, startedAt) {
      const { data, error } = await db()
        .from("tutorials")
        .update({ status: "running", started_at: startedAt })
        .eq("id", tutorialId)
        .eq("status", "queued")
        .select("*")
        .maybeSingle();
      if (error) fail("claimTutorial", error.message);
      return data;
    },
    async countTutorialsSince(userId, projectId, sinceIso) {
      const { count, error } = await db()
        .from("tutorials")
        .select("id", { count: "exact", head: true })
        .eq("project_id", projectId)
        .eq("user_id", userId)
        .gte("created_at", sinceIso);
      if (error) fail("countTutorialsSince", error.message);
      return count ?? 0;
    },
    async insertTutorial(row) {
      const { data, error } = await db().from("tutorials").insert(row).select("*").single();
      // 23505 = unique_violation: another tutorial is active, or a concurrent insert took this version.
      if (error?.code === "23505") throw new ActiveTutorialExistsError(error.message);
      if (error || !data) return fail("insertTutorial", error?.message ?? "no row");
      return data;
    },
    async updateTutorial(id, patch) {
      const { error } = await db().from("tutorials").update(patch).eq("id", id);
      if (error) fail("updateTutorial", error.message);
    },
    async completeTutorial(id, tutorial, model) {
      const { error } = await db().rpc("complete_tutorial", {
        p_tutorial_id: id,
        p_tutorial: {
          title: tutorial.title,
          summary: tutorial.summary,
          difficulty: tutorial.difficulty,
          estimated_minutes: tutorial.estimatedMinutes,
          overview: tutorial.overview,
          model,
        } as unknown as Json,
        p_steps: tutorial.steps.map((s) => ({
          step_number: s.stepNumber,
          title: s.title,
          objective: s.objective,
          tool_slug: s.toolSlug,
          tool_name: s.toolName,
          content: s.content,
          visual: s.visual ?? null,
        })) as unknown as Json,
      });
      if (error) fail("completeTutorial", error.message);
    },
  };
}

/** Provider chosen by AI_PROVIDER. Mock tutorials are always stored and shown as mock. */
export function tutorialProviderFromEnv(): TutorialProvider {
  const env = serverEnv();
  if (env.AI_PROVIDER === "anthropic" && env.ANTHROPIC_API_KEY) {
    return createAnthropicTutorialProvider({
      apiKey: env.ANTHROPIC_API_KEY,
      model: env.AI_MODEL_REASONING,
    });
  }
  return createMockTutorialProvider({ delayMs: env.NODE_ENV === "test" ? 0 : 2000 });
}

export function getTutorialService() {
  return createTutorialService({
    repo: supabaseTutorialRepository(),
    storage: supabaseStorage(DESIGN_BUCKET),
    provider: tutorialProviderFromEnv(),
    planning: getPlanningService(),
  });
}
