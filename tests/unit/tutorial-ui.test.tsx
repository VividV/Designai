import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const { TutorialPanel } = await import("@/components/tutorial/tutorial-panel");
const { partNamesOf } = await import("@/components/plan/plan-result");
const { normaliseAnalysis } = await import("@/lib/analysis/schema");
const { buildPlan } = await import("@/lib/planning/validate");
const { toolInfoForLearner } = await import("@/lib/planning/tool-info");
const { buildTutorial } = await import("@/lib/tutorials/validate");
const { mockTutorial } = await import("@/lib/tutorials/providers/mock");
const { sampleModelOutput } = await import("../fixtures/memory-analysis-deps");
const { sampleModelPlan } = await import("../fixtures/memory-planning-deps");
const { sampleModelTutorial } = await import("../fixtures/memory-tutorial-deps");
const { composeStepVisuals } = await import("@/lib/visuals/compose");
type TutorialDTO = import("@/lib/tutorials/types").TutorialDTO;

const PROJECT = "33333333-3333-4333-8333-333333333333";
const analysis = normaliseAnalysis(sampleModelOutput(), { width: 800, height: 600 });
const learner = { skillLevel: "beginner", os: "macos", illustratorVersion: "2025" };
const plan = buildPlan(sampleModelPlan(), { analysis, learner });
const tools = toolInfoForLearner(learner);

function dto(overrides: Partial<TutorialDTO> = {}, raw = sampleModelTutorial()): TutorialDTO {
  const t = buildTutorial(raw, { plan, learner });
  return {
    id: "t1",
    version: 1,
    planId: "p1",
    status: "succeeded",
    isMock: false,
    model: "m",
    errorMessage: null,
    createdAt: new Date().toISOString(),
    startedAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
    title: t.title,
    summary: t.summary,
    difficulty: t.difficulty,
    estimatedMinutes: t.estimatedMinutes,
    overview: t.overview,
    learner,
    steps: t.steps,
    outdated: false,
    ...overrides,
  };
}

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

const renderPanel = (initial: TutorialDTO | null, canWrite = true) =>
  render(
    <TutorialPanel
      projectId={PROJECT}
      initial={initial}
      tools={tools}
      partNames={partNamesOf(analysis)}
      canWrite={canWrite}
    />,
  );

describe("TutorialPanel", () => {
  it("shows every step with its tool, shortcut, location, settings and checks", () => {
    renderPanel(dto());
    expect(screen.getByRole("heading", { name: "Make a navy badge" })).toBeInTheDocument();
    const step1 = screen.getByRole("listitem", { name: /draw the background/i });
    const chip = within(step1).getByRole("link", { name: /rectangle tool/i });
    expect(chip).toHaveAttribute("href", "/library/rectangle");
    expect(chip).toHaveTextContent("M");
    expect(within(step1).getByText(/toolbar/i)).toBeInTheDocument();
    expect(within(step1).getByText("800 px")).toBeInTheDocument();
    expect(within(step1).getByText(/covers the whole artboard/i)).toBeInTheDocument();
    expect(within(step1).getByText("Builds: Background")).toBeInTheDocument();

    const step2 = screen.getByRole("listitem", { name: /add the navy square/i });
    // The instruction that switches tool shows that tool too.
    expect(within(step2).getByRole("link", { name: /fill and stroke/i })).toBeInTheDocument();
    expect(screen.queryByTestId("mock-notice")).not.toBeInTheDocument();
  });

  it("shows each step's diagram instead of repeating the tool's location", () => {
    const base = dto();
    const visuals = composeStepVisuals({ steps: base.steps!, plan, analysis, learner });
    renderPanel({ ...base, steps: base.steps!.map((s, i) => ({ ...s, visual: visuals[i] })) });
    const step2 = screen.getByRole("listitem", { name: /add the navy square/i });
    expect(
      within(step2).getByRole("figure", { name: /add the navy square: diagram/i }),
    ).toBeInTheDocument();
    expect(within(step2).getAllByText(/toolbar/i)).toHaveLength(1); // only in the tool card
  });

  it("labels mock tutorials and flags outdated ones", () => {
    renderPanel(dto({ isMock: true, outdated: true }, mockTutorial({ plan, analysis })));
    expect(screen.getByTestId("mock-notice")).toHaveTextContent(
      "Mock tutorial — not written by AI",
    );
    expect(screen.getByText(/build plan has changed/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /write a new tutorial/i })).toBeEnabled();
  });

  it("offers to write a tutorial only when there is a current plan", () => {
    const { unmount } = renderPanel(null, false);
    expect(screen.queryByRole("button", { name: /build my tutorial/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /go to build plan/i })).toHaveAttribute(
      "href",
      `/projects/${PROJECT}/plan`,
    );
    unmount();
    renderPanel(null, true);
    expect(screen.getByRole("button", { name: /build my tutorial/i })).toBeInTheDocument();
  });

  it("polls while writing and retries after a failure", async () => {
    vi.useFakeTimers();
    fetchMock.mockReturnValue(
      ok({ tutorial: dto({ status: "failed", errorMessage: "Busy.", steps: null }) }),
    );
    renderPanel(dto({ status: "running", steps: null, overview: null }));
    expect(screen.getByRole("status")).toHaveTextContent(/writing your tutorial/i);
    await act(() => vi.advanceTimersByTimeAsync(2600));
    expect(screen.getByText("Busy.")).toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
    vi.useRealTimers();

    fetchMock.mockReturnValueOnce(ok({ tutorial: dto({ status: "queued", steps: null }) }, 202));
    await userEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(fetchMock.mock.calls.at(-1)![1].method).toBe("POST");
    expect(await screen.findByRole("status")).toHaveTextContent(/getting ready/i);
  });
});
