import { randomUUID } from "node:crypto";

import { normaliseAnalysis } from "@/lib/analysis/schema";
import { fingerprintOf } from "@/lib/analysis/service";
import type { PlanLearner } from "@/lib/planning/validate";
import { ActivePlanExistsError, type PlanningRepository } from "@/lib/planning/service";
import type { ModelPlan } from "@/lib/planning/schema";
import type { ConstructionPlanRow } from "@/lib/supabase/database.types";

import { memoryAnalysisDeps, PROJECT, sampleModelOutput, USER } from "./memory-analysis-deps";

/** In-memory planning deps: a project with a succeeded analysis of the sample design. */
export async function memoryPlanningDeps(
  opts: { learner?: Partial<PlanLearner>; analysis?: boolean } = {},
) {
  const base = await memoryAnalysisDeps();
  const plans: ConstructionPlanRow[] = [];
  const learner: PlanLearner = {
    skillLevel: "beginner",
    os: "macos",
    illustratorVersion: "2025",
    ...opts.learner,
  };

  if (opts.analysis !== false) {
    const primary = base.assets[0]!;
    base.analyses.push({
      id: randomUUID(),
      project_id: PROJECT,
      user_id: USER,
      version: 1,
      status: "succeeded",
      provider: "anthropic",
      model: "test-model",
      is_mock: false,
      schema_version: 1,
      result: normaliseAnalysis(sampleModelOutput(), { width: 800, height: 600 }),
      overall_confidence: 0.95,
      user_corrections: null,
      confirmed_at: null,
      error_message: null,
      attempts: 1,
      asset_id: primary.id,
      asset_fingerprint: fingerprintOf(primary),
      started_at: "2026-12-07T09:00:00.000Z",
      completed_at: "2026-12-07T09:01:00.000Z",
      created_at: "2026-12-07T09:00:00.000Z",
      updated_at: "2026-12-07T09:01:00.000Z",
    });
    base.project.status = "analysed";
  }

  let clock = 0;
  const tick = () => new Date(base.now().getTime() + ++clock).toISOString();

  const repo: PlanningRepository = {
    getProject: async (userId, projectId) => {
      const p = await base.repo.getProject(userId, projectId);
      return p ? { id: p.id, status: p.status, title: p.title } : null;
    },
    getPrimaryAsset: base.repo.getPrimaryAsset,
    latestAnalysis: base.repo.latestAnalysis,
    getAnalysis: base.repo.getAnalysis,
    setProjectStatus: base.repo.setProjectStatus,
    recordUsage: base.repo.recordUsage,
    async getLearner() {
      return learner;
    },
    async saveReview(id, patch) {
      const a = base.analyses.find((x) => x.id === id);
      if (!a) throw new Error("not found");
      Object.assign(a, structuredClone(patch));
    },
    async latestPlan(userId, projectId) {
      return (
        plans
          .filter((p) => p.user_id === userId && p.project_id === projectId)
          .sort((a, b) => b.version - a.version)
          .map((p) => ({ ...p }))[0] ?? null
      );
    },
    async hasSucceededPlan(userId, projectId) {
      return plans.some(
        (p) => p.user_id === userId && p.project_id === projectId && p.status === "succeeded",
      );
    },
    async claimPlan(id, startedAt) {
      await new Promise((r) => setTimeout(r, 0));
      const p = plans.find((x) => x.id === id && x.status === "queued");
      if (!p) return null;
      Object.assign(p, { status: "running", started_at: startedAt });
      return { ...p };
    },
    async countPlansSince(userId, projectId, since) {
      return plans.filter(
        (p) => p.user_id === userId && p.project_id === projectId && p.created_at >= since,
      ).length;
    },
    async insertPlan(row) {
      if (
        plans.some(
          (p) => p.project_id === row.project_id && ["queued", "running"].includes(p.status),
        )
      ) {
        throw new ActivePlanExistsError("one active");
      }
      const ts = tick();
      const full: ConstructionPlanRow = {
        ...row,
        id: randomUUID(),
        result: null,
        error_message: null,
        attempts: 0,
        started_at: null,
        completed_at: null,
        created_at: ts,
        updated_at: ts,
      };
      plans.push(full);
      return { ...full };
    },
    async updatePlan(id, patch) {
      const p = plans.find((x) => x.id === id);
      if (!p) throw new Error("not found");
      Object.assign(p, patch);
    },
  };

  return { ...base, repo, planRepo: repo, analysisRepo: base.repo, plans, learner };
}

/** A valid model plan for the sample analysis (parts c1 background, c2 square). */
export function sampleModelPlan(overrides: Partial<ModelPlan> = {}): ModelPlan {
  return {
    summary: "Draw the background, then the square, then colour them.",
    orderRationale: "Back to front.",
    artboard: { width: 800, height: 600, colourMode: "rgb", note: "Same size as the image." },
    layers: [{ name: "Artwork", purpose: "Everything", componentIds: ["c1", "c2", "zz"] }],
    stages: [
      {
        title: "Background",
        goal: "Fill the artboard",
        componentIds: ["c1"],
        operations: [
          {
            action: "Draw a rectangle covering the artboard.",
            tool: "rectangle",
            technique: "draw",
            componentIds: ["c1"],
            why: "It's a simple rectangle.",
            detail: "Click the artboard and type the size.",
            alternativeTool: null,
          },
        ],
      },
      {
        title: "Square",
        goal: "Add the navy square",
        componentIds: ["c2"],
        operations: [
          {
            action: "Draw the square.",
            tool: "Rectangle Tool (M)",
            technique: "draw",
            componentIds: ["c2", "missing-id"],
            why: "Hold Shift for a square.",
            detail: "Hold Shift.",
            alternativeTool: "not-a-tool",
          },
          {
            action: "Colour it navy.",
            tool: "fill-and-stroke",
            technique: "colour",
            componentIds: ["c2"],
            why: "Set the fill.",
            detail: "#1D3557",
            alternativeTool: "eyedropper",
          },
        ],
      },
    ],
    skillsPractised: ["Drawing rectangles"],
    watchOuts: ["Forgetting to hold Shift"],
    difficulty: "beginner",
    estimatedMinutes: 15,
    uncertainties: [],
    confidence: 0.9,
    ...overrides,
  };
}
