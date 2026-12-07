import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
const toastError = vi.fn();
vi.mock("sonner", () => ({ toast: { error: (m: string) => toastError(m) } }));

const { AnalysisPanel } = await import("@/components/analysis/analysis-panel");
const { normaliseAnalysis } = await import("@/lib/analysis/schema");
const { sampleModelOutput } = await import("../fixtures/memory-analysis-deps");
type AnalysisDTO = import("@/lib/analysis/types").AnalysisDTO;

const PROJECT = "33333333-3333-4333-8333-333333333333";

function dto(overrides: Partial<AnalysisDTO> = {}): AnalysisDTO {
  return {
    id: "a1",
    version: 1,
    status: "succeeded",
    isMock: false,
    provider: "anthropic",
    model: "model-x",
    errorMessage: null,
    createdAt: new Date().toISOString(),
    startedAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
    result: normaliseAnalysis(sampleModelOutput(), { width: 800, height: 600 }),
    outdated: false,
    ...overrides,
  };
}

const respond = (status: number, body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  refresh.mockReset();
  toastError.mockReset();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const renderPanel = (initial: AnalysisDTO | null, hasPrimary = true) =>
  render(
    <AnalysisPanel projectId={PROJECT} initial={initial} hasPrimary={hasPrimary} imageUrl={null} />,
  );

describe("AnalysisPanel", () => {
  it("asks for a main reference before analysing", () => {
    renderPanel(null, false);
    expect(screen.getByText("Add a main reference first")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("starts an analysis with a same-origin JSON POST and shows progress", async () => {
    fetchMock.mockReturnValueOnce(respond(202, { analysis: dto({ status: "queued" }) }));
    renderPanel(null);
    expect(screen.getByText(/never used to train/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /analyse design/i }));
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/projects/${PROJECT}/analysis`,
      expect.objectContaining({ method: "POST" }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(/getting ready/i);
  });

  it("shows the server's message when starting fails", async () => {
    fetchMock.mockReturnValueOnce(
      respond(429, { error: { code: "limit_reached", message: "Daily limit reached" } }),
    );
    renderPanel(null);
    await userEvent.click(screen.getByRole("button", { name: /analyse design/i }));
    expect(toastError).toHaveBeenCalledWith("Daily limit reached");
    expect(screen.getByRole("button", { name: /analyse design/i })).toBeEnabled();
  });

  it("polls while running and refreshes the page when done", async () => {
    vi.useFakeTimers();
    fetchMock.mockReturnValue(respond(200, { analysis: dto() }));
    renderPanel(dto({ status: "running", result: null, completedAt: null }));
    expect(screen.getByRole("status")).toHaveTextContent(/analysing your design/i);
    await act(() => vi.advanceTimersByTimeAsync(2600));
    expect(fetchMock).toHaveBeenCalledWith(`/api/projects/${PROJECT}/analysis`, expect.anything());
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByText("Square")).toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
  });

  it("offers a retry after a failure", () => {
    renderPanel(dto({ status: "failed", result: null, errorMessage: "The AI service is busy." }));
    expect(screen.getByText("The AI service is busy.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
  });

  it("labels mock results clearly and only mock results", () => {
    const { unmount } = renderPanel(dto({ isMock: true, provider: "mock" }));
    expect(screen.getByTestId("mock-notice")).toHaveTextContent(/not produced by AI/i);
    expect(screen.getByText(/mock data/)).toBeInTheDocument();
    unmount();
    renderPanel(dto());
    expect(screen.queryByTestId("mock-notice")).not.toBeInTheDocument();
  });

  it("warns when the reference changed after the analysis", () => {
    renderPanel(dto({ outdated: true }));
    expect(screen.getByText(/reference image has changed/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /re-analyse/i })).toBeInTheDocument();
  });
});
