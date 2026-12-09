import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DiagramSvg } from "@/components/visuals/diagram-svg";
import { DiagramViewer } from "@/components/visuals/diagram-viewer";
import { normaliseAnalysis } from "@/lib/analysis/schema";
import { buildPlan } from "@/lib/planning/validate";
import { buildTutorial } from "@/lib/tutorials/validate";
import { mockTutorial } from "@/lib/tutorials/providers/mock";
import { composeStepVisuals } from "@/lib/visuals/compose";
import {
  readStepVisual,
  stepVisualSchema,
  type CanvasScene,
  type StepVisual,
} from "@/lib/visuals/schema";

import { sampleModelOutput } from "../fixtures/memory-analysis-deps";
import { sampleModelPlan } from "../fixtures/memory-planning-deps";
import { sampleModelTutorial } from "../fixtures/memory-tutorial-deps";

const analysis = normaliseAnalysis(sampleModelOutput(), { width: 800, height: 600 });
const learner = { skillLevel: "beginner", os: "macos", illustratorVersion: "2025" };
const plan = buildPlan(sampleModelPlan(), { analysis, learner });
const tutorial = buildTutorial(sampleModelTutorial(), { plan, learner });
const compose = (os: string | null = "macos", steps = tutorial.steps) =>
  composeStepVisuals({ steps, plan, analysis, learner: { os } });

const canvas = (v: StepVisual, label: string) =>
  v.frames.find((f) => f.label === label)!.scene as CanvasScene;

describe("composeStepVisuals", () => {
  it("builds tool, drag and after frames that match the plan and analysis", () => {
    const [first, second] = compose();
    expect(first!.frames.map((f) => f.label)).toEqual([
      "Find the tool",
      "Start",
      "Drag",
      "Let go",
      "After",
    ]);
    const tool = first!.frames[0]!.scene;
    expect(tool).toMatchObject({
      type: "tool",
      toolName: "Rectangle Tool",
      shortcuts: [{ os: null, keys: ["M"] }],
    });

    // Step 1 draws the background; nothing else has been drawn yet.
    const after1 = canvas(first!, "After");
    expect(after1.aspect).toBeCloseTo(800 / 600, 2);
    expect(after1.shapes).toHaveLength(1);
    // The background is never recoloured in the plan, so it appears in its final colour.
    expect(after1.shapes[0]).toMatchObject({ shape: "rect", fill: "#E4572E", emphasis: "focus" });
    expect(after1.shapes[0]!.box.x).toBe(0); // clamped from a slightly negative box

    // Step 2 draws then colours the square: default style while dragging, navy after.
    expect(second!.frames.map((f) => f.label)).toEqual([
      "Find the tool",
      "Start",
      "Drag",
      "Let go",
      "After",
    ]);
    const start = canvas(second!, "Start");
    expect(start.shapes.map((s) => s.name)).toEqual(["Background"]);
    const drag = canvas(second!, "Drag");
    expect(drag.shapes.at(-1)).toMatchObject({ emphasis: "outline", name: "Square" });
    expect(drag.annotations).toContainEqual(
      expect.objectContaining({ type: "keycap", keys: ["Shift"] }),
    );
    expect(canvas(second!, "Let go").shapes.at(-1)).toMatchObject({
      fill: "#FFFFFF",
      stroke: "#1A1A1A",
    });
    const after2 = canvas(second!, "After");
    expect(after2.shapes.map((s) => [s.name, s.emphasis])).toEqual([
      ["Background", "context"],
      ["Square", "focus"],
    ]);
    expect(after2.shapes[1]!.fill).toBe("#1D3557");
    expect(after2.annotations).toContainEqual(
      expect.objectContaining({ type: "swatch", hex: "#1D3557", text: "Fill #1D3557" }),
    );
    expect(after2.annotations).toContainEqual(
      expect.objectContaining({ type: "highlight", text: "Square" }),
    );
    // The tool card carries the Shift tip because the square is drawn even.
    expect(second!.frames[0]!.scene).toMatchObject({ tip: { keys: ["Shift"] } });
  });

  it("shows both computers' shortcuts only when they differ and the OS is unknown", () => {
    const [first] = compose(null);
    expect(first!.frames[0]!.scene).toMatchObject({ shortcuts: [{ os: null, keys: ["M"] }] });
  });

  it("shows before and after for steps that don't draw by dragging", () => {
    const steps = tutorial.steps.map((s) =>
      s.stepNumber === 2 ? { ...s, content: { ...s.content, operationIds: ["s2o2"] } } : s,
    );
    // Step 2 now only colours the square, which no step drew: it appears in its finished state.
    const [, second] = compose("windows", steps);
    expect(second!.frames.map((f) => f.label)).toEqual(["Find the tool", "Before", "After"]);
    expect(second!.frames[0]!.scene).toMatchObject({ toolName: "Rectangle Tool" });
    expect(canvas(second!, "Before").shapes.map((s) => s.name)).toEqual(["Background"]);
  });

  it("skips parts without a box and steps with nothing to draw", () => {
    const noBoxes = {
      ...analysis,
      components: analysis.components.map((c) => ({ ...c, box: null })),
    };
    const visuals = composeStepVisuals({ steps: tutorial.steps, plan, analysis: noBoxes, learner });
    expect(visuals[0]!.frames.map((f) => f.label)).toEqual(["Find the tool"]);
  });

  it("produces valid visuals for the mock tutorial and stays deterministic", () => {
    const mock = buildTutorial(mockTutorial({ plan, analysis }), { plan, learner });
    const a = compose("macos", mock.steps);
    const b = compose("macos", mock.steps);
    expect(a).toEqual(b);
    for (const v of a) expect(stepVisualSchema.safeParse(v).success).toBe(true);
  });
});

describe("readStepVisual", () => {
  it("rejects unknown versions and unsafe values", () => {
    const [first] = compose();
    expect(readStepVisual(first)).toEqual(first);
    expect(readStepVisual(null)).toBeNull();
    expect(readStepVisual({ ...first, schemaVersion: 2 })).toBeNull();
    const bad = structuredClone(first!);
    (bad.frames.at(-1)!.scene as CanvasScene).shapes[0]!.fill = "url(javascript:alert(1))";
    expect(readStepVisual(bad)).toBeNull();
  });
});

describe("DiagramSvg", () => {
  it("renders accessible SVG with text escaped", () => {
    const [, second] = compose();
    const scene = canvas(second!, "After");
    scene.annotations.push({ type: "label", at: { x: 0.5, y: 0.5 }, text: "<script>x</script>" });
    const html = renderToStaticMarkup(<DiagramSvg scene={scene} label="After: square" />);
    expect(html).toMatch(/^<svg[^>]+role="img"[^>]+aria-label="After: square"/);
    expect(html).toContain("<desc>Shown: Square. Faded: Background. Colour: Fill #1D3557.</desc>");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toMatch(/href|foreignObject|on[a-z]+=/i);
  });

  it("draws every shape type", () => {
    const shapes = (["rect", "ellipse", "polygon", "star", "line", "blob", "text"] as const).map(
      (shape) => ({
        shape,
        box: { x: 0.1, y: 0.1, width: 0.3, height: 0.3 },
        fill: "#112233",
        stroke: null,
        strokeWidth: 0,
        text: shape === "text" ? "Hi" : undefined,
        emphasis: "focus" as const,
        name: shape,
      }),
    );
    const html = renderToStaticMarkup(
      <DiagramSvg scene={{ type: "canvas", aspect: 1, shapes, annotations: [] }} label="All" />,
    );
    for (const tag of ["<rect", "<ellipse", "<polygon", "<line", "<path", "<text"])
      expect(html).toContain(tag);
    expect(html).not.toMatch(/NaN/);
  });
});

describe("DiagramViewer", () => {
  it("steps through frames with buttons, dots and arrow keys", async () => {
    const [, second] = compose();
    render(<DiagramViewer visual={second!} title="Add the navy square" />);
    expect(screen.getByText("Rectangle Tool")).toBeInTheDocument();
    expect(screen.getByLabelText("M")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /previous picture/i })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: /next picture/i }));
    expect(screen.getByRole("img", { name: /^Start:/ })).toBeInTheDocument();

    screen.getByRole("figure").focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("img", { name: /^Drag:.*hold Shift/ })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /picture 5 of 5: after/i }));
    expect(screen.getByRole("img", { name: /^After:/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /next picture/i })).toBeDisabled();
    expect(screen.getByText(/not a screenshot of Illustrator/)).toBeInTheDocument();
  });
});
