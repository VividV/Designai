import { z } from "zod";

/**
 * Illustrator knowledge base schema. Entries are authored in ./tools/*.ts,
 * validated here, and mirrored into the `illustrator_tools` table.
 *
 * Shortcuts are arrays of keys, e.g. ["Shift", "Ctrl", "F9"]. Mac shortcuts
 * use "Cmd" and "Option". `null` means there is no default shortcut.
 */

export const TOOL_KINDS = ["tool", "panel", "command", "effect"] as const;
export const TOOL_CATEGORIES = [
  "selection",
  "drawing",
  "shapes",
  "type",
  "transform",
  "combine",
  "colour",
  "effects",
  "organise",
  "navigation",
] as const;

export const CATEGORY_LABELS: Record<(typeof TOOL_CATEGORIES)[number], string> = {
  selection: "Selecting",
  drawing: "Drawing paths",
  shapes: "Shapes",
  type: "Type",
  transform: "Transforming",
  combine: "Combining shapes",
  colour: "Colour & gradients",
  effects: "Effects & appearance",
  organise: "Organising",
  navigation: "Navigating",
};

const keys = z.array(z.string().min(1).max(12)).min(1).max(4);
const sentence = z.string().min(3).max(600);

/** Inclusive Illustrator release-year range a note applies to. */
const yearRange = z
  .object({
    min: z.number().int().min(2010).optional(),
    max: z.number().int().max(2100).optional(),
  })
  .refine(
    (r) => r.min === undefined || r.max === undefined || r.min <= r.max,
    "min must be <= max",
  );

export const toolSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9-]+$/),
    name: z.string().min(2).max(60),
    kind: z.enum(TOOL_KINDS),
    category: z.enum(TOOL_CATEGORIES),
    difficulty: z.enum(["beginner", "intermediate"]),
    /** Other names people (and AI models) use for it. Lowercase. */
    aliases: z
      .array(
        z
          .string()
          .min(2)
          .max(60)
          .regex(/^[^A-Z]*$/, "aliases must be lowercase"),
      )
      .max(12),
    /** lucide-react icon name used as a visual identifier (not Adobe’s icon). */
    icon: z.string().regex(/^[A-Z][A-Za-z0-9]+$/),
    shortcut: z.object({ windows: keys.nullable(), mac: keys.nullable() }),
    /** Other handy key combinations, e.g. "Hold Shift to draw a perfect circle". */
    keyTips: z
      .array(z.object({ keys: z.object({ windows: keys, mac: keys }), description: sentence }))
      .max(6),
    location: z.object({
      /** Plain-language description of where it is on screen. */
      description: sentence,
      /** Menu path, e.g. ["Window", "Pathfinder"]. */
      menu: z.array(z.string().min(1).max(40)).max(5).optional(),
      /** Slug of the tool it is grouped (nested) under in the toolbar. */
      nestedUnder: z
        .string()
        .regex(/^[a-z0-9-]+$/)
        .optional(),
    }),
    purpose: z.string().min(10).max(160),
    explanation: z.string().min(40).max(900),
    steps: z.array(sentence).min(2).max(8),
    settings: z.array(z.object({ name: z.string().min(2).max(60), description: sentence })).max(8),
    commonMistakes: z
      .array(z.object({ mistake: sentence, fix: sentence }))
      .min(1)
      .max(6),
    tips: z.array(sentence).max(6),
    examples: z.array(sentence).min(1).max(5),
    related: z.array(z.string().regex(/^[a-z0-9-]+$/)).max(8),
    /** First Illustrator release year that has it, when it matters. */
    since: z.number().int().min(2010).optional(),
    versionNotes: z.array(z.object({ appliesTo: yearRange, note: sentence })).max(5),
    /** Set when a fact should be double-checked against the current Illustrator release. */
    reviewNote: z.string().max(300).optional(),
  })
  .strict();

export type IllustratorTool = z.infer<typeof toolSchema>;
export type ToolCategory = IllustratorTool["category"];
export type ToolKind = IllustratorTool["kind"];

export const glossarySchema = z.object({
  term: z.string().min(2).max(40),
  definition: z.string().min(20).max(400),
  related: z.array(z.string()).max(5).default([]),
});
export type GlossaryEntry = z.infer<typeof glossarySchema>;
