import type { PreparedImage } from "@/lib/ai/image-sizing";
import type { TokenUsage } from "@/lib/ai/pricing";
import type { DesignAnalysis } from "@/lib/analysis/schema";
import type { ConstructionPlan } from "@/lib/planning/schema";
import type { PlanLearner } from "@/lib/planning/validate";

import type { ModelTutorial } from "../schema";

export type TutorialInput = {
  /** Null when the reference image is unavailable. */
  image: PreparedImage | null;
  plan: ConstructionPlan;
  analysis: DesignAnalysis;
  learner: PlanLearner;
  project: { title: string };
  notes: string;
  /** Problems found by the validator in a previous attempt. */
  feedback?: string[];
};

export type TutorialProviderResult = {
  output: ModelTutorial;
  model: string;
  usage: TokenUsage[];
};

export interface TutorialProvider {
  readonly name: "anthropic" | "mock";
  readonly model: string;
  readonly isMock: boolean;
  write(input: TutorialInput): Promise<TutorialProviderResult>;
}
