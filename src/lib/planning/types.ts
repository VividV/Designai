import type { DesignAnalysis } from "@/lib/analysis/schema";
import type { GenerationStatus } from "@/lib/supabase/database.types";

import type { ConstructionPlan } from "./schema";

/** Plan as sent to the browser. */
export type PlanDTO = {
  id: string;
  version: number;
  status: GenerationStatus;
  isMock: boolean;
  model: string | null;
  errorMessage: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  result: ConstructionPlan | null;
  /** The analysis or the learner's review changed after this plan was made. */
  outdated: boolean;
};

/** Why the review screen is read-only, if it is. */
export type ReviewLock = "planning" | "outdated" | null;

/** Review screen state. */
export type ReviewDTO = {
  analysisId: string;
  analysisVersion: number;
  isMock: boolean;
  /** The AI's analysis, unchanged. */
  original: DesignAnalysis;
  /** What later stages use: the learner's version if they edited it. */
  analysis: DesignAnalysis;
  notes: string;
  edited: boolean;
  editedAt: string | null;
  confirmedAt: string | null;
  lock: ReviewLock;
};
