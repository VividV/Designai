import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import LandingPage from "@/app/(marketing)/page";
import { TooltipProvider } from "@/components/ui/tooltip";

describe("landing page", () => {
  it("has a single h1 and primary call to action to registration", () => {
    render(
      <TooltipProvider>
        <LandingPage />
      </TooltipProvider>,
    );
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const ctas = screen.getAllByRole("link", { name: /start learning free/i });
    expect(ctas[0]).toHaveAttribute("href", "/register");
  });

  it("does not hardcode subscription prices", () => {
    const { container } = render(<LandingPage />);
    expect(container.textContent).not.toMatch(/[₦$£€]\s?\d/);
  });

  it("labels the illustrative preview as not a real Illustrator screenshot", () => {
    render(<LandingPage />);
    expect(screen.getByText(/not\s+screenshots of Adobe Illustrator/i)).toBeInTheDocument();
  });
});
