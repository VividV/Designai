import type { GenerationStatus } from "@/lib/supabase/database.types";

import type { DesignAnalysis } from "./schema";

/** Analysis as sent to the browser. */
export type AnalysisDTO = {
  id: string;
  version: number;
  status: GenerationStatus;
  isMock: boolean;
  provider: string | null;
  model: string | null;
  errorMessage: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  result: DesignAnalysis | null;
  /** The main reference changed (replaced, cropped, rotated) after this analysis. */
  outdated: boolean;
};

export const ACTIVE_STATUSES: readonly GenerationStatus[] = ["queued", "running"];
