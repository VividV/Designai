import { TUTORIAL_LIMITS, type ModelTutorial } from "../schema";
import type { TutorialInput, TutorialProvider } from "./types";

/**
 * MOCK tutorial writer for development without an AI key. It turns each plan
 * operation into a step using fixed wording, is never presented as AI (rows
 * are stored with is_mock = true and every text says so) and goes through
 * the same validator as live tutorials.
 */
export const MOCK_TUTORIAL_MODEL = "mock-tutorial-v1";
const LABEL = "[Mock — not AI]";

export function mockTutorial(input: Pick<TutorialInput, "plan" | "analysis">): ModelTutorial {
  const names = new Map(input.analysis.components.map((c) => [c.id, c.name]));
  const ops = input.plan.stages.flatMap((s) => s.operations);
  // One step per operation; if there are too many, pair neighbours up.
  const perStep = Math.ceil(ops.length / TUTORIAL_LIMITS.steps);
  const groups: (typeof ops)[] = [];
  for (let i = 0; i < ops.length; i += perStep) groups.push(ops.slice(i, i + perStep));

  return {
    title: `${LABEL} Practice tutorial`,
    summary: `${LABEL} AI is not connected, so this tutorial repeats the plan’s steps in fixed wording. It is for testing the app, not for learning.`,
    beforeYouStart: [`${LABEL} Open Illustrator and create a new document.`],
    steps: groups.map((group) => {
      const parts = [...new Set(group.flatMap((op) => op.componentIds))]
        .map((id) => names.get(id))
        .filter(Boolean);
      return {
        title: `${LABEL} ${group[0]!.action.replace(/^\[Mock — not AI\]\s*/, "")}`,
        objective: `${LABEL} Complete this part of the plan.`,
        operationIds: group.map((op) => op.id),
        toolSlug: group[0]!.toolSlug,
        instructions: group.map((op) => ({
          text: `${LABEL} ${op.action.replace(/^\[Mock — not AI\]\s*/, "")}`,
          toolSlug: op.toolSlug,
        })),
        settings: [],
        tips: [],
        commonMistakes: [],
        troubleshooting: [],
        successCriteria: [
          parts.length
            ? `${LABEL} You can see the ${parts.join(", ").toLowerCase()} on your artboard.`
            : `${LABEL} You have finished this step.`,
        ],
        estimatedMinutes: 3 * group.length,
      };
    }),
    finishingChecklist: [`${LABEL} Save your file.`],
    nextChallenge: `${LABEL} Connect an AI provider for a real tutorial.`,
  };
}

export function createMockTutorialProvider(opts: { delayMs?: number } = {}): TutorialProvider {
  return {
    name: "mock",
    model: MOCK_TUTORIAL_MODEL,
    isMock: true,
    async write(input) {
      if (opts.delayMs) await new Promise((r) => setTimeout(r, opts.delayMs));
      return { output: mockTutorial(input), model: MOCK_TUTORIAL_MODEL, usage: [] };
    },
  };
}
