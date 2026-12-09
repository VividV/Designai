/**
 * Diagram DSL for step visuals. A visual is a short series of frames: an
 * annotated tool card, or a simplified artboard with shapes and annotations.
 * Everything is numbers, enums, hex colours and short plain text, so the
 * renderer never outputs markup or paths it didn't build itself.
 *
 * Coordinates are fractions of the artboard (0–1, origin top-left).
 */
import { z } from "zod";

export const VISUAL_SCHEMA_VERSION = 1;

export const VISUAL_LIMITS = { frames: 8, shapes: 40, annotations: 8 } as const;

const unit = z.number().min(0).max(1);
const point = z.object({ x: unit, y: unit });
const box = z.object({ x: unit, y: unit, width: unit, height: unit });
const hex = z.string().regex(/^#[0-9A-F]{6}$/);
const label = (max: number) => z.string().trim().min(1).max(max);
const keys = z.array(label(12)).min(1).max(4);

export const SHAPE_TYPES = ["rect", "ellipse", "polygon", "star", "line", "blob", "text"] as const;

export const diagramShapeSchema = z.object({
  shape: z.enum(SHAPE_TYPES),
  box,
  fill: hex.nullable(),
  stroke: hex.nullable(),
  /** Stroke width in artboard units of 1/400 of the width. */
  strokeWidth: z.number().min(0).max(8),
  /** rect: corner radius as a fraction of the shorter side (0–0.5). */
  corner: z.number().min(0).max(0.5).optional(),
  /** polygon sides / star points. */
  sides: z.number().int().min(3).max(12).optional(),
  /** text shapes only. */
  text: label(40).optional(),
  /** focus: what this step works on; context: shown faded; outline: a dashed drag preview. */
  emphasis: z.enum(["focus", "context", "outline"]),
  /** Short name for the description read by screen readers. */
  name: label(80),
});
export type DiagramShape = z.infer<typeof diagramShapeSchema>;

export const annotationSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("cursor"), at: point, action: z.enum(["click", "drag", "release"]) }),
  z.object({ type: z.literal("arrow"), from: point, to: point }),
  z.object({ type: z.literal("keycap"), at: point, keys }),
  z.object({ type: z.literal("swatch"), at: point, hex, text: label(30) }),
  z.object({ type: z.literal("label"), at: point, text: label(40) }),
  /** Dashed brand outline around a part, with its name. */
  z.object({ type: z.literal("highlight"), box, text: label(40) }),
]);
export type Annotation = z.infer<typeof annotationSchema>;

export const toolSceneSchema = z.object({
  type: z.literal("tool"),
  toolName: label(60),
  /** Shortcut per computer; os is null when the shortcut is the same on both. */
  shortcuts: z.array(z.object({ os: z.enum(["Mac", "Windows"]).nullable(), keys })).max(2),
  menu: z.array(label(40)).max(5).nullable(),
  nestedUnder: label(60).nullable(),
  location: label(300),
  tip: z.object({ keys, text: label(200) }).nullable(),
});

export const canvasSceneSchema = z.object({
  type: z.literal("canvas"),
  /** Artboard width ÷ height. */
  aspect: z.number().min(0.25).max(4),
  shapes: z.array(diagramShapeSchema).max(VISUAL_LIMITS.shapes),
  annotations: z.array(annotationSchema).max(VISUAL_LIMITS.annotations),
});

export const frameSchema = z.object({
  label: label(40),
  caption: label(300),
  scene: z.discriminatedUnion("type", [toolSceneSchema, canvasSceneSchema]),
});
export type DiagramFrame = z.infer<typeof frameSchema>;
export type ToolScene = z.infer<typeof toolSceneSchema>;
export type CanvasScene = z.infer<typeof canvasSceneSchema>;

export const stepVisualSchema = z.object({
  schemaVersion: z.literal(VISUAL_SCHEMA_VERSION),
  frames: z.array(frameSchema).min(1).max(VISUAL_LIMITS.frames),
});
export type StepVisual = z.infer<typeof stepVisualSchema>;

/** Parse a stored visual; null when missing or not a version we can draw. */
export function readStepVisual(value: unknown): StepVisual | null {
  const parsed = stepVisualSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
