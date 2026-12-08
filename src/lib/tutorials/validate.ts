/**
 * Turn a model's tutorial into stored steps, checking it against the plan it
 * was written from and the Illustrator knowledge base:
 * - every plan operation is taught, in plan order;
 * - each step's main tool is a tool its operations use;
 * - every tool exists in the catalogue and the learner's Illustrator version;
 * - shortcuts quoted in the text match the knowledge base;
 * - every step says how the learner knows it's done.
 * Anything else that's off is clipped or dropped rather than failing.
 */
import { resolveTool, toolForLearner } from "@/lib/illustrator/knowledge";
import { checkShortcutClaims } from "@/lib/illustrator/shortcut-claims";
import type { ConstructionPlan } from "@/lib/planning/schema";
import type { PlanLearner } from "@/lib/planning/validate";

import {
  TUTORIAL_LIMITS,
  generatedTutorialSchema,
  type GeneratedTutorial,
  type ModelTutorial,
  type TutorialStep,
} from "./schema";

export class TutorialValidationError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Tutorial failed validation: ${issues.join("; ")}`);
    this.name = "TutorialValidationError";
  }
}

const clip = (s: string, max: number) => {
  const t = s.trim().replace(/\s+/g, " ");
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
};
const clipList = (list: string[], count: number, max: number) =>
  list
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, count)
    .map((s) => clip(s, max));

export function buildTutorial(
  raw: ModelTutorial,
  ctx: { plan: ConstructionPlan; learner: PlanLearner },
): GeneratedTutorial {
  const errors: string[] = [];
  const learnerView = { os: ctx.learner.os, version: ctx.learner.illustratorVersion };

  // Plan operations in order, with their stage and tool.
  const ops = ctx.plan.stages.flatMap((stage) =>
    stage.operations.map((op) => ({ ...op, stageId: stage.id })),
  );
  const opIndex = new Map(ops.map((op, i) => [op.id, i]));

  const tool = (input: string, where: string) => {
    const found = resolveTool(input);
    if (!found) {
      errors.push(`${where}: "${clip(input, 40)}" is not in the tool catalogue`);
      return null;
    }
    if (toolForLearner(found, learnerView).availability === "unavailable") {
      errors.push(`${where}: ${found.name} isn't available in the learner's Illustrator version`);
      return null;
    }
    return found;
  };

  if (raw.steps.length > TUTORIAL_LIMITS.steps) {
    errors.push(`Use at most ${TUTORIAL_LIMITS.steps} steps (got ${raw.steps.length})`);
  }

  const covered = new Set<string>();
  let lastFirstOp = -1;
  const steps: TutorialStep[] = [];
  raw.steps.slice(0, TUTORIAL_LIMITS.steps).forEach((step, i) => {
    const where = `Step ${i + 1} "${clip(step.title, 40)}"`;
    const operationIds = [...new Set(step.operationIds.filter((id) => opIndex.has(id)))].sort(
      (a, b) => opIndex.get(a)! - opIndex.get(b)!,
    );
    const stepOps = operationIds.map((id) => ops[opIndex.get(id)!]!);
    operationIds.forEach((id) => covered.add(id));

    if (stepOps.length > 0) {
      const first = opIndex.get(operationIds[0]!)!;
      if (first < lastFirstOp) errors.push(`${where} is out of plan order`);
      lastFirstOp = Math.max(lastFirstOp, first);
    }

    const main = tool(step.toolSlug, where);
    if (main && stepOps.length > 0 && !stepOps.some((op) => op.toolSlug === main.slug)) {
      errors.push(
        `${where}: main tool ${main.slug} isn't used by its plan operations (${[...new Set(stepOps.map((o) => o.toolSlug))].join(", ")})`,
      );
    }

    if (step.instructions.length === 0) errors.push(`${where} has no instructions`);
    if (step.instructions.length > TUTORIAL_LIMITS.instructions) {
      errors.push(`${where} has more than ${TUTORIAL_LIMITS.instructions} instructions; split it`);
    }
    const instructions = step.instructions.slice(0, TUTORIAL_LIMITS.instructions).map((ins, j) => {
      const insTool = ins.toolSlug ? tool(ins.toolSlug, `${where}, instruction ${j + 1}`) : null;
      return { text: clip(ins.text, 400), toolSlug: insTool?.slug ?? null };
    });

    const successCriteria = clipList(step.successCriteria, TUTORIAL_LIMITS.criteria, 300);
    if (successCriteria.length === 0) {
      errors.push(`${where} needs at least one success check`);
    }

    // Shortcuts written into any text must match the knowledge base.
    const allText = [
      step.title,
      step.objective,
      ...step.instructions.map((x) => x.text),
      ...step.settings.map((x) => `${x.label} ${x.value}`),
      ...step.tips,
      ...step.commonMistakes.flatMap((x) => [x.mistake, x.fix]),
      ...step.troubleshooting.flatMap((x) => [x.problem, x.solution]),
    ].join("\n");
    for (const problem of checkShortcutClaims(allText)) errors.push(`${where}: ${problem.message}`);

    if (!main) return;
    const toolsUsed = [
      main.slug,
      ...instructions.map((x) => x.toolSlug).filter((s): s is string => !!s && s !== main.slug),
    ];
    steps.push({
      stepNumber: steps.length + 1,
      title: clip(step.title, 100),
      objective: clip(step.objective, 300),
      toolSlug: main.slug,
      toolName: main.name,
      content: {
        stageId: stepOps[0]?.stageId ?? null,
        operationIds,
        componentIds: [...new Set(stepOps.flatMap((op) => op.componentIds))].slice(0, 30),
        instructions,
        settings: step.settings
          .slice(0, TUTORIAL_LIMITS.settings)
          .map((x) => ({ label: clip(x.label, 60), value: clip(x.value, 120) })),
        tips: clipList(step.tips, TUTORIAL_LIMITS.tips, 300),
        commonMistakes: step.commonMistakes
          .slice(0, TUTORIAL_LIMITS.mistakes)
          .map((x) => ({ mistake: clip(x.mistake, 300), fix: clip(x.fix, 300) })),
        troubleshooting: step.troubleshooting
          .slice(0, TUTORIAL_LIMITS.troubleshooting)
          .map((x) => ({ problem: clip(x.problem, 300), solution: clip(x.solution, 300) })),
        successCriteria,
        estimatedMinutes: Math.min(120, Math.max(1, Math.round(step.estimatedMinutes) || 3)),
        toolsUsed: [...new Set(toolsUsed)],
      },
    });
  });

  const missing = ops.filter((op) => !covered.has(op.id));
  if (missing.length > 0) {
    errors.push(
      `These plan operations are not taught by any step: ${missing.map((op) => op.id).join(", ")}`,
    );
  }
  for (const problem of checkShortcutClaims(
    [
      raw.title,
      raw.summary,
      ...raw.beforeYouStart,
      ...raw.finishingChecklist,
      raw.nextChallenge,
    ].join("\n"),
  )) {
    errors.push(`Overview: ${problem.message}`);
  }
  if (errors.length > 0) throw new TutorialValidationError(errors);

  const toolsUsed = [...new Set(steps.flatMap((s) => s.content.toolsUsed))];
  const minutes = steps.reduce((n, s) => n + s.content.estimatedMinutes, 0);
  return generatedTutorialSchema.parse({
    title: clip(raw.title, 120),
    summary: clip(raw.summary, 600),
    difficulty: ctx.plan.difficulty,
    estimatedMinutes: Math.min(600, Math.max(5, minutes)),
    overview: {
      beforeYouStart: clipList(raw.beforeYouStart, 6, 300),
      finishingChecklist: clipList(raw.finishingChecklist, 6, 300),
      nextChallenge: clip(raw.nextChallenge, 400),
      skillsPractised: ctx.plan.skillsPractised,
      toolsUsed,
      artboard: {
        width: ctx.plan.artboard.width,
        height: ctx.plan.artboard.height,
        colourMode: ctx.plan.artboard.colourMode,
      },
    },
    steps,
  });
}
