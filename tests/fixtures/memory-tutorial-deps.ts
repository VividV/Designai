import { randomUUID } from "node:crypto";

import type { PlanProvider } from "@/lib/planning/providers/types";
import { createPlanningService } from "@/lib/planning/service";
import type { TutorialStepRow, TutorialRow } from "@/lib/supabase/database.types";
import type { ModelTutorial } from "@/lib/tutorials/schema";
import { ActiveTutorialExistsError, type TutorialRepository } from "@/lib/tutorials/service";

import { PROJECT, USER } from "./memory-analysis-deps";
import { memoryPlanningDeps, sampleModelPlan } from "./memory-planning-deps";

const planProvider: PlanProvider = {
  name: "anthropic",
  model: "test-model",
  isMock: false,
  async plan() {
    return { output: sampleModelPlan(), model: "test-model", usage: [] };
  },
};

/**
 * In-memory tutorial deps: a project with a confirmed analysis and a
 * succeeded build plan made from `sampleModelPlan()` (operations s1o1, s2o1, s2o2).
 */
export async function memoryTutorialDeps(opts: { plan?: boolean } = {}) {
  const base = await memoryPlanningDeps();
  const planning = createPlanningService({
    repo: base.planRepo,
    storage: base.storage,
    provider: planProvider,
    now: base.now,
    log: () => {},
  });
  const ids = { userId: USER, projectId: PROJECT };
  if (opts.plan !== false) {
    const { plan } = await planning.start(ids);
    await planning.run(plan.id);
  }

  const tutorials: TutorialRow[] = [];
  const steps: TutorialStepRow[] = [];
  let clock = 0;
  const tick = () => new Date(base.now().getTime() + ++clock).toISOString();

  const repo: TutorialRepository = {
    getProject: base.planRepo.getProject,
    getPrimaryAsset: base.planRepo.getPrimaryAsset,
    getLearner: base.planRepo.getLearner,
    getAnalysis: base.planRepo.getAnalysis,
    setProjectStatus: base.planRepo.setProjectStatus,
    recordUsage: base.planRepo.recordUsage,
    async getPlan(id) {
      const p = base.plans.find((x) => x.id === id);
      return p ? structuredClone(p) : null;
    },
    async latestTutorial(userId, projectId) {
      return (
        tutorials
          .filter((t) => t.user_id === userId && t.project_id === projectId)
          .sort((a, b) => b.version - a.version)
          .map((t) => ({ ...t }))[0] ?? null
      );
    },
    async getSteps(id) {
      return steps.filter((s) => s.tutorial_id === id).map((s) => structuredClone(s));
    },
    async hasSucceededTutorial(userId, projectId) {
      return tutorials.some(
        (t) => t.user_id === userId && t.project_id === projectId && t.status === "succeeded",
      );
    },
    async claimTutorial(id, startedAt) {
      await new Promise((r) => setTimeout(r, 0));
      const t = tutorials.find((x) => x.id === id && x.status === "queued");
      if (!t) return null;
      Object.assign(t, { status: "running", started_at: startedAt });
      return { ...t };
    },
    async countTutorialsSince(userId, projectId, since) {
      return tutorials.filter(
        (t) => t.user_id === userId && t.project_id === projectId && t.created_at >= since,
      ).length;
    },
    async insertTutorial(row) {
      if (
        tutorials.some(
          (t) => t.project_id === row.project_id && ["queued", "running"].includes(t.status),
        )
      ) {
        throw new ActiveTutorialExistsError("one active");
      }
      const ts = tick();
      const full: TutorialRow = {
        ...structuredClone(row),
        id: randomUUID(),
        started_at: null,
        completed_at: null,
        overview: null,
        title: null,
        summary: null,
        difficulty: null,
        estimated_minutes: null,
        error_message: null,
        attempts: 0,
        created_at: ts,
        updated_at: ts,
      };
      tutorials.push(full);
      return { ...full };
    },
    async updateTutorial(id, patch) {
      const t = tutorials.find((x) => x.id === id);
      if (!t) throw new Error("not found");
      Object.assign(t, patch);
    },
    // Mirrors complete_tutorial(): only a running job completes; steps replace old ones.
    async completeTutorial(id, tutorial, model) {
      const t = tutorials.find((x) => x.id === id);
      if (!t || t.status !== "running") throw new Error(`tutorial ${id} is not running`);
      Object.assign(t, {
        status: "succeeded",
        title: tutorial.title,
        summary: tutorial.summary,
        difficulty: tutorial.difficulty,
        estimated_minutes: tutorial.estimatedMinutes,
        overview: structuredClone(tutorial.overview),
        model,
        error_message: null,
        completed_at: base.now().toISOString(),
      });
      for (let i = steps.length - 1; i >= 0; i--)
        if (steps[i]!.tutorial_id === id) steps.splice(i, 1);
      for (const s of tutorial.steps) {
        steps.push({
          id: randomUUID(),
          tutorial_id: id,
          user_id: t.user_id,
          step_number: s.stepNumber,
          title: s.title,
          objective: s.objective,
          tool_slug: s.toolSlug,
          tool_name: s.toolName,
          content: structuredClone(s.content),
          visual: structuredClone(s.visual ?? null),
          created_at: tick(),
        });
      }
    },
  };

  return { ...base, ids, planning, tutorialRepo: repo, tutorials, steps };
}

/** A valid model tutorial for `sampleModelPlan()`. */
export function sampleModelTutorial(overrides: Partial<ModelTutorial> = {}): ModelTutorial {
  return {
    title: "Make a navy badge",
    summary: "Draw a coral background and a navy square.",
    beforeYouStart: ["Create an 800 × 600 px RGB document."],
    steps: [
      {
        title: "Draw the background",
        objective: "Cover the artboard with a rectangle.",
        operationIds: ["s1o1"],
        toolSlug: "rectangle",
        instructions: [
          { text: "Click once on the artboard.", toolSlug: null },
          { text: "Type the size and press OK.", toolSlug: null },
        ],
        settings: [
          { label: "Width", value: "800 px" },
          { label: "Height", value: "600 px" },
        ],
        tips: ["Snap it to the corner with the Align panel."],
        commonMistakes: [
          { mistake: "Dragging instead of clicking", fix: "Click once to type a size." },
        ],
        troubleshooting: [],
        successCriteria: ["A rectangle covers the whole artboard."],
        estimatedMinutes: 3,
      },
      {
        title: "Add the navy square",
        objective: "Draw and colour the square.",
        operationIds: ["s2o1", "s2o2"],
        toolSlug: "rectangle",
        instructions: [
          { text: "Hold Shift and drag to draw a square.", toolSlug: null },
          { text: "Set the fill to navy.", toolSlug: "fill-and-stroke" },
        ],
        settings: [{ label: "Fill", value: "#1D3557" }],
        tips: [],
        commonMistakes: [],
        troubleshooting: [
          { problem: "It's a rectangle, not a square", solution: "Hold Shift while dragging." },
        ],
        successCriteria: ["A navy square sits on the background."],
        estimatedMinutes: 5,
      },
    ],
    finishingChecklist: ["Save your file."],
    nextChallenge: "Try rounding the square's corners.",
    ...overrides,
  };
}
