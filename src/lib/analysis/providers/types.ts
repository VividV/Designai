import type { PreparedImage } from "@/lib/ai/image-sizing";
import type { TokenUsage } from "@/lib/ai/pricing";

import type { ModelAnalysis } from "../schema";

export type AnalysisInput = {
  image: PreparedImage;
  project: { title: string; description: string | null };
  learner: { skillLevel: string | null };
};

export type AnalysisProviderResult = {
  output: ModelAnalysis;
  /** Model that actually produced the output (may be a fallback model). */
  model: string;
  usage: TokenUsage[];
};

export interface AnalysisProvider {
  readonly name: "anthropic" | "mock";
  /** Model requested; the result reports the one that actually answered. */
  readonly model: string;
  readonly isMock: boolean;
  analyse(input: AnalysisInput): Promise<AnalysisProviderResult>;
}
