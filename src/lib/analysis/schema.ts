import { z } from "zod";

/**
 * Design analysis contract.
 *
 * `modelAnalysisSchema` is what the model must return (sent as the structured
 * output format). It is deliberately lenient about lengths and counts so a
 * cosmetic overrun never fails a paid request; `normaliseAnalysis` then trims,
 * clamps and converts pixel boxes into the strict `DesignAnalysis` we store.
 */

export const ANALYSIS_SCHEMA_VERSION = 1;

export const DESIGN_TYPES = [
  "logo",
  "icon",
  "illustration",
  "pattern",
  "typography",
  "poster",
  "badge",
  "character",
  "social_graphic",
  "packaging",
  "other",
] as const;

export const COLOUR_ROLES = [
  "background",
  "primary",
  "secondary",
  "accent",
  "outline",
  "text",
  "shadow",
  "highlight",
] as const;

export const COMPONENT_KINDS = ["shape", "path", "text", "group", "pattern", "effect"] as const;

export const GEOMETRIES = [
  "rectangle",
  "rounded_rectangle",
  "ellipse",
  "polygon",
  "star",
  "line",
  "freeform_curve",
  "freeform_angular",
  "compound",
  "text",
  "mixed",
] as const;

export const SYMMETRIES = [
  "none",
  "mirror_vertical_axis",
  "mirror_horizontal_axis",
  "radial",
] as const;
export const STROKE_WEIGHTS = ["none", "thin", "medium", "thick"] as const;
export const FONT_CATEGORIES = [
  "sans_serif",
  "serif",
  "script",
  "display",
  "handwritten",
  "monospace",
] as const;
export const DIFFICULTY_LEVELS = ["beginner", "intermediate", "advanced"] as const;
export const SUITABILITY = ["good", "challenging", "unsuitable"] as const;

const confidence = z.number().describe("0 (guess) to 1 (certain)");
const hex = z.string().describe('Hex colour like "#E4572E"');

const pixelBox = z
  .object({
    x: z.number().describe("Left edge in pixels"),
    y: z.number().describe("Top edge in pixels"),
    width: z.number(),
    height: z.number(),
  })
  .describe("Bounding box in pixels of the image as you see it, origin top-left");

export const modelAnalysisSchema = z.object({
  suitability: z.object({
    verdict: z.enum(SUITABILITY),
    reasons: z.array(z.string()).describe("Plain-English reasons, at most 4"),
  }),
  summary: z.string().describe("One or two sentences describing the design"),
  designType: z.enum(DESIGN_TYPES),
  style: z.object({
    keywords: z.array(z.string()).describe("Up to 6 style words, e.g. flat, geometric, retro"),
    description: z.string(),
  }),
  canvas: z.object({
    orientation: z.enum(["square", "landscape", "portrait"]),
    background: z.string().describe("What is behind the artwork"),
    backgroundHex: hex.nullable(),
  }),
  palette: z
    .array(
      z.object({
        hex,
        name: z.string().describe("Friendly colour name"),
        role: z.enum(COLOUR_ROLES),
        usage: z.string().describe("Where this colour appears"),
      }),
    )
    .min(1)
    .describe("Distinct colours, most prominent first, at most 12"),
  components: z
    .array(
      z.object({
        id: z.string().describe('Short id: "c1", "c2", …'),
        name: z.string(),
        description: z.string(),
        kind: z.enum(COMPONENT_KINDS),
        geometry: z.enum(GEOMETRIES),
        box: pixelBox,
        layer: z.number().int().describe("Stacking order, 1 = furthest back"),
        count: z.number().int().describe("How many identical copies appear (1 if unique)"),
        symmetry: z.enum(SYMMETRIES),
        fillHex: hex.nullable(),
        strokeHex: hex.nullable(),
        strokeWeight: z.enum(STROKE_WEIGHTS),
        effects: z.array(z.string()).describe("e.g. linear gradient, drop shadow, transparency"),
        parentId: z.string().nullable().describe("id of the component this belongs to, if any"),
        confidence,
        uncertainty: z.string().nullable().describe("What you are unsure about, or null"),
      }),
    )
    .min(1)
    .describe("Parts drawn separately in Illustrator, back to front, at most 30"),
  typography: z
    .array(
      z.object({
        text: z.string().describe("Exact transcription; [unreadable] if you cannot read it"),
        role: z.enum(["heading", "subheading", "body", "label", "decorative"]),
        fontCategory: z.enum(FONT_CATEGORIES),
        styleDescription: z.string(),
        similarFonts: z.array(z.string()).describe("Up to 3 widely available similar fonts"),
        colourHex: hex.nullable(),
        componentId: z.string().nullable(),
        confidence,
      }),
    )
    .describe("Every piece of text in the design; empty if none"),
  layout: z.object({
    composition: z.string().describe("How elements are arranged"),
    symmetry: z.enum(SYMMETRIES),
  }),
  difficulty: z.object({
    level: z.enum(DIFFICULTY_LEVELS),
    estimatedMinutes: z.number().int().describe("Realistic time for a beginner"),
    reasons: z.array(z.string()).describe("Up to 4 reasons"),
  }),
  skillsPractised: z.array(z.string()).describe("Up to 6 Illustrator skills this design teaches"),
  uncertainties: z.array(z.string()).describe("Overall doubts, e.g. hidden or blurry areas"),
  overallConfidence: confidence,
});

export type ModelAnalysis = z.infer<typeof modelAnalysisSchema>;

// ---------------------------------------------------------------------------
// Stored, normalised shape
// ---------------------------------------------------------------------------

const HEX = /^#[0-9A-F]{6}$/;
const normBox = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  width: z.number().min(0).max(1),
  height: z.number().min(0).max(1),
});

const text = (max: number) => z.string().max(max);
const storedHex = z.string().regex(HEX);

export const designAnalysisSchema = z.object({
  suitability: z.object({
    verdict: z.enum(SUITABILITY),
    reasons: z.array(text(300)).max(4),
  }),
  summary: text(600),
  designType: z.enum(DESIGN_TYPES),
  style: z.object({ keywords: z.array(text(40)).max(6), description: text(600) }),
  canvas: z.object({
    orientation: z.enum(["square", "landscape", "portrait"]),
    background: text(300),
    backgroundHex: storedHex.nullable(),
  }),
  palette: z
    .array(
      z.object({
        hex: storedHex,
        name: text(60),
        role: z.enum(COLOUR_ROLES),
        usage: text(200),
      }),
    )
    .max(12),
  components: z
    .array(
      z.object({
        id: text(20),
        name: text(80),
        description: text(500),
        kind: z.enum(COMPONENT_KINDS),
        geometry: z.enum(GEOMETRIES),
        /** Null for parts the learner added on the review screen. */
        box: normBox.nullable(),
        layer: z.number().int().min(1),
        count: z.number().int().min(1).max(500),
        symmetry: z.enum(SYMMETRIES),
        fillHex: storedHex.nullable(),
        strokeHex: storedHex.nullable(),
        strokeWeight: z.enum(STROKE_WEIGHTS),
        effects: z.array(text(60)).max(6),
        parentId: text(20).nullable(),
        confidence: z.number().min(0).max(1),
        uncertainty: text(300).nullable(),
        /** Added or changed by the learner on the review screen. */
        userAdded: z.boolean().optional(),
        userEdited: z.boolean().optional(),
      }),
    )
    .min(1)
    .max(30),
  typography: z
    .array(
      z.object({
        text: text(300),
        role: z.enum(["heading", "subheading", "body", "label", "decorative"]),
        fontCategory: z.enum(FONT_CATEGORIES),
        styleDescription: text(300),
        similarFonts: z.array(text(60)).max(3),
        colourHex: storedHex.nullable(),
        componentId: text(20).nullable(),
        confidence: z.number().min(0).max(1),
      }),
    )
    .max(10),
  layout: z.object({ composition: text(600), symmetry: z.enum(SYMMETRIES) }),
  difficulty: z.object({
    level: z.enum(DIFFICULTY_LEVELS),
    estimatedMinutes: z.number().int().min(5).max(600),
    reasons: z.array(text(300)).max(4),
  }),
  skillsPractised: z.array(text(80)).max(6),
  uncertainties: z.array(text(300)).max(8),
  overallConfidence: z.number().min(0).max(1),
  /** Size of the image the analysis (and its boxes) refers to. */
  image: z.object({ width: z.number().int().positive(), height: z.number().int().positive() }),
});

export type DesignAnalysis = z.infer<typeof designAnalysisSchema>;
export type AnalysisComponent = DesignAnalysis["components"][number];

const clip = (s: string, max: number) => {
  const t = s.trim().replace(/\s+/g, " ");
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
};
const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);
const round3 = (n: number) => Math.round(n * 1000) / 1000;

/** "#abc", "e4572e", "#E4572EFF" → "#E4572E"; anything else → null. */
export function normaliseHex(value: string | null | undefined): string | null {
  if (!value) return null;
  let h = value.trim().replace(/^#/, "").toUpperCase();
  if (/^[0-9A-F]{3}$/.test(h)) h = h.replace(/./g, (c) => c + c);
  if (/^[0-9A-F]{8}$/.test(h)) h = h.slice(0, 6);
  return /^[0-9A-F]{6}$/.test(h) ? `#${h}` : null;
}

/** Convert a pixel box to 0–1 fractions of the image, clamped inside it. */
export function normaliseBox(
  box: { x: number; y: number; width: number; height: number },
  image: { width: number; height: number },
) {
  const x0 = Math.min(Math.max(box.x, 0), image.width);
  const y0 = Math.min(Math.max(box.y, 0), image.height);
  const x1 = Math.min(Math.max(box.x + Math.max(box.width, 0), 0), image.width);
  const y1 = Math.min(Math.max(box.y + Math.max(box.height, 0), 0), image.height);
  return {
    x: round3(x0 / image.width),
    y: round3(y0 / image.height),
    width: round3((x1 - x0) / image.width),
    height: round3((y1 - y0) / image.height),
  };
}

/** Trim, clamp and validate model output into the stored shape. Throws if unusable. */
export function normaliseAnalysis(
  raw: ModelAnalysis,
  image: { width: number; height: number },
): DesignAnalysis {
  const ids = new Set<string>();
  const components = raw.components.slice(0, 30).map((c, i) => {
    let id = clip(c.id || `c${i + 1}`, 20);
    if (ids.has(id)) id = `c${i + 1}`;
    ids.add(id);
    return {
      id,
      name: clip(c.name, 80),
      description: clip(c.description, 500),
      kind: c.kind,
      geometry: c.geometry,
      box: normaliseBox(c.box, image),
      layer: Math.max(1, Math.round(c.layer) || i + 1),
      count: Math.min(500, Math.max(1, Math.round(c.count) || 1)),
      symmetry: c.symmetry,
      fillHex: normaliseHex(c.fillHex),
      strokeHex: normaliseHex(c.strokeHex),
      strokeWeight: c.strokeWeight,
      effects: c.effects.slice(0, 6).map((e) => clip(e, 60)),
      parentId: c.parentId ? clip(c.parentId, 20) : null,
      confidence: round3(clamp01(c.confidence)),
      uncertainty: c.uncertainty?.trim() ? clip(c.uncertainty, 300) : null,
    };
  });
  // Drop dangling parent references.
  for (const c of components) if (c.parentId && !ids.has(c.parentId)) c.parentId = null;

  const seenHex = new Set<string>();
  const palette = raw.palette
    .map((c) => ({ ...c, hex: normaliseHex(c.hex) }))
    .filter((c): c is typeof c & { hex: string } => {
      if (!c.hex || seenHex.has(c.hex)) return false;
      seenHex.add(c.hex);
      return true;
    })
    .slice(0, 12)
    .map((c) => ({ hex: c.hex, name: clip(c.name, 60), role: c.role, usage: clip(c.usage, 200) }));

  const result: DesignAnalysis = {
    suitability: {
      verdict: raw.suitability.verdict,
      reasons: raw.suitability.reasons.slice(0, 4).map((r) => clip(r, 300)),
    },
    summary: clip(raw.summary, 600),
    designType: raw.designType,
    style: {
      keywords: raw.style.keywords.slice(0, 6).map((k) => clip(k, 40)),
      description: clip(raw.style.description, 600),
    },
    canvas: {
      orientation: raw.canvas.orientation,
      background: clip(raw.canvas.background, 300),
      backgroundHex: normaliseHex(raw.canvas.backgroundHex),
    },
    palette,
    components,
    typography: raw.typography.slice(0, 10).map((t) => ({
      text: clip(t.text, 300),
      role: t.role,
      fontCategory: t.fontCategory,
      styleDescription: clip(t.styleDescription, 300),
      similarFonts: t.similarFonts.slice(0, 3).map((f) => clip(f, 60)),
      colourHex: normaliseHex(t.colourHex),
      componentId: t.componentId && ids.has(t.componentId) ? t.componentId : null,
      confidence: round3(clamp01(t.confidence)),
    })),
    layout: { composition: clip(raw.layout.composition, 600), symmetry: raw.layout.symmetry },
    difficulty: {
      level: raw.difficulty.level,
      estimatedMinutes: Math.min(
        600,
        Math.max(5, Math.round(raw.difficulty.estimatedMinutes) || 30),
      ),
      reasons: raw.difficulty.reasons.slice(0, 4).map((r) => clip(r, 300)),
    },
    skillsPractised: raw.skillsPractised.slice(0, 6).map((s) => clip(s, 80)),
    uncertainties: raw.uncertainties.slice(0, 8).map((u) => clip(u, 300)),
    overallConfidence: round3(clamp01(raw.overallConfidence)),
    image: { width: image.width, height: image.height },
  };
  return designAnalysisSchema.parse(result);
}

/** Bucket a 0–1 confidence for display. */
export function confidenceLevel(value: number): "high" | "medium" | "low" {
  if (value >= 0.75) return "high";
  if (value >= 0.45) return "medium";
  return "low";
}
