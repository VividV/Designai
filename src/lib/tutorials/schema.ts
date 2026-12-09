/**
 * Tutorial content (Phase 7). A tutorial is written from a construction plan:
 * each step covers one or more plan operations, in plan order. Tools are named
 * by catalogue slug; shortcuts and menu locations are never taken from the
 * model but shown from the Illustrator knowledge base for the learner's OS.
 */
import { z } from "zod";

import { stepVisualSchema } from "@/lib/visuals/schema";

import { DIFFICULTY_LEVELS } from "@/lib/analysis/schema";

export const TUTORIAL_SCHEMA_VERSION = 1;

export const TUTORIAL_LIMITS = {
  steps: 40,
  instructions: 10,
  settings: 8,
  tips: 4,
  mistakes: 4,
  troubleshooting: 4,
  criteria: 4,
} as const;

// ---------------------------------------------------------------------------
// Model-facing shape (lenient; limits are enforced by the validator)
// ---------------------------------------------------------------------------

const modelStep = z.object({
  title: z.string().describe("Short, encouraging step title."),
  objective: z.string().describe("What the learner will have made by the end of this step."),
  operationIds: z
    .array(z.string())
    .describe("Ids of the plan operations this step covers, in plan order."),
  toolSlug: z.string().describe("Slug of the step's main tool, from the tool catalogue."),
  instructions: z
    .array(
      z.object({
        text: z.string().describe("One action, in plain words."),
        toolSlug: z
          .string()
          .nullable()
          .describe("Slug of the tool this action uses, if it switches tool; else null."),
      }),
    )
    .min(1),
  settings: z
    .array(z.object({ label: z.string(), value: z.string() }))
    .describe("Exact values to enter, e.g. Width: 300 px."),
  tips: z.array(z.string()),
  commonMistakes: z.array(z.object({ mistake: z.string(), fix: z.string() })),
  troubleshooting: z.array(z.object({ problem: z.string(), solution: z.string() })),
  successCriteria: z
    .array(z.string())
    .describe("What the learner should see when the step is done; checkable in a screenshot."),
  estimatedMinutes: z.number(),
});

export const modelTutorialSchema = z.object({
  title: z.string(),
  summary: z.string().describe("Two sentences: what the learner will make and learn."),
  beforeYouStart: z.array(z.string()).describe("Short setup checklist."),
  steps: z.array(modelStep).min(1),
  finishingChecklist: z.array(z.string()),
  nextChallenge: z.string().describe("One idea for practising these skills further."),
});
export type ModelTutorial = z.infer<typeof modelTutorialSchema>;

// ---------------------------------------------------------------------------
// Stored shapes
// ---------------------------------------------------------------------------

const text = (max: number) => z.string().max(max);
const slug = z.string().regex(/^[a-z0-9-]+$/);

/** `tutorial_steps.content` */
export const stepContentSchema = z.object({
  stageId: text(8).nullable(),
  operationIds: z.array(text(12)).max(20),
  componentIds: z.array(text(20)).max(30),
  instructions: z
    .array(z.object({ text: text(400), toolSlug: slug.nullable() }))
    .min(1)
    .max(TUTORIAL_LIMITS.instructions),
  settings: z.array(z.object({ label: text(60), value: text(120) })).max(TUTORIAL_LIMITS.settings),
  tips: z.array(text(300)).max(TUTORIAL_LIMITS.tips),
  commonMistakes: z
    .array(z.object({ mistake: text(300), fix: text(300) }))
    .max(TUTORIAL_LIMITS.mistakes),
  troubleshooting: z
    .array(z.object({ problem: text(300), solution: text(300) }))
    .max(TUTORIAL_LIMITS.troubleshooting),
  successCriteria: z.array(text(300)).min(1).max(TUTORIAL_LIMITS.criteria),
  estimatedMinutes: z.number().int().min(1).max(120),
  /** Every tool the step uses, main tool first (derived). */
  toolsUsed: z.array(slug).min(1),
});
export type StepContent = z.infer<typeof stepContentSchema>;

export const tutorialStepSchema = z.object({
  stepNumber: z.number().int().min(1),
  title: text(100),
  objective: text(300),
  toolSlug: slug,
  toolName: text(80),
  content: stepContentSchema,
  /** Diagram frames for the step (Phase 8); missing on older tutorials. */
  visual: stepVisualSchema.nullable().optional(),
});
export type TutorialStep = z.infer<typeof tutorialStepSchema>;

/** `tutorials.overview` */
export const tutorialOverviewSchema = z.object({
  beforeYouStart: z.array(text(300)).max(6),
  finishingChecklist: z.array(text(300)).max(6),
  nextChallenge: text(400),
  skillsPractised: z.array(text(80)).max(8),
  toolsUsed: z.array(slug),
  artboard: z.object({
    width: z.number().int(),
    height: z.number().int(),
    colourMode: z.enum(["rgb", "cmyk"]),
  }),
});
export type TutorialOverview = z.infer<typeof tutorialOverviewSchema>;

export const generatedTutorialSchema = z.object({
  title: text(120),
  summary: text(600),
  difficulty: z.enum(DIFFICULTY_LEVELS),
  estimatedMinutes: z.number().int().min(5).max(600),
  overview: tutorialOverviewSchema,
  steps: z.array(tutorialStepSchema).min(1).max(TUTORIAL_LIMITS.steps),
});
export type GeneratedTutorial = z.infer<typeof generatedTutorialSchema>;
