import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Progress } from "@/components/ui/progress";

describe("design system components", () => {
  it("Button renders as child link when asChild is set", () => {
    render(
      <Button asChild>
        <a href="/register">Start</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Start" });
    expect(link).toHaveAttribute("href", "/register");
    expect(link).toHaveAttribute("data-slot", "button");
  });

  it("Kbd exposes an accessible label for key chords", () => {
    render(<Kbd keys={["Shift", "M"]} />);
    expect(screen.getByLabelText("Shift plus M")).toBeInTheDocument();
  });

  it("Progress clamps out-of-range values", () => {
    render(<Progress value={140} aria-label="progress" />);
    const bar = screen.getByRole("progressbar", { name: "progress" });
    expect(bar).toHaveAttribute("aria-valuenow", "100");
  });
});
