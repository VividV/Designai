import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const { ReviewEditor } = await import("@/components/review/review-editor");
const { PlanPanel } = await import("@/components/plan/plan-panel");
const { partNamesOf } = await import("@/components/plan/plan-result");
const { normaliseAnalysis } = await import("@/lib/analysis/schema");
const { buildPlan } = await import("@/lib/planning/validate");
const { toolInfoForLearner } = await import("@/lib/planning/tool-info");
const { sampleModelOutput } = await import("../fixtures/memory-analysis-deps");
const { sampleModelPlan } = await import("../fixtures/memory-planning-deps");
type ReviewDTO = import("@/lib/planning/types").ReviewDTO;
type PlanDTO = import("@/lib/planning/types").PlanDTO;

const PROJECT = "33333333-3333-4333-8333-333333333333";
const ANALYSIS_ID = "55555555-5555-4555-8555-555555555555";
const analysis = normaliseAnalysis(sampleModelOutput(), { width: 800, height: 600 });
const learner = { skillLevel: "beginner", os: "macos", illustratorVersion: "2025" };

const review = (overrides: Partial<ReviewDTO> = {}): ReviewDTO => ({
  analysisId: ANALYSIS_ID,
  analysisVersion: 1,
  isMock: false,
  original: analysis,
  analysis,
  notes: "",
  edited: false,
  editedAt: null,
  confirmedAt: null,
  lock: null,
  ...overrides,
});

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  push.mockReset();
  refresh.mockReset();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const ok = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));
const sentBody = (call = 0) => JSON.parse(fetchMock.mock.calls[call]![1].body as string);

describe("ReviewEditor", () => {
  const renderEditor = (r = review()) =>
    render(<ReviewEditor projectId={PROJECT} review={r} imageUrl={null} hasPlan={false} />);

  it("sends the learner's corrections when confirming and opens the plan", async () => {
    fetchMock.mockReturnValueOnce(ok({ plan: { id: "p" } }, 202));
    renderEditor();
    const name = screen.getByLabelText("Part 2 name");
    await userEvent.clear(name);
    await userEvent.type(name, "Navy tile");
    await userEvent.click(screen.getByRole("button", { name: /add a part we missed/i }));
    await userEvent.type(screen.getByLabelText("Part 3 name"), "Sun");
    await userEvent.type(screen.getByLabelText(/notes for your build plan/i), "Round corners");
    expect(screen.getByText("You have unsaved changes.")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /looks right/i }));
    expect(fetchMock.mock.calls[0]![0]).toBe(`/api/projects/${PROJECT}/plan`);
    const { review: sent } = sentBody();
    expect(sent.analysisId).toBe(ANALYSIS_ID);
    expect(sent.components.map((c: { id: string | null; name: string }) => [c.id, c.name])).toEqual(
      [
        ["c1", "Background"],
        ["c2", "Navy tile"],
        [null, "Sun"],
      ],
    );
    expect(sent.notes).toBe("Round corners");
    expect(sent.components[0]).not.toHaveProperty("key");
    expect(push).toHaveBeenCalledWith(`/projects/${PROJECT}/plan`);
  });

  it("checks the form before sending and explains what's wrong", async () => {
    renderEditor();
    await userEvent.clear(screen.getByLabelText("Part 1 name"));
    await userEvent.click(screen.getByRole("button", { name: /looks right/i }));
    expect(screen.getByRole("alert")).toHaveTextContent("Part 1: Give it a name");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("removes parts and colours, but always keeps one part", async () => {
    renderEditor();
    await userEvent.click(screen.getByRole("button", { name: /remove part 1/i }));
    expect(screen.getByLabelText("Part 1 name")).toHaveValue("Square");
    expect(screen.queryByLabelText("Part 2 name")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /remove part 1 \(square\)/i })).toBeDisabled();
    const colours = screen.getAllByRole("button", { name: /^remove colour \d/i });
    await userEvent.click(colours[0]!);
    expect(screen.getAllByRole("button", { name: /^remove colour \d/i })).toHaveLength(
      colours.length - 1,
    );
  });

  it("saves a draft and shows server errors", async () => {
    fetchMock.mockReturnValueOnce(
      ok({ error: { code: "busy", message: "Your build plan is being made." } }, 409),
    );
    renderEditor();
    expect(screen.getByRole("button", { name: /^save$/i })).toBeDisabled();
    await userEvent.type(screen.getByLabelText("Part 1 name"), "!");
    await userEvent.click(screen.getByRole("button", { name: /^save$/i }));
    expect(fetchMock.mock.calls[0]![1].method).toBe("PUT");
    expect(await screen.findByRole("alert")).toHaveTextContent("Your build plan is being made.");
  });

  it("is read-only while a plan is being made", () => {
    renderEditor(review({ lock: "planning" }));
    expect(screen.getByText("Your build plan is being made")).toBeInTheDocument();
    expect(screen.getByLabelText("Part 1 name")).toBeDisabled();
    expect(screen.getByRole("button", { name: /looks right/i })).toBeDisabled();
  });

  it("labels a mock analysis", () => {
    renderEditor(review({ isMock: true }));
    expect(screen.getByTestId("mock-notice")).toHaveTextContent(/not produced by AI/);
  });
});

describe("PlanPanel", () => {
  const plan = buildPlan(sampleModelPlan(), { analysis, learner });
  const tools = toolInfoForLearner(learner);
  const dto = (overrides: Partial<PlanDTO> = {}): PlanDTO => ({
    id: "p1",
    version: 1,
    status: "succeeded",
    isMock: false,
    model: "m",
    errorMessage: null,
    createdAt: new Date().toISOString(),
    startedAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
    result: plan,
    outdated: false,
    ...overrides,
  });
  const renderPanel = (
    initial: PlanDTO | null,
    canPlan = true,
    tutorial: { planId: string | null; status: string } | null = null,
  ) =>
    render(
      <PlanPanel
        projectId={PROJECT}
        initial={initial}
        tools={tools}
        partNames={partNamesOf(analysis)}
        canPlan={canPlan}
        tutorial={tutorial}
      />,
    );

  it("shows stages with tools linked to the library and the learner's shortcuts", () => {
    renderPanel(dto());
    expect(screen.getByText("3 in 2 stages")).toBeInTheDocument();
    const stages = screen
      .getByRole("heading", { name: /how you’ll build it/i })
      .closest("section")!;
    const rect = within(stages).getAllByRole("link", { name: /rectangle tool/i })[0]!;
    expect(rect).toHaveAttribute("href", "/library/rectangle");
    expect(rect).toHaveTextContent("M");
    expect(within(stages).getAllByText("Builds: Square").length).toBeGreaterThan(0);
    expect(screen.queryByTestId("mock-notice")).not.toBeInTheDocument();
  });

  it("labels mock plans and flags outdated ones", () => {
    renderPanel(dto({ isMock: true, outdated: true }));
    expect(screen.getByTestId("mock-notice")).toHaveTextContent("Mock plan — not produced by AI");
    expect(screen.getByText(/analysis has changed since this plan/i)).toBeInTheDocument();
  });

  it("points to the review when there is no plan", () => {
    renderPanel(null);
    expect(screen.getByRole("link", { name: /check the analysis/i })).toHaveAttribute(
      "href",
      `/projects/${PROJECT}/review`,
    );
  });

  it("polls while planning and retries after a failure", async () => {
    vi.useFakeTimers();
    fetchMock.mockReturnValue(ok({ plan: dto({ status: "failed", errorMessage: "Busy." }) }));
    renderPanel(dto({ status: "running", result: null }));
    expect(screen.getByRole("status")).toHaveTextContent(/planning your build/i);
    await act(() => vi.advanceTimersByTimeAsync(2600));
    expect(screen.getByText("Busy.")).toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
    vi.useRealTimers();

    fetchMock.mockReturnValueOnce(ok({ plan: dto({ status: "queued", result: null }) }, 202));
    await userEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(fetchMock.mock.calls.at(-1)![1].method).toBe("POST");
    expect(await screen.findByRole("status")).toHaveTextContent(/getting ready/i);
  });

  it("builds a tutorial from a current plan and opens it", async () => {
    fetchMock.mockReturnValueOnce(ok({ tutorial: { id: "t1", status: "queued" } }, 202));
    renderPanel(dto());
    await userEvent.click(screen.getByRole("button", { name: /build my tutorial/i }));
    expect(fetchMock.mock.calls[0]![0]).toBe(`/api/projects/${PROJECT}/tutorial`);
    expect(fetchMock.mock.calls[0]![1].method).toBe("POST");
    expect(push).toHaveBeenCalledWith(`/projects/${PROJECT}/tutorial`);
  });

  it("links to the tutorial written from this plan, and hides building for outdated plans", () => {
    const { unmount } = renderPanel(dto(), true, { planId: "p1", status: "succeeded" });
    expect(screen.getByRole("link", { name: /open my tutorial/i })).toHaveAttribute(
      "href",
      `/projects/${PROJECT}/tutorial`,
    );
    expect(screen.queryByRole("button", { name: /build my tutorial/i })).not.toBeInTheDocument();
    unmount();
    renderPanel(dto({ outdated: true }), true, { planId: "old", status: "succeeded" });
    expect(screen.queryByRole("button", { name: /build my tutorial/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /open my tutorial/i })).not.toBeInTheDocument();
  });
});
