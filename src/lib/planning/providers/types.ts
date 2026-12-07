import type { PreparedImage } from "@/lib/ai/image-sizing";
import type { TokenUsage } from "@/lib/ai/pricing";
import type { DesignAnalysis } from "@/lib/analysis/schema";

import type { ModelPlan } from "../schema";
import type { PlanLearner } from "../validate";

export type PlanInput = {
  /** Null when the reference image is unavailable; the plan then uses the analysis alone. */
  image: PreparedImage | null;
  analysis: DesignAnalysis;
  learner: PlanLearner;
  project: { title: string };
  /** The learner's notes from the review screen. */
  notes: string;
  /** Problems found by the validator in a previous attempt. */
  feedback?: string[];
};

export type PlanProviderResult = {
  output: ModelPlan;
  /** Model that actually produced the output (may be a fallback model). */
  model: string;
  usage: TokenUsage[];
};

export interface PlanProvider {
  readonly name: "anthropic" | "mock";
  readonly model: string;
  readonly isMock: boolean;
  plan(input: PlanInput): Promise<PlanProviderResult>;
}
