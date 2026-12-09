import { AiError } from "@/lib/ai/errors";
import { prepareImageForModel, type PreparedImage } from "@/lib/ai/image-sizing";
import { estimateCostUsd, sumUsage, type TokenUsage } from "@/lib/ai/pricing";
import { effectiveAnalysis, readStoredReview, reviewFingerprint } from "@/lib/analysis/review";
import { designAnalysisSchema } from "@/lib/analysis/schema";
import { NotFoundError } from "@/lib/projects/asset-service";
import { constructionPlanSchema } from "@/lib/planning/schema";
import type { PlanningService } from "@/lib/planning/service";
import type { PlanLearner } from "@/lib/planning/validate";
import type { ObjectStorage } from "@/lib/storage/object-storage";
import type {
  ConstructionPlanRow,
  DesignAnalysisRow,
  Json,
  ProjectAssetRow,
  ProjectStatus,
  TutorialRow,
  TutorialStepRow,
  UsageRecordRow,
} from "@/lib/supabase/database.types";

import { composeStepVisuals } from "@/lib/visuals/compose";
import { readStepVisual } from "@/lib/visuals/schema";

import type { TutorialProvider } from "./providers/types";
import {
  TUTORIAL_SCHEMA_VERSION,
  stepContentSchema,
  tutorialOverviewSchema,
  type GeneratedTutorial,
  type TutorialStep,
} from "./schema";
import type { TutorialDTO } from "./types";
import { buildTutorial, TutorialValidationError } from "./validate";

export const TUTORIAL_STALE_AFTER_MS = 10 * 60 * 1000;
/** Guard against runaway cost until plan limits arrive (Phase 13). */
export const MAX_TUTORIALS_PER_PROJECT_PER_DAY = 5;
/** Model calls per job: one corrected retry when output fails validation. */
export const MAX_TUTORIAL_ATTEMPTS = 2;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isActiveStatus = (s: string) => s === "queued" || s === "running";

export class TutorialError extends Error {
  constructor(
    public readonly code: "no_plan" | "outdated" | "busy" | "limit_reached" | "conflict",
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "TutorialError";
  }
}

/** Raised by repositories when the one-active-tutorial index rejects an insert. */
export class ActiveTutorialExistsError extends Error {}

export type NewTutorialRow = Pick<
  TutorialRow,
  | "project_id"
  | "user_id"
  | "analysis_id"
  | "plan_id"
  | "version"
  | "status"
  | "provider"
  | "model"
  | "is_mock"
  | "schema_version"
  | "illustrator_version"
  | "learner"
  | "construction_plan"
>;

export interface TutorialRepository {
  getProject(
    userId: string,
    projectId: string,
  ): Promise<{ id: string; status: ProjectStatus; title: string } | null>;
  getPrimaryAsset(userId: string, projectId: string): Promise<ProjectAssetRow | null>;
  getLearner(userId: string): Promise<PlanLearner>;
  getAnalysis(analysisId: string): Promise<DesignAnalysisRow | null>;
  getPlan(planId: string): Promise<ConstructionPlanRow | null>;
  latestTutorial(userId: string, projectId: string): Promise<TutorialRow | null>;
  getSteps(tutorialId: string): Promise<TutorialStepRow[]>;
  hasSucceededTutorial(userId: string, projectId: string): Promise<boolean>;
  claimTutorial(tutorialId: string, startedAt: string): Promise<TutorialRow | null>;
  countTutorialsSince(userId: string, projectId: string, sinceIso: string): Promise<number>;
  insertTutorial(row: NewTutorialRow): Promise<TutorialRow>;
  updateTutorial(id: string, patch: Partial<TutorialRow>): Promise<void>;
  /** Store steps and mark the job succeeded atomically; throws if it is no longer running. */
  completeTutorial(id: string, tutorial: GeneratedTutorial, model: string): Promise<void>;
  setProjectStatus(userId: string, projectId: string, status: ProjectStatus): Promise<void>;
  recordUsage(row: Omit<UsageRecordRow, "id" | "created_at">): Promise<void>;
}

const learnerFromRow = (row: TutorialRow): PlanLearner => {
  const l = (row.learner ?? {}) as Partial<PlanLearner>;
  return {
    skillLevel: l.skillLevel ?? null,
    os: l.os ?? null,
    illustratorVersion: l.illustratorVersion ?? row.illustrator_version ?? null,
  };
};

function toSteps(rows: TutorialStepRow[]): TutorialStep[] | null {
  const steps: TutorialStep[] = [];
  for (const r of [...rows].sort((a, b) => a.step_number - b.step_number)) {
    const content = stepContentSchema.safeParse(r.content);
    if (!content.success || !r.tool_slug) return null;
    steps.push({
      stepNumber: r.step_number,
      title: r.title,
      objective: r.objective,
      toolSlug: r.tool_slug,
      toolName: r.tool_name,
      content: content.data,
      visual: readStepVisual(r.visual),
    });
  }
  return steps;
}

export function toTutorialDTO(
  row: TutorialRow,
  steps: TutorialStep[] | null,
  outdated: boolean,
): TutorialDTO {
  const overview = row.overview ? tutorialOverviewSchema.safeParse(row.overview) : null;
  const succeeded = row.status === "succeeded";
  return {
    id: row.id,
    version: row.version,
    planId: row.plan_id,
    status: row.status,
    isMock: row.is_mock,
    model: row.model,
    errorMessage: row.error_message,
    createdAt: row.created_at,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    title: row.title,
    summary: row.summary,
    difficulty: row.difficulty,
    estimatedMinutes: row.estimated_minutes,
    overview: succeeded && overview?.success ? overview.data : null,
    learner: learnerFromRow(row),
    steps: succeeded ? steps : null,
    outdated: succeeded && outdated,
  };
}

export function createTutorialService(deps: {
  repo: TutorialRepository;
  storage: ObjectStorage;
  provider: TutorialProvider;
  planning: Pick<PlanningService, "getLatestPlan" | "getReview">;
  now?: () => Date;
  log?: (message: string, detail?: unknown) => void;
}) {
  const { repo, storage, provider, planning } = deps;
  const now = deps.now ?? (() => new Date());
  const log = deps.log ?? ((m, d) => console.error(`[tutorial] ${m}`, d));

  async function requireProject(userId: string, projectId: string) {
    const project = UUID.test(projectId) ? await repo.getProject(userId, projectId) : null;
    if (!project) throw new NotFoundError("Project not found");
    return project;
  }

  async function restingStatus(userId: string, projectId: string): Promise<ProjectStatus> {
    return (await repo.hasSucceededTutorial(userId, projectId)) ? "ready" : "planned";
  }

  const isStale = (row: TutorialRow) =>
    isActiveStatus(row.status) &&
    now().getTime() - new Date(row.started_at ?? row.created_at).getTime() >
      TUTORIAL_STALE_AFTER_MS;

  async function expireIfStale(row: TutorialRow): Promise<TutorialRow> {
    if (!isStale(row)) return row;
    const patch = {
      status: "failed" as const,
      error_message: "Writing the tutorial took too long and was stopped. Please try again.",
      completed_at: now().toISOString(),
    };
    await repo.updateTutorial(row.id, patch);
    const project = await repo.getProject(row.user_id, row.project_id);
    if (project?.status === "generating") {
      await repo.setProjectStatus(
        row.user_id,
        row.project_id,
        await restingStatus(row.user_id, row.project_id),
      );
    }
    return { ...row, ...patch };
  }

  /** The plan a new tutorial would use: the latest, succeeded and current. */
  async function currentPlan(userId: string, projectId: string) {
    const plan = await planning.getLatestPlan({ userId, projectId });
    return plan?.status === "succeeded" && plan.result && !plan.outdated ? plan : null;
  }

  async function recordUsage(row: TutorialRow, usage: TokenUsage[], outcome: string) {
    const totals = sumUsage(usage);
    try {
      await repo.recordUsage({
        user_id: row.user_id,
        kind: "tutorial_generation",
        quantity: 1,
        provider: provider.name,
        model: usage.at(-1)?.model ?? provider.model,
        is_mock: provider.isMock,
        input_tokens: totals.inputTokens,
        output_tokens: totals.outputTokens,
        estimated_cost_usd: provider.isMock ? 0 : estimateCostUsd(usage),
        project_id: row.project_id,
        metadata: { tutorial_id: row.id, outcome, calls: usage.length },
      });
    } catch (error) {
      log("could not record usage", error);
    }
  }

  async function latestRow(userId: string, projectId: string) {
    const row = await repo.latestTutorial(userId, projectId);
    return row ? expireIfStale(row) : null;
  }

  return {
    async getLatest(input: { userId: string; projectId: string }): Promise<TutorialDTO | null> {
      await requireProject(input.userId, input.projectId);
      const row = await latestRow(input.userId, input.projectId);
      if (!row) return null;
      const steps = row.status === "succeeded" ? toSteps(await repo.getSteps(row.id)) : null;
      const plan =
        row.status === "succeeded" ? await currentPlan(input.userId, input.projectId) : null;
      return toTutorialDTO(row, steps, plan?.id !== row.plan_id);
    },

    /** Queue a tutorial from the current plan. Idempotent while a job is active. */
    async start(input: { userId: string; projectId: string }): Promise<{
      tutorial: TutorialDTO;
      started: boolean;
    }> {
      const project = await requireProject(input.userId, input.projectId);
      const latest = await latestRow(input.userId, input.projectId);
      if (latest && isActiveStatus(latest.status)) {
        return { tutorial: toTutorialDTO(latest, null, false), started: false };
      }
      if (project.status === "generating" || project.status === "analysing") {
        throw new TutorialError(
          "busy",
          "Your design is still being worked on. Try again when it’s done.",
          409,
        );
      }
      const plan = await currentPlan(input.userId, input.projectId);
      if (!plan) {
        throw new TutorialError(
          "no_plan",
          "Make a build plan from your confirmed analysis first.",
          409,
        );
      }
      const planRow = await repo.getPlan(plan.id);
      if (!planRow) throw new TutorialError("no_plan", "The build plan is missing.", 409);

      const since = new Date(now().getTime() - 24 * 60 * 60 * 1000).toISOString();
      if (
        (await repo.countTutorialsSince(input.userId, input.projectId, since)) >=
        MAX_TUTORIALS_PER_PROJECT_PER_DAY
      ) {
        throw new TutorialError(
          "limit_reached",
          `You can write ${MAX_TUTORIALS_PER_PROJECT_PER_DAY} tutorials a day for a project. Please try again tomorrow.`,
          429,
        );
      }

      const learner = await repo.getLearner(input.userId);
      let row: TutorialRow;
      try {
        row = await repo.insertTutorial({
          project_id: input.projectId,
          user_id: input.userId,
          analysis_id: planRow.analysis_id,
          plan_id: planRow.id,
          version: (latest?.version ?? 0) + 1,
          status: "queued",
          provider: provider.name,
          model: provider.model,
          is_mock: provider.isMock,
          schema_version: TUTORIAL_SCHEMA_VERSION,
          illustrator_version: learner.illustratorVersion,
          learner: learner as unknown as Json,
          construction_plan: plan.result as unknown as Json,
        });
      } catch (error) {
        if (error instanceof ActiveTutorialExistsError) {
          const active = await repo.latestTutorial(input.userId, input.projectId);
          if (active) return { tutorial: toTutorialDTO(active, null, false), started: false };
          throw new TutorialError("conflict", "A tutorial is already being written.", 409);
        }
        throw error;
      }
      await repo.setProjectStatus(input.userId, input.projectId, "generating");
      return { tutorial: toTutorialDTO(row, null, false), started: true };
    },

    /** Run a queued job to completion. Never throws; failures are stored on the row. */
    async run(tutorialId: string): Promise<void> {
      let row: TutorialRow | null = null;
      const usage: TokenUsage[] = [];
      try {
        row = await repo.claimTutorial(tutorialId, now().toISOString());
        if (!row) return;

        const planRow = row.plan_id ? await repo.getPlan(row.plan_id) : null;
        const plan = planRow?.result ? constructionPlanSchema.safeParse(planRow.result) : null;
        const analysisRow = planRow ? await repo.getAnalysis(planRow.analysis_id) : null;
        const original = analysisRow?.result
          ? designAnalysisSchema.safeParse(analysisRow.result)
          : null;
        if (!planRow || !plan?.success || !analysisRow || !original?.success) {
          throw new AiError(
            "bad_input",
            "The plan for this tutorial is missing. Please make it again.",
            false,
          );
        }
        const review = readStoredReview(analysisRow.user_corrections);
        if (reviewFingerprint(analysisRow.id, review) !== planRow.analysis_fingerprint) {
          throw new AiError(
            "bad_input",
            "Your analysis changed after the plan was made. Please confirm it again.",
            false,
          );
        }
        const analysis = effectiveAnalysis(original.data, review);
        const project = await repo.getProject(row.user_id, row.project_id);
        if (!project) return;
        const learner = learnerFromRow(row);

        let image: PreparedImage | null = null;
        const primary = await repo.getPrimaryAsset(row.user_id, row.project_id);
        if (primary?.working_path) {
          try {
            const bytes = await storage.download(primary.working_path);
            if (bytes) image = await prepareImageForModel(bytes);
          } catch (error) {
            log("could not load the reference image; writing without it", error);
          }
        }

        let attempts = 0;
        let feedback: string[] | undefined;
        let tutorial: GeneratedTutorial | null = null;
        let model = provider.model;
        while (!tutorial) {
          attempts++;
          await repo.updateTutorial(row.id, { attempts });
          try {
            const out = await provider.write({
              image,
              plan: plan.data,
              analysis,
              learner,
              project: { title: project.title },
              notes: review?.notes ?? "",
              feedback,
            });
            usage.push(...out.usage);
            model = out.model;
            tutorial = buildTutorial(out.output, { plan: plan.data, learner });
          } catch (error) {
            if (error instanceof AiError) usage.push(...error.usage);
            const retryable =
              error instanceof TutorialValidationError ||
              (error instanceof AiError && error.code === "invalid_output");
            if (!retryable || attempts >= MAX_TUTORIAL_ATTEMPTS) {
              if (error instanceof TutorialValidationError) {
                log(`tutorial ${row.id} failed validation`, error.issues);
                throw new AiError(
                  "invalid_output",
                  "We couldn’t write a tutorial that passed our accuracy checks. Please try again.",
                  true,
                );
              }
              throw error;
            }
            feedback =
              error instanceof TutorialValidationError ? error.issues.slice(0, 12) : undefined;
            log(`attempt ${attempts} was rejected; retrying`, error);
          }
        }

        // Diagrams are built from the plan and analysis, not by AI; a problem
        // here leaves a step without a picture rather than failing the job.
        try {
          const visuals = composeStepVisuals({
            steps: tutorial.steps,
            plan: plan.data,
            analysis,
            learner,
          });
          tutorial = {
            ...tutorial,
            steps: tutorial.steps.map((s, i) => ({ ...s, visual: visuals[i] ?? null })),
          };
        } catch (error) {
          log(`could not draw diagrams for ${row.id}`, error);
        }

        await repo.completeTutorial(row.id, tutorial, model);
        await recordUsage(row, usage, "succeeded");
        const current = await repo.getProject(row.user_id, row.project_id);
        if (current?.status === "generating") {
          await repo.setProjectStatus(row.user_id, row.project_id, "ready");
        }
      } catch (error) {
        if (!row) {
          log("could not load job", error);
          return;
        }
        log(`job ${row.id} failed`, error);
        const message =
          error instanceof AiError
            ? error.message
            : "Something went wrong while writing your tutorial. Please try again.";
        try {
          await repo.updateTutorial(row.id, {
            status: "failed",
            error_message: message,
            completed_at: now().toISOString(),
          });
          if (usage.length > 0) await recordUsage(row, usage, "failed");
          const current = await repo.getProject(row.user_id, row.project_id);
          if (current?.status === "generating") {
            await repo.setProjectStatus(
              row.user_id,
              row.project_id,
              await restingStatus(row.user_id, row.project_id),
            );
          }
        } catch (inner) {
          log(`could not record failure for ${row.id}`, inner);
        }
      }
    },
  };
}

export type TutorialService = ReturnType<typeof createTutorialService>;
