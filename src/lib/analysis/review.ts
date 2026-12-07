/**
 * Learner review of an analysis (Phase 6). The learner can rename, recolour,
 * remove and add parts, fix colours and text, and leave notes for the plan.
 * The AI's original result is kept unchanged; the corrected analysis is
 * stored alongside it in `design_analyses.user_corrections`.
 */
import { z } from "zod";

import {
  COLOUR_ROLES,
  FONT_CATEGORIES,
  GEOMETRIES,
  designAnalysisSchema,
  normaliseHex,
  type AnalysisComponent,
  type DesignAnalysis,
} from "./schema";

const hexInput = z
  .string()
  .nullable()
  .transform((v, ctx) => {
    if (v === null || v.trim() === "") return null;
    const hex = normaliseHex(v);
    if (!hex) {
      ctx.addIssue({ code: "custom", message: "Use a colour like #1D3557" });
      return z.NEVER;
    }
    return hex;
  });

const name = (max: number) => z.string().trim().min(1, "Give it a name").max(max);

/** What the review screen sends. */
export const reviewInputSchema = z.object({
  analysisId: z.uuid(),
  components: z
    .array(
      z.object({
        /** Existing part id, or null for a part the learner added. */
        id: z.string().max(20).nullable(),
        name: name(80),
        description: z.string().trim().max(500).default(""),
        geometry: z.enum(GEOMETRIES),
        count: z.number().int().min(1).max(500),
        fillHex: hexInput,
        strokeHex: hexInput,
      }),
    )
    .min(1, "Keep at least one part")
    .max(30, "A design can have at most 30 parts"),
  palette: z.array(z.object({ hex: hexInput, name: name(60), role: z.enum(COLOUR_ROLES) })).max(12),
  typography: z
    .array(
      z.object({
        /** Index in the analysis' typography, or null for added text. */
        index: z.number().int().min(0).max(9).nullable(),
        text: z.string().trim().min(1, "Enter the text").max(300),
        fontCategory: z.enum(FONT_CATEGORIES),
      }),
    )
    .max(10),
  notes: z.string().trim().max(500).default(""),
});
export type ReviewInput = z.input<typeof reviewInputSchema>;
type ParsedReview = z.output<typeof reviewInputSchema>;

/** What is stored in `user_corrections`. */
export const storedReviewSchema = z.object({
  schemaVersion: z.literal(1),
  analysis: designAnalysisSchema,
  notes: z.string().max(500),
  editedAt: z.string(),
});
export type StoredReview = z.infer<typeof storedReviewSchema>;

export class ReviewInputError extends Error {}

const sameComponent = (a: AnalysisComponent, b: Omit<AnalysisComponent, "box">) =>
  a.name === b.name &&
  a.description === b.description &&
  a.geometry === b.geometry &&
  a.count === b.count &&
  a.fillHex === b.fillHex &&
  a.strokeHex === b.strokeHex;

/**
 * Apply the learner's review to the analysis they were shown (the AI's
 * original, or their previous review). Fields the screen doesn't edit (boxes,
 * layers, confidence) come from that base, so the browser can't alter them.
 * Throws ReviewInputError for unknown ids.
 */
export function applyReview(original: DesignAnalysis, input: ParsedReview): DesignAnalysis {
  const byId = new Map(original.components.map((c) => [c.id, c]));
  const used = new Set<string>();
  let nextLayer = Math.max(0, ...original.components.map((c) => c.layer)) + 1;
  let nextUserId = 1;
  const newId = () => {
    while (byId.has(`u${nextUserId}`) || used.has(`u${nextUserId}`)) nextUserId++;
    return `u${nextUserId}`;
  };

  const components: AnalysisComponent[] = input.components.map((c) => {
    const strokeWeight = (prev: AnalysisComponent["strokeWeight"] | undefined) =>
      c.strokeHex === null ? "none" : prev && prev !== "none" ? prev : "medium";
    const kind = (prev: AnalysisComponent["kind"] | undefined) =>
      c.geometry === "text"
        ? "text"
        : prev && prev !== "text"
          ? prev
          : c.geometry.startsWith("freeform")
            ? "path"
            : "shape";

    if (c.id === null) {
      const id = newId();
      used.add(id);
      return {
        id,
        name: c.name,
        description: c.description || "Added by you.",
        kind: kind(undefined),
        geometry: c.geometry,
        box: null,
        layer: nextLayer++,
        count: c.count,
        symmetry: "none",
        fillHex: c.fillHex,
        strokeHex: c.strokeHex,
        strokeWeight: strokeWeight(undefined),
        effects: [],
        parentId: null,
        confidence: 1,
        uncertainty: null,
        userAdded: true,
      };
    }

    const prev = byId.get(c.id);
    if (!prev) throw new ReviewInputError(`Unknown part "${c.id}"`);
    if (used.has(c.id)) throw new ReviewInputError(`Part "${c.id}" appears twice`);
    used.add(c.id);
    const next: AnalysisComponent = {
      ...prev,
      name: c.name,
      description: c.description || prev.description,
      geometry: c.geometry,
      kind: kind(prev.kind),
      count: c.count,
      fillHex: c.fillHex,
      strokeHex: c.strokeHex,
      strokeWeight: strokeWeight(prev.strokeWeight),
    };
    if (!sameComponent(prev, next)) {
      next.userEdited = true;
      next.confidence = 1; // the learner has confirmed what this part is
      next.uncertainty = null;
    }
    return next;
  });
  for (const c of components) if (c.parentId && !used.has(c.parentId)) c.parentId = null;

  const usageByHex = new Map(original.palette.map((p) => [p.hex, p.usage]));
  const seen = new Set<string>();
  const palette = input.palette
    .filter((p): p is typeof p & { hex: string } => {
      if (!p.hex || seen.has(p.hex)) return false;
      seen.add(p.hex);
      return true;
    })
    .map((p) => ({
      hex: p.hex,
      name: p.name,
      role: p.role,
      usage: usageByHex.get(p.hex) ?? "Added by you.",
    }));

  const typography = input.typography.map((t) => {
    const prev = t.index === null ? undefined : original.typography[t.index];
    if (t.index !== null && !prev) throw new ReviewInputError(`Unknown text item ${t.index}`);
    if (!prev) {
      return {
        text: t.text,
        role: "label" as const,
        fontCategory: t.fontCategory,
        styleDescription: "Added by you.",
        similarFonts: [],
        colourHex: null,
        componentId: null,
        confidence: 1,
      };
    }
    const changed = prev.text !== t.text || prev.fontCategory !== t.fontCategory;
    return {
      ...prev,
      text: t.text,
      fontCategory: t.fontCategory,
      // Font suggestions belong to the old category.
      similarFonts: prev.fontCategory === t.fontCategory ? prev.similarFonts : [],
      componentId: prev.componentId && used.has(prev.componentId) ? prev.componentId : null,
      confidence: changed ? 1 : prev.confidence,
    };
  });

  return designAnalysisSchema.parse({ ...original, components, palette, typography });
}

/** Parse stored corrections; anything invalid is ignored (it was user-writable). */
export function readStoredReview(value: unknown): StoredReview | null {
  if (value === null || value === undefined) return null;
  const parsed = storedReviewSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** The analysis later stages should use: the learner's version if there is one. */
export function effectiveAnalysis(
  original: DesignAnalysis,
  review: StoredReview | null,
): DesignAnalysis {
  return review?.analysis ?? original;
}

/** JSON with sorted keys, so the same content always gives the same text (jsonb reorders keys). */
function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/** 53-bit string hash (cyrb53). Used for change detection, not security. */
function hash53(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** Identifies the exact analysis content a plan was built from. */
export const reviewFingerprint = (analysisId: string, review: StoredReview | null) =>
  `${analysisId}:${
    review
      ? hash53(stableStringify({ analysis: review.analysis, notes: review.notes }))
      : "original"
  }`;

/** Initial form values for the review screen. */
export function reviewFormValues(
  analysisId: string,
  analysis: DesignAnalysis,
  notes: string,
): ReviewInput {
  return {
    analysisId,
    components: [...analysis.components]
      .sort((a, b) => a.layer - b.layer)
      .map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        geometry: c.geometry,
        count: c.count,
        fillHex: c.fillHex,
        strokeHex: c.strokeHex,
      })),
    palette: analysis.palette.map((p) => ({ hex: p.hex, name: p.name, role: p.role })),
    typography: analysis.typography.map((t, index) => ({
      index,
      text: t.text,
      fontCategory: t.fontCategory,
    })),
    notes,
  };
}
