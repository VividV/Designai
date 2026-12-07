/**
 * Construction plan (Phase 6): the ordered build strategy a tutorial is
 * written from. The model chooses tools by catalogue slug; every slug is
 * resolved against the Illustrator knowledge base before a plan is stored.
 */
import { z } from "zod";

import { DIFFICULTY_LEVELS } from "@/lib/analysis/schema";

export const PLAN_SCHEMA_VERSION = 1;

export const TECHNIQUES = [
  "setup",
  "draw",
  "combine",
  "transform",
  "duplicate",
  "colour",
  "type",
  "arrange",
  "effect",
  "tidy",
] as const;
export type Technique = (typeof TECHNIQUES)[number];

export const PLAN_LIMITS = {
  stages: 12,
  operationsPerStage: 10,
  operations: 60,
  layers: 8,
} as const;

// ---------------------------------------------------------------------------
// Model-facing shape (lenient: limits are enforced when normalising)
// ---------------------------------------------------------------------------

const modelOperation = z.object({
  action: z.string().describe("What the learner does, in one plain sentence."),
  tool: z.string().describe("Slug of the main tool, exactly as written in the tool catalogue."),
  technique: z.enum(TECHNIQUES),
  componentIds: z.array(z.string()).describe("Ids of the analysis parts this operation builds."),
  why: z.string().describe("Why this tool suits a beginner here."),
  detail: z
    .string()
    .describe("Key settings or modifier keys, e.g. hold Shift for a perfect circle."),
  alternativeTool: z
    .string()
    .nullable()
    .describe("Slug of a simpler or alternative tool from the catalogue, or null."),
});

export const modelPlanSchema = z.object({
  summary: z.string().describe("The overall build approach in two or three sentences."),
  orderRationale: z.string().describe("Why the stages are in this order."),
  artboard: z.object({
    width: z.number().describe("Artboard width in pixels."),
    height: z.number().describe("Artboard height in pixels."),
    colourMode: z.enum(["rgb", "cmyk"]),
    note: z.string(),
  }),
  layers: z.array(
    z.object({ name: z.string(), purpose: z.string(), componentIds: z.array(z.string()) }),
  ),
  stages: z
    .array(
      z.object({
        title: z.string(),
        goal: z.string(),
        componentIds: z.array(z.string()),
        operations: z.array(modelOperation).min(1),
      }),
    )
    .min(1),
  skillsPractised: z.array(z.string()),
  watchOuts: z.array(z.string()).describe("Mistakes beginners commonly make with this design."),
  difficulty: z.enum(DIFFICULTY_LEVELS),
  estimatedMinutes: z.number(),
  uncertainties: z.array(z.string()),
  confidence: z.number().describe("0 to 1: how confident you are this plan will work."),
});
export type ModelPlan = z.infer<typeof modelPlanSchema>;

// ---------------------------------------------------------------------------
// Stored shape
// ---------------------------------------------------------------------------

const text = (max: number) => z.string().max(max);
const slug = z.string().regex(/^[a-z0-9-]+$/);

export const planOperationSchema = z.object({
  id: text(12),
  action: text(300),
  toolSlug: slug,
  technique: z.enum(TECHNIQUES),
  componentIds: z.array(text(20)).max(30),
  why: text(300),
  detail: text(400),
  alternativeToolSlug: slug.nullable(),
});
export type PlanOperation = z.infer<typeof planOperationSchema>;

export const constructionPlanSchema = z.object({
  summary: text(600),
  orderRationale: text(600),
  artboard: z.object({
    width: z.number().int().min(16).max(16384),
    height: z.number().int().min(16).max(16384),
    colourMode: z.enum(["rgb", "cmyk"]),
    note: text(300),
  }),
  layers: z
    .array(z.object({ name: text(60), purpose: text(200), componentIds: z.array(text(20)) }))
    .max(PLAN_LIMITS.layers),
  stages: z
    .array(
      z.object({
        id: text(8),
        title: text(80),
        goal: text(300),
        componentIds: z.array(text(20)).max(30),
        operations: z.array(planOperationSchema).min(1).max(PLAN_LIMITS.operationsPerStage),
      }),
    )
    .min(1)
    .max(PLAN_LIMITS.stages),
  /** Distinct tools in order of first use (derived, not from the model). */
  toolsUsed: z.array(slug),
  skillsPractised: z.array(text(80)).max(8),
  watchOuts: z.array(text(300)).max(6),
  difficulty: z.enum(DIFFICULTY_LEVELS),
  estimatedMinutes: z.number().int().min(5).max(600),
  uncertainties: z.array(text(300)).max(6),
  confidence: z.number().min(0).max(1),
  /** Notes from our validator (e.g. parts the plan doesn't cover). */
  warnings: z.array(text(300)).max(10),
});
export type ConstructionPlan = z.infer<typeof constructionPlanSchema>;

export const operationCount = (plan: Pick<ConstructionPlan, "stages">) =>
  plan.stages.reduce((n, s) => n + s.operations.length, 0);
