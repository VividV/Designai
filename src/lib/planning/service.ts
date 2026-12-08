import { AiError } from "@/lib/ai/errors";
import { prepareImageForModel, type PreparedImage } from "@/lib/ai/image-sizing";
import { estimateCostUsd, sumUsage, type TokenUsage } from "@/lib/ai/pricing";
import {
  applyReview,
  effectiveAnalysis,
  readStoredReview,
  reviewFingerprint,
  reviewInputSchema,
  ReviewInputError,
  type StoredReview,
} from "@/lib/analysis/review";
import { designAnalysisSchema, type DesignAnalysis } from "@/lib/analysis/schema";
import { fingerprintOf } from "@/lib/analysis/service";
import { NotFoundError } from "@/lib/projects/asset-service";
import type { ObjectStorage } from "@/lib/storage/object-storage";
import type {
  ConstructionPlanRow,
  DesignAnalysisRow,
  ProjectAssetRow,
  ProjectStatus,
  UsageRecordRow,
} from "@/lib/supabase/database.types";

import type { PlanProvider } from "./providers/types";
import { constructionPlanSchema, PLAN_SCHEMA_VERSION, type ConstructionPlan } from "./schema";
import type { PlanDTO, ReviewDTO, ReviewLock } from "./types";
import { buildPlan, PlanValidationError, type PlanLearner } from "./validate";

export const PLAN_STALE_AFTER_MS = 10 * 60 * 1000;
/** Guard against runaway cost until plan limits arrive (Phase 13). */
export const MAX_PLANS_PER_PROJECT_PER_DAY = 5;
/** Model calls per job: one corrected retry when output fails validation. */
/** Statuses a review change sends back to "analysed": the plan must be confirmed again. */
const RESET_ON_REVIEW_CHANGE = new Set<ProjectStatus>(["planned", "ready"]);

export const MAX_PLAN_ATTEMPTS = 2;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ACTIVE = ["queued", "running"] as const;
const isActiveStatus = (s: string) => (ACTIVE as readonly string[]).includes(s);

export type PlanningErrorCode =
  "no_analysis" | "outdated" | "busy" | "invalid" | "limit_reached" | "conflict";

export class PlanningError extends Error {
  constructor(
    public readonly code: PlanningErrorCode,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "PlanningError";
  }
}

/** Raised by repositories when the one-active-plan index rejects an insert. */
export class ActivePlanExistsError extends Error {}

export type NewPlanRow = Pick<
  ConstructionPlanRow,
  | "project_id"
  | "user_id"
  | "analysis_id"
  | "analysis_fingerprint"
  | "version"
  | "status"
  | "provider"
  | "model"
  | "is_mock"
  | "schema_version"
>;

export interface PlanningRepository {
  getProject(
    userId: string,
    projectId: string,
  ): Promise<{ id: string; status: ProjectStatus; title: string } | null>;
  getPrimaryAsset(userId: string, projectId: string): Promise<ProjectAssetRow | null>;
  getLearner(userId: string): Promise<PlanLearner>;
  latestAnalysis(userId: string, projectId: string): Promise<DesignAnalysisRow | null>;
  getAnalysis(analysisId: string): Promise<DesignAnalysisRow | null>;
  saveReview(
    analysisId: string,
    patch: Pick<DesignAnalysisRow, "user_corrections" | "confirmed_at">,
  ): Promise<void>;
  latestPlan(userId: string, projectId: string): Promise<ConstructionPlanRow | null>;
  hasSucceededPlan(userId: string, projectId: string): Promise<boolean>;
  claimPlan(planId: string, startedAt: string): Promise<ConstructionPlanRow | null>;
  countPlansSince(userId: string, projectId: string, sinceIso: string): Promise<number>;
  insertPlan(row: NewPlanRow): Promise<ConstructionPlanRow>;
  updatePlan(id: string, patch: Partial<ConstructionPlanRow>): Promise<void>;
  setProjectStatus(userId: string, projectId: string, status: ProjectStatus): Promise<void>;
  recordUsage(row: Omit<UsageRecordRow, "id" | "created_at">): Promise<void>;
}

/** The analysis a review applies to, with the learner's stored corrections. */
type ReviewState = {
  row: DesignAnalysisRow;
  original: DesignAnalysis;
  review: StoredReview | null;
  outdated: boolean;
};

export function toPlanDTO(row: ConstructionPlanRow, currentFingerprint: string | null): PlanDTO {
  const parsed = row.result ? constructionPlanSchema.safeParse(row.result) : null;
  return {
    id: row.id,
    version: row.version,
    status: row.status,
    isMock: row.is_mock,
    model: row.model,
    errorMessage: row.error_message,
    createdAt: row.created_at,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    result: parsed?.success ? parsed.data : null,
    outdated: row.status === "succeeded" && row.analysis_fingerprint !== currentFingerprint,
  };
}

export function createPlanningService(deps: {
  repo: PlanningRepository;
  storage: ObjectStorage;
  provider: PlanProvider;
  now?: () => Date;
  log?: (message: string, detail?: unknown) => void;
}) {
  const { repo, storage, provider } = deps;
  const now = deps.now ?? (() => new Date());
  const log = deps.log ?? ((m, d) => console.error(`[planning] ${m}`, d));

  async function requireProject(userId: string, projectId: string) {
    const project = UUID.test(projectId) ? await repo.getProject(userId, projectId) : null;
    if (!project) throw new NotFoundError("Project not found");
    return project;
  }

  /** Latest analysis, if it succeeded, with the learner's review. */
  async function reviewState(userId: string, projectId: string): Promise<ReviewState | null> {
    const row = await repo.latestAnalysis(userId, projectId);
    if (!row || row.status !== "succeeded" || !row.result) return null;
    const original = designAnalysisSchema.safeParse(row.result);
    if (!original.success) return null;
    const primary = await repo.getPrimaryAsset(userId, projectId);
    return {
      row,
      original: original.data,
      review: readStoredReview(row.user_corrections),
      outdated:
        row.asset_fingerprint !== null &&
        row.asset_fingerprint !== (primary ? fingerprintOf(primary) : null),
    };
  }

  async function requireReviewState(userId: string, projectId: string) {
    const state = await reviewState(userId, projectId);
    if (!state) {
      throw new PlanningError("no_analysis", "Analyse your design before reviewing it.", 409);
    }
    return state;
  }

  const currentFingerprint = (state: ReviewState | null) =>
    state ? reviewFingerprint(state.row.id, state.review) : null;

  async function restingStatus(userId: string, projectId: string): Promise<ProjectStatus> {
    return (await repo.hasSucceededPlan(userId, projectId)) ? "planned" : "analysed";
  }

  const isStale = (row: ConstructionPlanRow) =>
    isActiveStatus(row.status) &&
    now().getTime() - new Date(row.started_at ?? row.created_at).getTime() > PLAN_STALE_AFTER_MS;

  async function expireIfStale(row: ConstructionPlanRow): Promise<ConstructionPlanRow> {
    if (!isStale(row)) return row;
    const patch = {
      status: "failed" as const,
      error_message: "Planning took too long and was stopped. Please try again.",
      completed_at: now().toISOString(),
    };
    await repo.updatePlan(row.id, patch);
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

  async function latestPlanRow(userId: string, projectId: string) {
    const row = await repo.latestPlan(userId, projectId);
    return row ? expireIfStale(row) : null;
  }

  async function recordUsage(row: ConstructionPlanRow, usage: TokenUsage[], outcome: string) {
    const totals = sumUsage(usage);
    try {
      await repo.recordUsage({
        user_id: row.user_id,
        kind: "construction_plan",
        quantity: 1,
        provider: provider.name,
        model: usage.at(-1)?.model ?? provider.model,
        is_mock: provider.isMock,
        input_tokens: totals.inputTokens,
        output_tokens: totals.outputTokens,
        estimated_cost_usd: provider.isMock ? 0 : estimateCostUsd(usage),
        project_id: row.project_id,
        metadata: { plan_id: row.id, outcome, calls: usage.length },
      });
    } catch (error) {
      log("could not record usage", error);
    }
  }

  function lockFor(state: ReviewState, status: ProjectStatus): ReviewLock {
    if (status === "generating") return "planning";
    if (state.outdated) return "outdated";
    return null;
  }

  function toReviewDTO(state: ReviewState, status: ProjectStatus): ReviewDTO {
    return {
      analysisId: state.row.id,
      analysisVersion: state.row.version,
      isMock: state.row.is_mock,
      original: state.original,
      analysis: effectiveAnalysis(state.original, state.review),
      notes: state.review?.notes ?? "",
      edited: state.review !== null,
      editedAt: state.review?.editedAt ?? null,
      confirmedAt: state.row.confirmed_at,
      lock: lockFor(state, status),
    };
  }

  /** Validate and store the learner's review. Clears any earlier confirmation. */
  async function storeReview(
    userId: string,
    projectId: string,
    rawInput: unknown,
  ): Promise<{ state: ReviewState; project: { status: ProjectStatus } }> {
    const project = await requireProject(userId, projectId);
    const parsed = reviewInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new PlanningError(
        "invalid",
        parsed.error.issues[0]?.message ?? "Check your changes and try again.",
        400,
      );
    }
    const state = await requireReviewState(userId, projectId);
    if (parsed.data.analysisId !== state.row.id) {
      throw new PlanningError(
        "conflict",
        "Your design was re-analysed. Reload the page to review the new analysis.",
        409,
      );
    }
    const lock = lockFor(state, project.status);
    if (lock === "planning") {
      throw new PlanningError(
        "busy",
        "Your build plan or tutorial is being made. Try again when it’s done.",
        409,
      );
    }
    if (lock === "outdated") {
      throw new PlanningError(
        "outdated",
        "Your reference image changed after this analysis. Re-analyse it first.",
        409,
      );
    }

    let analysis: DesignAnalysis;
    try {
      analysis = applyReview(effectiveAnalysis(state.original, state.review), parsed.data);
    } catch (error) {
      if (error instanceof ReviewInputError) {
        throw new PlanningError("invalid", "Reload the page and try again.", 400);
      }
      throw new PlanningError(
        "invalid",
        "Some of your changes couldn’t be saved. Check them and try again.",
        400,
      );
    }
    const review: StoredReview = {
      schemaVersion: 1,
      analysis,
      notes: parsed.data.notes,
      editedAt: now().toISOString(),
    };
    await repo.saveReview(state.row.id, { user_corrections: review, confirmed_at: null });
    const reset = RESET_ON_REVIEW_CHANGE.has(project.status);
    if (reset) {
      // The existing plan (and any tutorial from it) no longer matches; confirm again.
      await repo.setProjectStatus(userId, projectId, "analysed");
    }
    return {
      state: { ...state, review, row: { ...state.row, confirmed_at: null } },
      project: { status: reset ? "analysed" : project.status },
    };
  }

  return {
    /** Review screen data; null when there is no successful analysis yet. */
    async getReview(input: { userId: string; projectId: string }): Promise<ReviewDTO | null> {
      const project = await requireProject(input.userId, input.projectId);
      await latestPlanRow(input.userId, input.projectId); // expire a lost plan job first
      const state = await reviewState(input.userId, input.projectId);
      if (!state) return null;
      const status =
        (await repo.getProject(input.userId, input.projectId))?.status ?? project.status;
      return toReviewDTO(state, status);
    },

    async saveReview(input: { userId: string; projectId: string; review: unknown }) {
      const { state, project } = await storeReview(input.userId, input.projectId, input.review);
      return toReviewDTO(state, project.status);
    },

    /** Discard the learner's edits and go back to the AI's analysis. */
    async resetReview(input: { userId: string; projectId: string; analysisId: string }) {
      const project = await requireProject(input.userId, input.projectId);
      const state = await requireReviewState(input.userId, input.projectId);
      if (state.row.id !== input.analysisId) {
        throw new PlanningError("conflict", "Your design was re-analysed. Reload the page.", 409);
      }
      if (project.status === "generating") {
        throw new PlanningError(
          "busy",
          "Your build plan or tutorial is being made. Try again when it’s done.",
          409,
        );
      }
      await repo.saveReview(state.row.id, { user_corrections: null, confirmed_at: null });
      const reset = RESET_ON_REVIEW_CHANGE.has(project.status);
      if (reset) await repo.setProjectStatus(input.userId, input.projectId, "analysed");
      const status = reset ? "analysed" : project.status;
      return toReviewDTO(
        { ...state, review: null, row: { ...state.row, confirmed_at: null } },
        status,
      );
    },

    async getLatestPlan(input: { userId: string; projectId: string }): Promise<PlanDTO | null> {
      await requireProject(input.userId, input.projectId);
      const row = await latestPlanRow(input.userId, input.projectId);
      if (!row) return null;
      const state = await reviewState(input.userId, input.projectId);
      return toPlanDTO(row, currentFingerprint(state));
    },

    /**
     * Confirm the analysis (saving the review first, if given) and queue a
     * plan. Idempotent while a plan job is active.
     */
    async start(input: { userId: string; projectId: string; review?: unknown }): Promise<{
      plan: PlanDTO;
      started: boolean;
    }> {
      await requireProject(input.userId, input.projectId);
      const active = await latestPlanRow(input.userId, input.projectId);
      if (active && isActiveStatus(active.status)) {
        const state = await reviewState(input.userId, input.projectId);
        return { plan: toPlanDTO(active, currentFingerprint(state)), started: false };
      }
      // No plan job is running, so another job (a tutorial) holds the project.
      const status = (await repo.getProject(input.userId, input.projectId))?.status;
      if (status === "generating" || status === "analysing") {
        throw new PlanningError(
          "busy",
          "Your design is still being worked on. Try again when it’s done.",
          409,
        );
      }

      let state: ReviewState;
      if (input.review !== undefined) {
        state = (await storeReview(input.userId, input.projectId, input.review)).state;
      } else {
        state = await requireReviewState(input.userId, input.projectId);
        if (state.outdated) {
          throw new PlanningError(
            "outdated",
            "Your reference image changed after this analysis. Re-analyse it first.",
            409,
          );
        }
      }

      const since = new Date(now().getTime() - 24 * 60 * 60 * 1000).toISOString();
      const recent = await repo.countPlansSince(input.userId, input.projectId, since);
      if (recent >= MAX_PLANS_PER_PROJECT_PER_DAY) {
        throw new PlanningError(
          "limit_reached",
          `You can make ${MAX_PLANS_PER_PROJECT_PER_DAY} build plans a day for a project. Please try again tomorrow.`,
          429,
        );
      }

      const fingerprint = reviewFingerprint(state.row.id, state.review);
      await repo.saveReview(state.row.id, {
        user_corrections: state.review,
        confirmed_at: now().toISOString(),
      });

      let row: ConstructionPlanRow;
      try {
        row = await repo.insertPlan({
          project_id: input.projectId,
          user_id: input.userId,
          analysis_id: state.row.id,
          analysis_fingerprint: fingerprint,
          version: (active?.version ?? 0) + 1,
          status: "queued",
          provider: provider.name,
          model: provider.model,
          is_mock: provider.isMock,
          schema_version: PLAN_SCHEMA_VERSION,
        });
      } catch (error) {
        if (error instanceof ActivePlanExistsError) {
          const current = await repo.latestPlan(input.userId, input.projectId);
          if (current) return { plan: toPlanDTO(current, fingerprint), started: false };
          throw new PlanningError("conflict", "A plan is already being made.", 409);
        }
        throw error;
      }
      await repo.setProjectStatus(input.userId, input.projectId, "generating");
      return { plan: toPlanDTO(row, fingerprint), started: true };
    },

    /** Run a queued plan job to completion. Never throws; failures are stored on the row. */
    async run(planId: string): Promise<void> {
      let row: ConstructionPlanRow | null = null;
      const usage: TokenUsage[] = [];
      try {
        row = await repo.claimPlan(planId, now().toISOString());
        if (!row) return; // unknown, or another runner already took it

        const analysisRow = await repo.getAnalysis(row.analysis_id);
        const original = analysisRow?.result
          ? designAnalysisSchema.safeParse(analysisRow.result)
          : null;
        if (!analysisRow || !original?.success) {
          throw new AiError(
            "bad_input",
            "The analysis for this plan is missing. Please re-analyse.",
            false,
          );
        }
        const review = readStoredReview(analysisRow.user_corrections);
        if (reviewFingerprint(analysisRow.id, review) !== row.analysis_fingerprint) {
          throw new AiError(
            "bad_input",
            "Your review changed while the plan was queued. Please confirm it again.",
            false,
          );
        }
        const analysis = effectiveAnalysis(original.data, review);
        const project = await repo.getProject(row.user_id, row.project_id);
        if (!project) return; // deleted meanwhile
        const learner = await repo.getLearner(row.user_id);

        // The image helps with placement and style, but the plan can be made without it.
        let image: PreparedImage | null = null;
        const primary = await repo.getPrimaryAsset(row.user_id, row.project_id);
        if (primary?.working_path) {
          try {
            const bytes = await storage.download(primary.working_path);
            if (bytes) image = await prepareImageForModel(bytes);
          } catch (error) {
            log("could not load the reference image; planning without it", error);
          }
        }

        let attempts = 0;
        let feedback: string[] | undefined;
        let plan: ConstructionPlan | null = null;
        let model = provider.model;
        while (!plan) {
          attempts++;
          await repo.updatePlan(row.id, { attempts });
          try {
            const out = await provider.plan({
              image,
              analysis,
              learner,
              project: { title: project.title },
              notes: review?.notes ?? "",
              feedback,
            });
            usage.push(...out.usage);
            model = out.model;
            plan = buildPlan(out.output, { analysis, learner });
          } catch (error) {
            if (error instanceof AiError) usage.push(...error.usage);
            const retryable =
              error instanceof PlanValidationError ||
              (error instanceof AiError && error.code === "invalid_output");
            if (!retryable || attempts >= MAX_PLAN_ATTEMPTS) {
              if (error instanceof PlanValidationError) {
                log(`plan ${row.id} failed validation`, error.issues);
                throw new AiError(
                  "invalid_output",
                  "We couldn’t make a reliable build plan for this design. Please try again, or simplify the parts in your review.",
                  true,
                );
              }
              throw error;
            }
            feedback = error instanceof PlanValidationError ? error.issues.slice(0, 10) : undefined;
            log(`attempt ${attempts} was rejected; retrying`, error);
          }
        }

        await repo.updatePlan(row.id, {
          status: "succeeded",
          result: plan,
          model,
          error_message: null,
          completed_at: now().toISOString(),
        });
        await recordUsage(row, usage, "succeeded");
        const current = await repo.getProject(row.user_id, row.project_id);
        if (current?.status === "generating") {
          await repo.setProjectStatus(row.user_id, row.project_id, "planned");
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
            : "Something went wrong while planning your build. Please try again.";
        try {
          await repo.updatePlan(row.id, {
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

export type PlanningService = ReturnType<typeof createPlanningService>;
