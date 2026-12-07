import { randomUUID } from "node:crypto";

import sharp from "sharp";

import type { AnalysisRepository } from "@/lib/analysis/service";
import { ActiveAnalysisExistsError } from "@/lib/analysis/service";
import type { ModelAnalysis } from "@/lib/analysis/schema";
import type { ObjectStorage } from "@/lib/storage/object-storage";
import type {
  DesignAnalysisRow,
  ProjectAssetRow,
  ProjectStatus,
  UsageRecordRow,
} from "@/lib/supabase/database.types";

export const USER = "11111111-1111-4111-8111-111111111111";
export const OTHER = "22222222-2222-4222-8222-222222222222";
export const PROJECT = "33333333-3333-4333-8333-333333333333";
export const ASSET = "44444444-4444-4444-8444-444444444444";

/** Two-colour test design: coral background with a navy square. */
export async function makeDesign(width = 800, height = 600) {
  const square = await sharp({
    create: { width: 200, height: 200, channels: 3, background: "#1D3557" },
  })
    .png()
    .toBuffer();
  return sharp({ create: { width, height, channels: 3, background: "#E4572E" } })
    .composite([{ input: square, left: 100, top: 100 }])
    .webp()
    .toBuffer();
}

/** In-memory stand-ins for Supabase used by analysis service tests. */
export async function memoryAnalysisDeps(opts: { withPrimary?: boolean } = {}) {
  const files = new Map<string, Uint8Array>();
  const project = {
    id: PROJECT,
    user_id: USER,
    status: "uploaded" as ProjectStatus,
    title: "Sunset badge",
    description: "The badge, not the background",
  };
  const assets: ProjectAssetRow[] = [];
  const analyses: DesignAnalysisRow[] = [];
  const usage: Omit<UsageRecordRow, "id" | "created_at">[] = [];

  if (opts.withPrimary !== false) {
    const working = `${USER}/${PROJECT}/${ASSET}/working.webp`;
    files.set(working, await makeDesign());
    assets.push({
      id: ASSET,
      project_id: PROJECT,
      user_id: USER,
      kind: "primary",
      position: 0,
      storage_path: `${USER}/${PROJECT}/${ASSET}/source.png`,
      original_path: null,
      working_path: working,
      thumbnail_path: null,
      original_filename: "badge.png",
      mime_type: "image/png",
      source_format: "png",
      byte_size: 100,
      width: 800,
      height: 600,
      sha256: "x",
      rotation: 0,
      crop: null,
      created_at: "2026-12-01T00:00:00.000Z",
      updated_at: "2026-12-01T00:00:00.000Z",
    } as ProjectAssetRow);
  }

  const storage: ObjectStorage = {
    async createSignedUploadUrl(path) {
      return { signedUrl: `https://storage.test/${path}`, token: "t", path };
    },
    async download(path) {
      return files.get(path) ?? null;
    },
    async upload(path, bytes) {
      files.set(path, bytes);
    },
    async remove(paths) {
      paths.forEach((p) => files.delete(p));
    },
    async list() {
      return [];
    },
    async signedUrls(paths) {
      return Object.fromEntries(paths.map((p) => [p, `https://storage.test/${p}`]));
    },
  };

  let clock = new Date("2026-12-07T10:00:00.000Z").getTime();
  const tick = () => new Date((clock += 1000)).toISOString();

  const repo: AnalysisRepository = {
    async getProject(userId, projectId) {
      return projectId === project.id && userId === project.user_id
        ? {
            id: project.id,
            status: project.status,
            title: project.title,
            description: project.description,
          }
        : null;
    },
    async getPrimaryAsset(userId, projectId) {
      return (
        assets.find(
          (a) => a.user_id === userId && a.project_id === projectId && a.kind === "primary",
        ) ?? null
      );
    },
    async getAsset(userId, assetId) {
      return assets.find((a) => a.user_id === userId && a.id === assetId) ?? null;
    },
    async getSkillLevel() {
      return "beginner";
    },
    async latestAnalysis(userId, projectId) {
      return (
        analyses
          .filter((a) => a.user_id === userId && a.project_id === projectId)
          .sort((a, b) => b.version - a.version)
          .map((a) => ({ ...a }))[0] ?? null
      );
    },
    async hasSucceededAnalysis(userId, projectId) {
      return analyses.some(
        (a) => a.user_id === userId && a.project_id === projectId && a.status === "succeeded",
      );
    },
    async getAnalysis(id) {
      const a = analyses.find((x) => x.id === id);
      return a ? { ...a } : null;
    },
    async claimAnalysis(id, startedAt) {
      // Yield first, so concurrent callers genuinely race like separate requests.
      await new Promise((r) => setTimeout(r, 0));
      const a = analyses.find((x) => x.id === id && x.status === "queued");
      if (!a) return null;
      Object.assign(a, { status: "running", started_at: startedAt, updated_at: tick() });
      return { ...a };
    },
    async countAnalysesSince(userId, projectId, since) {
      return analyses.filter(
        (a) => a.user_id === userId && a.project_id === projectId && a.created_at >= since,
      ).length;
    },
    async insertAnalysis(row) {
      const active = analyses.some(
        (a) => a.project_id === row.project_id && (a.status === "queued" || a.status === "running"),
      );
      if (active) throw new ActiveAnalysisExistsError("one active");
      const ts = tick();
      const full: DesignAnalysisRow = {
        ...row,
        id: randomUUID(),
        result: null,
        overall_confidence: null,
        user_corrections: null,
        confirmed_at: null,
        error_message: null,
        attempts: 0,
        started_at: null,
        completed_at: null,
        created_at: ts,
        updated_at: ts,
      };
      analyses.push(full);
      return { ...full };
    },
    async updateAnalysis(id, patch) {
      const a = analyses.find((x) => x.id === id);
      if (!a) throw new Error("not found");
      Object.assign(a, patch, { updated_at: tick() });
    },
    async setProjectStatus(userId, projectId, status) {
      if (userId === project.user_id && projectId === project.id) project.status = status;
    },
    async recordUsage(row) {
      usage.push(row);
    },
  };

  return {
    repo,
    storage,
    files,
    project,
    assets,
    analyses,
    usage,
    now: () => new Date(clock),
    advance: (ms: number) => (clock += ms),
  };
}

/** A complete, valid model output (pixel boxes for an 800×600 image). */
export function sampleModelOutput(overrides: Partial<ModelAnalysis> = {}): ModelAnalysis {
  return {
    suitability: { verdict: "good", reasons: ["Simple flat shapes."] },
    summary: "A navy square on a coral background.",
    designType: "icon",
    style: { keywords: ["flat", "geometric"], description: "Flat colours, no gradients." },
    canvas: { orientation: "landscape", background: "Solid coral", backgroundHex: "#e4572e" },
    palette: [
      { hex: "#E4572E", name: "Coral", role: "background", usage: "Background" },
      { hex: "e4572e", name: "Coral again", role: "primary", usage: "Duplicate" },
      { hex: "#1D3557", name: "Navy", role: "primary", usage: "Square" },
      { hex: "not-a-colour", name: "Bad", role: "accent", usage: "Invalid" },
    ],
    components: [
      {
        id: "c1",
        name: "Background",
        description: "Coral rectangle filling the artboard.",
        kind: "shape",
        geometry: "rectangle",
        box: { x: -10, y: 0, width: 900, height: 600 },
        layer: 1,
        count: 1,
        symmetry: "none",
        fillHex: "#E4572E",
        strokeHex: null,
        strokeWeight: "none",
        effects: [],
        parentId: null,
        confidence: 1.2,
        uncertainty: null,
      },
      {
        id: "c2",
        name: "Square",
        description: "Navy square.",
        kind: "shape",
        geometry: "rectangle",
        box: { x: 100, y: 100, width: 200, height: 200 },
        layer: 2,
        count: 1,
        symmetry: "none",
        fillHex: "#1d3557",
        strokeHex: null,
        strokeWeight: "none",
        effects: [],
        parentId: "missing",
        confidence: 0.9,
        uncertainty: "  ",
      },
    ],
    typography: [],
    layout: { composition: "Square in the upper left.", symmetry: "none" },
    difficulty: { level: "beginner", estimatedMinutes: 2, reasons: ["Two shapes."] },
    skillsPractised: ["Drawing rectangles"],
    uncertainties: [],
    overallConfidence: 0.95,
    ...overrides,
  };
}
