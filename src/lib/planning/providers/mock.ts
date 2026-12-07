import type { AnalysisComponent } from "@/lib/analysis/schema";

import type { ModelPlan, Technique } from "../schema";
import type { PlanInput, PlanProvider } from "./types";

/**
 * MOCK planner for development without an AI key. It follows fixed rules
 * (one basic tool per shape type, back to front) and is never presented as
 * AI: rows are stored with is_mock = true and the text says so. Its output
 * goes through the same validator as live plans.
 */
export const MOCK_PLAN_MODEL = "mock-plan-v1";
const LABEL = "[Mock — not AI]";

const DRAW_TOOL: Record<AnalysisComponent["geometry"], string> = {
  rectangle: "rectangle",
  rounded_rectangle: "rounded-rectangle",
  ellipse: "ellipse",
  polygon: "polygon",
  star: "star",
  line: "line-segment",
  freeform_curve: "curvature",
  freeform_angular: "pen",
  compound: "shape-builder",
  text: "type",
  mixed: "pen",
};

const op = (
  action: string,
  tool: string,
  technique: Technique,
  componentIds: string[],
  alternativeTool: string | null = null,
): ModelPlan["stages"][number]["operations"][number] => ({
  action: `${LABEL} ${action}`,
  tool,
  technique,
  componentIds,
  why: `${LABEL} Chosen by a fixed rule for this shape type, not by AI.`,
  detail: "",
  alternativeTool,
});

function stageFor(c: AnalysisComponent): ModelPlan["stages"][number] {
  const operations = [
    op(
      `Draw the ${c.name.toLowerCase()}.`,
      DRAW_TOOL[c.geometry],
      c.geometry === "text" ? "type" : c.geometry === "compound" ? "combine" : "draw",
      [c.id],
      c.geometry.startsWith("freeform") ? "pencil" : null,
    ),
  ];
  if (c.count > 1) {
    const tool =
      c.symmetry === "radial" ? "rotate" : c.symmetry === "none" ? "transform-again" : "reflect";
    operations.push(op(`Make ${c.count - 1} more copies.`, tool, "duplicate", [c.id]));
  }
  if (c.fillHex || c.strokeHex) {
    operations.push(op("Apply the colours.", "fill-and-stroke", "colour", [c.id], "eyedropper"));
  }
  return {
    title: `${LABEL} ${c.name}`,
    goal: `${LABEL} Build the ${c.name.toLowerCase()}.`,
    componentIds: [c.id],
    operations,
  };
}

export function mockPlan(input: Pick<PlanInput, "analysis">): ModelPlan {
  const { analysis } = input;
  const parts = [...analysis.components].sort((a, b) => a.layer - b.layer);
  // Keep within the stage limit: setup + up to 9 parts + tidy; extra parts join the last part stage.
  const partStages = parts.slice(0, 9).map(stageFor);
  for (const extra of parts.slice(9)) {
    const last = partStages.at(-1)!;
    last.componentIds.push(extra.id);
    if (last.operations.length < 10) {
      last.operations.push(
        op(`Draw the ${extra.name.toLowerCase()}.`, DRAW_TOOL[extra.geometry], "draw", [extra.id]),
      );
    }
  }
  const scale = 1000 / Math.max(analysis.image.width, analysis.image.height);

  return {
    summary: `${LABEL} AI is not connected, so this is a basic rule-based plan, not an AI plan. It draws each part with a standard tool from back to front.`,
    orderRationale: `${LABEL} Parts are built in the order listed in the analysis.`,
    artboard: {
      width: Math.round(analysis.image.width * scale),
      height: Math.round(analysis.image.height * scale),
      colourMode: "rgb",
      note: `${LABEL} Matches the reference image's proportions.`,
    },
    layers: [
      {
        name: "Artwork",
        purpose: `${LABEL} Everything in one layer.`,
        componentIds: parts.map((c) => c.id),
      },
    ],
    stages: [
      {
        title: `${LABEL} Set up`,
        goal: `${LABEL} Create the artboard.`,
        componentIds: [],
        operations: [op("Create a new document and artboard.", "artboard", "setup", [])],
      },
      ...partStages,
      {
        title: `${LABEL} Tidy up`,
        goal: `${LABEL} Group and name the parts.`,
        componentIds: [],
        operations: [
          op("Group related shapes.", "group", "tidy", []),
          op("Name your layers.", "layers", "tidy", []),
        ],
      },
    ],
    skillsPractised: [`${LABEL} Basic shape tools`],
    watchOuts: [],
    difficulty: analysis.difficulty.level,
    estimatedMinutes: analysis.difficulty.estimatedMinutes,
    uncertainties: ["This is a mock plan. Connect an AI provider for a real plan."],
    confidence: 0,
  };
}

export function createMockPlanProvider(opts: { delayMs?: number } = {}): PlanProvider {
  return {
    name: "mock",
    model: MOCK_PLAN_MODEL,
    isMock: true,
    async plan(input) {
      if (opts.delayMs) await new Promise((r) => setTimeout(r, opts.delayMs));
      return { output: mockPlan(input), model: MOCK_PLAN_MODEL, usage: [] };
    },
  };
}
