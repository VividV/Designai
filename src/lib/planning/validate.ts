/**
 * Turn a model's plan into a stored plan, checking it against the confirmed
 * analysis and the Illustrator knowledge base. Problems that would teach
 * something wrong (unknown tools, tools missing from the learner's version)
 * are errors and trigger a corrected retry; gaps are recorded as warnings.
 */
import type { DesignAnalysis } from "@/lib/analysis/schema";
import { resolveTool, toolForLearner } from "@/lib/illustrator/knowledge";

import {
  PLAN_LIMITS,
  constructionPlanSchema,
  type ConstructionPlan,
  type ModelPlan,
  type PlanOperation,
} from "./schema";

export type PlanLearner = {
  skillLevel: string | null;
  os: string | null;
  illustratorVersion: string | null;
};

export class PlanValidationError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Plan failed validation: ${issues.join("; ")}`);
    this.name = "PlanValidationError";
  }
}

const clip = (s: string, max: number) => {
  const t = s.trim().replace(/\s+/g, " ");
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
};
const clipAll = (list: string[], count: number, max: number) =>
  list
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, count)
    .map((s) => clip(s, max));

/** Parts not covered by any operation (a part counts as covered via its parent or children). */
export function uncoveredComponents(
  analysis: Pick<DesignAnalysis, "components">,
  covered: ReadonlySet<string>,
) {
  return analysis.components.filter((c) => {
    if (covered.has(c.id)) return false;
    if (c.parentId && covered.has(c.parentId)) return false;
    return !analysis.components.some((child) => child.parentId === c.id && covered.has(child.id));
  });
}

export function buildPlan(
  raw: ModelPlan,
  ctx: { analysis: DesignAnalysis; learner: PlanLearner },
): ConstructionPlan {
  const ids = new Set(ctx.analysis.components.map((c) => c.id));
  const known = (list: string[]) => [...new Set(list.filter((id) => ids.has(id)))].slice(0, 30);
  const errors: string[] = [];
  const learnerView = { os: ctx.learner.os, version: ctx.learner.illustratorVersion };

  const checkTool = (input: string, where: string) => {
    const tool = resolveTool(input);
    if (!tool) {
      errors.push(`${where}: "${clip(input, 40)}" is not in the tool catalogue`);
      return null;
    }
    if (toolForLearner(tool, learnerView).availability === "unavailable") {
      errors.push(`${where}: ${tool.name} isn't available in the learner's Illustrator version`);
      return null;
    }
    return tool;
  };

  if (raw.stages.length > PLAN_LIMITS.stages) {
    errors.push(`Use at most ${PLAN_LIMITS.stages} stages (got ${raw.stages.length})`);
  }
  const total = raw.stages.reduce((n, s) => n + s.operations.length, 0);
  if (total > PLAN_LIMITS.operations) {
    errors.push(`Use at most ${PLAN_LIMITS.operations} operations in total (got ${total})`);
  }

  const toolsUsed: string[] = [];
  const covered = new Set<string>();
  const stages = raw.stages.slice(0, PLAN_LIMITS.stages).map((stage, si) => {
    if (stage.operations.length > PLAN_LIMITS.operationsPerStage) {
      errors.push(
        `Stage ${si + 1} has ${stage.operations.length} operations; split it (max ${PLAN_LIMITS.operationsPerStage})`,
      );
    }
    const operations = stage.operations
      .slice(0, PLAN_LIMITS.operationsPerStage)
      .map((op, oi): PlanOperation | null => {
        const where = `Stage ${si + 1} "${clip(stage.title, 40)}", operation ${oi + 1}`;
        const tool = checkTool(op.tool, where);
        // A bad alternative is dropped rather than failing the plan.
        const alternative = op.alternativeTool ? resolveTool(op.alternativeTool) : null;
        const altOk =
          alternative &&
          alternative.slug !== tool?.slug &&
          toolForLearner(alternative, learnerView).availability !== "unavailable";
        if (!tool) return null;
        if (!toolsUsed.includes(tool.slug)) toolsUsed.push(tool.slug);
        const componentIds = known(op.componentIds);
        componentIds.forEach((id) => covered.add(id));
        return {
          id: `s${si + 1}o${oi + 1}`,
          action: clip(op.action, 300),
          toolSlug: tool.slug,
          technique: op.technique,
          componentIds,
          why: clip(op.why, 300),
          detail: clip(op.detail, 400),
          alternativeToolSlug: altOk ? alternative.slug : null,
        };
      })
      .filter((op): op is PlanOperation => op !== null);
    return {
      id: `s${si + 1}`,
      title: clip(stage.title, 80),
      goal: clip(stage.goal, 300),
      componentIds: known(stage.componentIds),
      operations,
    };
  });

  if (errors.length > 0) throw new PlanValidationError(errors);

  const warnings: string[] = [];
  const missing = uncoveredComponents(ctx.analysis, covered);
  if (missing.length > 0) {
    warnings.push(
      clip(`The plan doesn’t include a step for: ${missing.map((c) => c.name).join(", ")}.`, 300),
    );
  }

  const plan: ConstructionPlan = {
    summary: clip(raw.summary, 600),
    orderRationale: clip(raw.orderRationale, 600),
    artboard: {
      width: Math.min(16384, Math.max(16, Math.round(raw.artboard.width) || 1000)),
      height: Math.min(16384, Math.max(16, Math.round(raw.artboard.height) || 1000)),
      colourMode: raw.artboard.colourMode,
      note: clip(raw.artboard.note, 300),
    },
    layers: raw.layers.slice(0, PLAN_LIMITS.layers).map((l) => ({
      name: clip(l.name, 60),
      purpose: clip(l.purpose, 200),
      componentIds: known(l.componentIds),
    })),
    stages,
    toolsUsed,
    skillsPractised: clipAll(raw.skillsPractised, 8, 80),
    watchOuts: clipAll(raw.watchOuts, 6, 300),
    difficulty: raw.difficulty,
    estimatedMinutes: Math.min(600, Math.max(5, Math.round(raw.estimatedMinutes) || 30)),
    uncertainties: clipAll(raw.uncertainties, 6, 300),
    confidence: Math.round(Math.min(1, Math.max(0, raw.confidence || 0)) * 1000) / 1000,
    warnings,
  };
  return constructionPlanSchema.parse(plan);
}
