/**
 * Build each tutorial step's visual deterministically from data we trust:
 * the tool card from the knowledge base, and the artboard frames from the
 * analysis (part boxes and colours) and the plan (what each step builds).
 * No AI is involved, so a diagram can't invent a tool, a shortcut or a shape.
 */
import type { AnalysisComponent, DesignAnalysis } from "@/lib/analysis/schema";
import { getTool, type LearnerOS } from "@/lib/illustrator/knowledge";
import type { ConstructionPlan, Technique } from "@/lib/planning/schema";
import type { PlanLearner } from "@/lib/planning/validate";
import type { TutorialStep } from "@/lib/tutorials/schema";

import {
  VISUAL_LIMITS,
  VISUAL_SCHEMA_VERSION,
  stepVisualSchema,
  type Annotation,
  type DiagramFrame,
  type DiagramShape,
  type StepVisual,
} from "./schema";

type Box = { x: number; y: number; width: number; height: number };
type PartState = "absent" | "drawn" | "done";

/** Tools whose drawing we can show as click → drag → release. */
const DRAG_TOOLS = new Set([
  "rectangle",
  "rounded-rectangle",
  "ellipse",
  "polygon",
  "star",
  "line-segment",
]);
/** Techniques that bring a part onto the artboard. */
const CREATES = new Set<Technique>([
  "draw",
  "type",
  "duplicate",
  "combine",
  "transform",
  "effect",
  "arrange",
  "tidy",
]);

/** Illustrator's default style for a new shape: white fill, black 1 pt stroke. */
const DEFAULT_FILL = "#FFFFFF";
const DEFAULT_STROKE = "#1A1A1A";
const STROKE_WIDTH = { none: 0, thin: 1, medium: 2, thick: 4 } as const;

const clip = (s: string, max: number) => {
  const t = s.trim().replace(/\s+/g, " ");
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
};
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const round = (n: number) => Math.round(n * 1000) / 1000;

function clampBox(b: Box): Box {
  const x = clamp01(b.x);
  const y = clamp01(b.y);
  return {
    x: round(x),
    y: round(y),
    width: round(Math.max(0.005, Math.min(1 - x, b.width))),
    height: round(Math.max(0.005, Math.min(1 - y, b.height))),
  };
}

const center = (b: Box) => ({ x: round(b.x + b.width / 2), y: round(b.y + b.height / 2) });

function shapeType(c: AnalysisComponent): DiagramShape["shape"] {
  switch (c.geometry) {
    case "rectangle":
    case "rounded_rectangle":
      return "rect";
    case "ellipse":
      return "ellipse";
    case "polygon":
      return "polygon";
    case "star":
      return "star";
    case "line":
      return "line";
    case "text":
      return "text";
    default:
      return "blob";
  }
}

/** Near-square in real pixels (boxes are fractions of a possibly non-square image). */
function isEven(c: AnalysisComponent, aspect: number) {
  if (!c.box) return false;
  const w = c.box.width * aspect;
  const h = c.box.height;
  return h > 0 && Math.abs(w / h - 1) < 0.08;
}

export type ComposeInput = {
  steps: TutorialStep[];
  plan: ConstructionPlan;
  analysis: DesignAnalysis;
  learner: Pick<PlanLearner, "os">;
};

/** One visual per step (null when there's nothing useful to draw). Never throws on odd data. */
export function composeStepVisuals(input: ComposeInput): (StepVisual | null)[] {
  const { analysis, plan } = input;
  const aspect = Math.min(4, Math.max(0.25, analysis.image.width / analysis.image.height));
  const os: LearnerOS | null =
    input.learner.os === "macos" || input.learner.os === "windows" ? input.learner.os : null;

  const parts = new Map(analysis.components.map((c) => [c.id, c]));
  const ops = new Map(plan.stages.flatMap((s) => s.operations).map((op) => [op.id, op]));
  const coloured = new Set(
    plan.stages
      .flatMap((s) => s.operations)
      .filter((op) => op.technique === "colour")
      .flatMap((op) => op.componentIds),
  );
  const textOf = new Map(
    analysis.typography.filter((t) => t.componentId).map((t) => [t.componentId!, t.text]),
  );

  const state = new Map<string, PartState>(analysis.components.map((c) => [c.id, "absent"]));
  const drawable = [...analysis.components].filter((c) => c.box).sort((a, b) => a.layer - b.layer);

  function shapeOf(
    c: AnalysisComponent,
    look: PartState,
    emphasis: DiagramShape["emphasis"],
  ): DiagramShape {
    const type = shapeType(c);
    const finished = look === "done";
    const fill = type === "line" ? null : finished ? c.fillHex : DEFAULT_FILL;
    let stroke = finished ? c.strokeHex : DEFAULT_STROKE;
    let strokeWidth = finished ? STROKE_WIDTH[c.strokeWeight] : 1;
    // A finished part with neither colour would vanish; outline it thinly.
    if (finished && !fill && !stroke) {
      stroke = DEFAULT_STROKE;
      strokeWidth = 1;
    }
    if (finished && stroke && strokeWidth === 0) strokeWidth = 1;
    return {
      shape: type,
      box: clampBox(c.box!),
      fill: emphasis === "outline" ? null : fill,
      stroke: emphasis === "outline" ? null : stroke,
      strokeWidth: emphasis === "outline" ? 0 : strokeWidth,
      ...(c.geometry === "rounded_rectangle" ? { corner: 0.2 } : {}),
      ...(type === "polygon" ? { sides: 6 } : {}),
      ...(type === "star" ? { sides: 5 } : {}),
      ...(type === "text" ? { text: clip(textOf.get(c.id) ?? c.name, 40) } : {}),
      emphasis,
      name: clip(c.name, 80),
    };
  }

  /** The artboard as it looks for the given states. */
  function scene(
    states: Map<string, PartState>,
    focus: Set<string>,
    annotations: Annotation[],
    extra: DiagramShape[] = [],
  ): DiagramFrame["scene"] {
    const shapes = drawable
      .filter((c) => states.get(c.id) !== "absent")
      .map((c) =>
        shapeOf(c, states.get(c.id)!, focus.size === 0 || focus.has(c.id) ? "focus" : "context"),
      );
    return {
      type: "canvas",
      aspect: round(aspect),
      shapes: [...shapes, ...extra].slice(-VISUAL_LIMITS.shapes),
      annotations: annotations.slice(0, VISUAL_LIMITS.annotations),
    };
  }

  function toolFrame(step: TutorialStep, drawsEvenShape: boolean): DiagramFrame | null {
    const tool = getTool(step.toolSlug);
    if (!tool) return null;
    const both = tool.shortcut.mac && tool.shortcut.windows;
    const sameKeys = both && tool.shortcut.mac!.join("+") === tool.shortcut.windows!.join("+");
    type Candidate = { os: "Mac" | "Windows" | null; keys: readonly string[] | null };
    const candidates: Candidate[] = os
      ? [{ os: null, keys: os === "macos" ? tool.shortcut.mac : tool.shortcut.windows }]
      : sameKeys
        ? [{ os: null, keys: tool.shortcut.mac }]
        : [
            { os: "Mac", keys: tool.shortcut.mac },
            { os: "Windows", keys: tool.shortcut.windows },
          ];
    const shortcuts = candidates.flatMap((c) => (c.keys ? [{ os: c.os, keys: [...c.keys] }] : []));
    const tipEntry = drawsEvenShape
      ? tool.keyTips.find((t) => t.keys.mac.includes("Shift") && t.keys.mac.length === 1)
      : undefined;
    const nested = tool.location.nestedUnder ? getTool(tool.location.nestedUnder) : null;
    return {
      label: "Find the tool",
      caption: shortcuts.length
        ? `Choose the ${tool.name} in Illustrator, or press its shortcut.`
        : `Choose the ${tool.name} in Illustrator.`,
      scene: {
        type: "tool",
        toolName: tool.name,
        shortcuts,
        menu: tool.location.menu?.length ? [...tool.location.menu] : null,
        nestedUnder: nested?.name ?? null,
        location: clip(tool.location.description, 300),
        tip: tipEntry
          ? {
              keys: [...(os === "windows" ? tipEntry.keys.windows : tipEntry.keys.mac)],
              text: clip(tipEntry.description, 200),
            }
          : null,
      },
    };
  }

  return input.steps.map((step) => {
    try {
      const stepOps = step.content.operationIds
        .map((id) => ops.get(id))
        .filter((op): op is NonNullable<typeof op> => !!op);
      const before = new Map(state);
      for (const op of stepOps) {
        for (const id of op.componentIds) {
          if (!state.has(id)) continue;
          if (op.technique === "colour") state.set(id, "done");
          else if (CREATES.has(op.technique) && state.get(id) === "absent") {
            state.set(id, coloured.has(id) ? "drawn" : "done");
          }
        }
      }
      const after = new Map(state);
      const touched = new Set(
        stepOps.flatMap((op) => op.componentIds).filter((id) => parts.get(id)?.box),
      );

      // The part drawn by click-and-drag in this step, if any.
      const dragOp = stepOps.find(
        (op) =>
          op.technique === "draw" &&
          DRAG_TOOLS.has(op.toolSlug) &&
          op.componentIds.some((id) => parts.get(id)?.box),
      );
      const dragPart = dragOp
        ? (dragOp.componentIds.map((id) => parts.get(id)).find((c) => c?.box) ?? null)
        : null;
      const even = !!dragPart && isEven(dragPart, aspect);

      const frames: DiagramFrame[] = [];
      const tf = toolFrame(step, even);
      if (tf) frames.push(tf);

      if (dragPart && dragOp) {
        const b = clampBox(dragPart.box!);
        const isLine = dragOp.toolSlug === "line-segment" || shapeType(dragPart) === "line";
        const start = { x: b.x, y: b.y };
        const end = { x: round(b.x + b.width), y: round(b.y + b.height) };
        const ghost = shapeOf(dragPart, "drawn", "outline");
        const shown = new Map(before);
        const evenKeys: Annotation[] = even
          ? [
              {
                type: "keycap",
                at: { x: round(clamp01(end.x + 0.02)), y: round(clamp01(end.y)) },
                keys: ["Shift"],
              },
            ]
          : [];
        frames.push(
          {
            label: "Start",
            caption: isLine
              ? "Click where the line starts and keep the mouse button held down."
              : "Click where the top-left corner should go and keep the mouse button held down.",
            scene: scene(shown, new Set(), [{ type: "cursor", at: start, action: "click" }]),
          },
          {
            label: "Drag",
            caption: isLine
              ? "Drag to where the line ends."
              : `Drag diagonally to the opposite corner${even ? " — hold Shift to keep it even" : ""}.`,
            scene: scene(
              shown,
              new Set(),
              [{ type: "cursor", at: end, action: "drag" }, ...evenKeys],
              [ghost],
            ),
          },
          {
            label: "Let go",
            caption: "Let go of the mouse. New shapes start with a white fill and a black stroke.",
            scene: (() => {
              const s = new Map(shown);
              s.set(dragPart.id, "drawn");
              return scene(s, new Set([dragPart.id]), [
                { type: "cursor", at: end, action: "release" },
              ]);
            })(),
          },
        );
      }

      if (touched.size > 0) {
        const names = [...touched].map((id) => parts.get(id)!.name);
        const highlights: Annotation[] = [...touched].slice(0, 3).map((id) => ({
          type: "highlight",
          box: clampBox(parts.get(id)!.box!),
          text: clip(parts.get(id)!.name, 40),
        }));
        const colourOp = stepOps.find((op) => op.technique === "colour");
        const swatches: Annotation[] = [];
        if (colourOp) {
          const target = colourOp.componentIds
            .map((id) => parts.get(id))
            .find((c) => c?.box && (c.fillHex || c.strokeHex));
          if (target) {
            const hex = (target.fillHex ?? target.strokeHex)!;
            const target_ = clampBox(target.box!);
            const c = center(target_);
            // Put the swatch in the corner furthest from the part, so labels don't collide.
            const at = { x: c.x < 0.5 ? 0.62 : 0.06, y: c.y < 0.5 ? 0.92 : 0.08 };
            const edge = {
              x: round(
                c.x +
                  (at.x > c.x ? 1 : -1) * Math.min(target_.width / 2, Math.abs(at.x - c.x)) * 0.9,
              ),
              y: round(
                c.y +
                  (at.y > c.y ? 1 : -1) * Math.min(target_.height / 2, Math.abs(at.y - c.y)) * 0.9,
              ),
            };
            swatches.push(
              { type: "swatch", at, hex, text: `${target.fillHex ? "Fill" : "Stroke"} ${hex}` },
              {
                type: "arrow",
                from: {
                  x: round(at.x + (at.x < c.x ? 0.03 : 0)),
                  y: round(at.y + (at.y < c.y ? 0.04 : -0.04)),
                },
                to: edge,
              },
            );
          }
        }
        const anyBefore = drawable.some((c) => before.get(c.id) !== "absent");
        // The drag frames already show the artboard before this step.
        if (anyBefore && !dragPart) {
          frames.push({
            label: "Before",
            caption: "Your artboard before this step.",
            scene: scene(before, new Set(), []),
          });
        }
        frames.push({
          label: "After",
          caption: clip(`After this step: ${names.join(", ")}.`, 300),
          scene: scene(after, touched, [...highlights, ...swatches]),
        });
      } else if (stepOps.some((op) => op.technique === "setup")) {
        frames.push({
          label: "Your artboard",
          caption: `A ${plan.artboard.width} × ${plan.artboard.height} px artboard, ${plan.artboard.colourMode.toUpperCase()} colour.`,
          scene: {
            type: "canvas",
            aspect: round(Math.min(4, Math.max(0.25, plan.artboard.width / plan.artboard.height))),
            shapes: [],
            annotations: [
              {
                type: "label",
                at: { x: 0.5, y: 0.5 },
                text: `${plan.artboard.width} × ${plan.artboard.height} px`,
              },
            ],
          },
        });
      }

      const visual = {
        schemaVersion: VISUAL_SCHEMA_VERSION,
        frames: frames.slice(0, VISUAL_LIMITS.frames),
      };
      if (visual.frames.length === 0) return null;
      const parsed = stepVisualSchema.safeParse(visual);
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  });
}
