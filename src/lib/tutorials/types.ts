import type { PlanLearner } from "@/lib/planning/validate";
import type { GenerationStatus } from "@/lib/supabase/database.types";

import type { TutorialOverview, TutorialStep } from "./schema";

/** Tutorial as sent to the browser. */
export type TutorialDTO = {
  id: string;
  version: number;
  /** The build plan it was written from. */
  planId: string | null;
  status: GenerationStatus;
  isMock: boolean;
  model: string | null;
  errorMessage: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  title: string | null;
  summary: string | null;
  difficulty: "beginner" | "intermediate" | "advanced" | null;
  estimatedMinutes: number | null;
  overview: TutorialOverview | null;
  /** Who it was written for: shortcuts and availability are shown for this setup. */
  learner: PlanLearner;
  steps: TutorialStep[] | null;
  /** The build plan changed (or was remade) after this tutorial was written. */
  outdated: boolean;
};
