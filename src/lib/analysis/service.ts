import { AiError } from "@/lib/ai/errors";
import { prepareImageForModel } from "@/lib/ai/image-sizing";
import { estimateCostUsd, sumUsage, type TokenUsage } from "@/lib/ai/pricing";
import { NotFoundError } from "@/lib/projects/asset-service";
import type { ObjectStorage } from "@/lib/storage/object-storage";
import type {
  DesignAnalysisRow,
  ProjectAssetRow,
  ProjectStatus,
  UsageRecordRow,
} from "@/lib/supabase/database.types";

import type { AnalysisProvider } from "./providers/types";
import { ANALYSIS_SCHEMA_VERSION, designAnalysisSchema, normaliseAnalysis } from "./schema";
import { ACTIVE_STATUSES, type AnalysisDTO } from "./types";

/** A job that hasn't finished in this time is assumed lost (e.g. the server stopped). */
export const STALE_AFTER_MS = 10 * 60 * 1000;
/** Guard against runaway cost until plan limits arrive (Phase 13). */
export const MAX_ANALYSES_PER_PROJECT_PER_DAY = 5;
/** Model calls per job: one retry when output fails validation. */
export const MAX_ATTEMPTS = 2;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class AnalysisError extends Error {
  constructor(
    public readonly code: "no_reference" | "limit_reached" | "conflict",
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "AnalysisError";
  }
}

/** Raised by repositories when the one-active-job index rejects an insert. */
export class ActiveAnalysisExistsError extends Error {}

export type NewAnalysisRow = Pick<
  DesignAnalysisRow,
  | "project_id"
  | "user_id"
  | "version"
  | "status"
  | "provider"
  | "model"
  | "is_mock"
  | "schema_version"
  | "asset_id"
  | "asset_fingerprint"
>;

export interface AnalysisRepository {
  getProject(
    userId: string,
    projectId: string,
  ): Promise<{
    id: string;
    status: ProjectStatus;
    title: string;
    description: string | null;
  } | null>;
  getPrimaryAsset(userId: string, projectId: string): Promise<ProjectAssetRow | null>;
  getAsset(userId: string, assetId: string): Promise<ProjectAssetRow | null>;
  getSkillLevel(userId: string): Promise<string | null>;
  latestAnalysis(userId: string, projectId: string): Promise<DesignAnalysisRow | null>;
  hasSucceededAnalysis(userId: string, projectId: string): Promise<boolean>;
  getAnalysis(analysisId: string): Promise<DesignAnalysisRow | null>;
  /** Atomically move a queued job to running; null if it was not queued (already claimed). */
  claimAnalysis(analysisId: string, startedAt: string): Promise<DesignAnalysisRow | null>;
  countAnalysesSince(userId: string, projectId: string, sinceIso: string): Promise<number>;
  insertAnalysis(row: NewAnalysisRow): Promise<DesignAnalysisRow>;
  updateAnalysis(id: string, patch: Partial<DesignAnalysisRow>): Promise<void>;
  setProjectStatus(userId: string, projectId: string, status: ProjectStatus): Promise<void>;
  recordUsage(row: Omit<UsageRecordRow, "id" | "created_at">): Promise<void>;
}

export const fingerprintOf = (asset: Pick<ProjectAssetRow, "id" | "updated_at">) =>
  `${asset.id}:${asset.updated_at}`;

export function toAnalysisDTO(
  row: DesignAnalysisRow,
  currentFingerprint: string | null,
): AnalysisDTO {
  const parsed = row.result ? designAnalysisSchema.safeParse(row.result) : null;
  return {
    id: row.id,
    version: row.version,
    status: row.status,
    isMock: row.is_mock,
    provider: row.provider,
    model: row.model,
    errorMessage: row.error_message,
    createdAt: row.created_at,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    result: parsed?.success ? parsed.data : null,
    outdated:
      row.status === "succeeded" &&
      row.asset_fingerprint !== null &&
      row.asset_fingerprint !== currentFingerprint,
  };
}

export function createAnalysisService(deps: {
  repo: AnalysisRepository;
  storage: ObjectStorage;
  provider: AnalysisProvider;
  now?: () => Date;
  log?: (message: string, detail?: unknown) => void;
}) {
  const { repo, storage, provider } = deps;
  const now = deps.now ?? (() => new Date());
  const log = deps.log ?? ((m, d) => console.error(`[analysis] ${m}`, d));

  async function requireProject(userId: string, projectId: string) {
    const project = UUID.test(projectId) ? await repo.getProject(userId, projectId) : null;
    if (!project) throw new NotFoundError("Project not found");
    return project;
  }

  /** Status to return a project to when its analysis ends without success. */
  async function restingStatus(userId: string, projectId: string): Promise<ProjectStatus> {
    return (await repo.hasSucceededAnalysis(userId, projectId)) ? "analysed" : "uploaded";
  }

  const isStale = (row: DesignAnalysisRow) =>
    ACTIVE_STATUSES.includes(row.status) &&
    now().getTime() - new Date(row.started_at ?? row.created_at).getTime() > STALE_AFTER_MS;

  async function expireIfStale(row: DesignAnalysisRow): Promise<DesignAnalysisRow> {
    if (!isStale(row)) return row;
    const patch = {
      status: "failed" as const,
      error_message: "The analysis took too long and was stopped. Please try again.",
      completed_at: now().toISOString(),
    };
    await repo.updateAnalysis(row.id, patch);
    const project = await repo.getProject(row.user_id, row.project_id);
    if (project?.status === "analysing") {
      await repo.setProjectStatus(
        row.user_id,
        row.project_id,
        await restingStatus(row.user_id, row.project_id),
      );
    }
    return { ...row, ...patch };
  }

  async function recordUsage(row: DesignAnalysisRow, usage: TokenUsage[], outcome: string) {
    const totals = sumUsage(usage);
    try {
      await repo.recordUsage({
        user_id: row.user_id,
        kind: "design_analysis",
        quantity: 1,
        provider: provider.name,
        model: usage.at(-1)?.model ?? provider.model,
        is_mock: provider.isMock,
        input_tokens: totals.inputTokens,
        output_tokens: totals.outputTokens,
        estimated_cost_usd: provider.isMock ? 0 : estimateCostUsd(usage),
        project_id: row.project_id,
        metadata: { analysis_id: row.id, outcome, calls: usage.length },
      });
    } catch (error) {
      log("could not record usage", error);
    }
  }

  return {
    /** Latest analysis for a project (expiring a lost job first). */
    async getLatest(input: { userId: string; projectId: string }): Promise<AnalysisDTO | null> {
      await requireProject(input.userId, input.projectId);
      const latest = await repo.latestAnalysis(input.userId, input.projectId);
      if (!latest) return null;
      const row = await expireIfStale(latest);
      const primary = await repo.getPrimaryAsset(input.userId, input.projectId);
      return toAnalysisDTO(row, primary ? fingerprintOf(primary) : null);
    },

    /**
     * Queue an analysis of the project's main reference. Idempotent while a
     * job is active: returns that job instead of starting another.
     */
    async start(input: { userId: string; projectId: string }): Promise<{
      analysis: AnalysisDTO;
      started: boolean;
    }> {
      const project = await requireProject(input.userId, input.projectId);
      if (project.status === "generating") {
        throw new AnalysisError(
          "conflict",
          "Your build plan or tutorial is being made. You can re-analyse when it’s done.",
          409,
        );
      }
      const primary = await repo.getPrimaryAsset(input.userId, input.projectId);
      if (!primary?.working_path) {
        throw new AnalysisError("no_reference", "Upload a main reference image first.", 409);
      }
      const fingerprint = fingerprintOf(primary);

      const latestRow = await repo.latestAnalysis(input.userId, input.projectId);
      const latest = latestRow ? await expireIfStale(latestRow) : null;
      if (latest && ACTIVE_STATUSES.includes(latest.status)) {
        return { analysis: toAnalysisDTO(latest, fingerprint), started: false };
      }

      const since = new Date(now().getTime() - 24 * 60 * 60 * 1000).toISOString();
      const recent = await repo.countAnalysesSince(input.userId, input.projectId, since);
      if (recent >= MAX_ANALYSES_PER_PROJECT_PER_DAY) {
        throw new AnalysisError(
          "limit_reached",
          `You can analyse a project ${MAX_ANALYSES_PER_PROJECT_PER_DAY} times a day. Please try again tomorrow.`,
          429,
        );
      }

      let row: DesignAnalysisRow;
      try {
        row = await repo.insertAnalysis({
          project_id: input.projectId,
          user_id: input.userId,
          version: (latest?.version ?? 0) + 1,
          status: "queued",
          provider: provider.name,
          model: provider.model,
          is_mock: provider.isMock,
          schema_version: ANALYSIS_SCHEMA_VERSION,
          asset_id: primary.id,
          asset_fingerprint: fingerprint,
        });
      } catch (error) {
        if (error instanceof ActiveAnalysisExistsError) {
          const active = await repo.latestAnalysis(input.userId, input.projectId);
          if (active) return { analysis: toAnalysisDTO(active, fingerprint), started: false };
          throw new AnalysisError("conflict", "An analysis is already running.", 409);
        }
        throw error;
      }
      await repo.setProjectStatus(input.userId, input.projectId, "analysing");
      return { analysis: toAnalysisDTO(row, fingerprint), started: true };
    },

    /** Run a queued job to completion. Never throws; failures are stored on the row. */
    async run(analysisId: string): Promise<void> {
      let row: DesignAnalysisRow | null = null;
      const usage: TokenUsage[] = [];
      try {
        row = await repo.claimAnalysis(analysisId, now().toISOString());
        if (!row) return; // unknown, or another runner already took it

        const asset = row.asset_id ? await repo.getAsset(row.user_id, row.asset_id) : null;
        if (!asset?.working_path) {
          throw new AiError(
            "bad_input",
            "The reference image was removed. Please upload it again.",
            false,
          );
        }
        const bytes = await storage.download(asset.working_path);
        if (!bytes) {
          throw new AiError(
            "bad_input",
            "The reference image is missing. Please upload it again.",
            false,
          );
        }
        const image = await prepareImageForModel(bytes);
        const project = await repo.getProject(row.user_id, row.project_id);
        if (!project) return; // deleted meanwhile
        const skillLevel = await repo.getSkillLevel(row.user_id);

        let attempts = 0;
        let result: ReturnType<typeof normaliseAnalysis> | null = null;
        let model = provider.model;
        while (!result) {
          attempts++;
          await repo.updateAnalysis(row.id, { attempts });
          try {
            const out = await provider.analyse({
              image,
              project: { title: project.title, description: project.description },
              learner: { skillLevel },
            });
            usage.push(...out.usage);
            model = out.model;
            try {
              result = normaliseAnalysis(out.output, image);
            } catch (cause) {
              throw new AiError(
                "invalid_output",
                "The analysis came back in an unexpected shape.",
                true,
                { cause },
              );
            }
          } catch (error) {
            if (error instanceof AiError) usage.push(...error.usage);
            const retry =
              error instanceof AiError &&
              error.code === "invalid_output" &&
              attempts < MAX_ATTEMPTS;
            if (!retry) throw error;
            log(`attempt ${attempts} returned invalid output; retrying`, error);
          }
        }

        await repo.updateAnalysis(row.id, {
          status: "succeeded",
          result,
          overall_confidence: result.overallConfidence,
          model,
          error_message: null,
          completed_at: now().toISOString(),
        });
        await recordUsage(row, usage, "succeeded");
        const current = await repo.getProject(row.user_id, row.project_id);
        if (current?.status === "analysing") {
          await repo.setProjectStatus(row.user_id, row.project_id, "analysed");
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
            : "Something went wrong while analysing your design. Please try again.";
        try {
          await repo.updateAnalysis(row.id, {
            status: "failed",
            error_message: message,
            completed_at: now().toISOString(),
          });
          if (usage.length > 0) await recordUsage(row, usage, "failed");
          const current = await repo.getProject(row.user_id, row.project_id);
          if (current?.status === "analysing") {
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

export type AnalysisService = ReturnType<typeof createAnalysisService>;
