import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import {
  filterLibrary,
  LibraryBrowser,
  type LibraryItem,
} from "@/components/library/library-browser";
import { listTools, toolCategories } from "@/lib/illustrator/knowledge";
import { CATEGORY_LABELS } from "@/lib/illustrator/schema";

const items: LibraryItem[] = listTools().map((t) => ({
  slug: t.slug,
  name: t.name,
  category: t.category,
  categoryLabel: CATEGORY_LABELS[t.category],
  kind: t.kind,
  difficulty: t.difficulty,
  purpose: t.purpose,
  shortcut: t.shortcut,
  searchText: [t.name, ...t.aliases, t.purpose, CATEGORY_LABELS[t.category]]
    .join(" ")
    .toLowerCase(),
  icon: null,
}));

describe("filterLibrary", () => {
  it("matches aliases and ranks name prefixes first", () => {
    expect(filterLibrary(items, "circle", null)[0]!.slug).toBe("ellipse");
    expect(filterLibrary(items, "Pen", null)[0]!.slug).toBe("pen");
  });

  it("combines search terms with the category filter", () => {
    expect(filterLibrary(items, "", "type").every((i) => i.category === "type")).toBe(true);
    expect(filterLibrary(items, "gradient", "selection")).toEqual([]);
  });
});

describe("LibraryBrowser", () => {
  it("shows shortcuts for the learner's OS and lets them switch", async () => {
    const user = userEvent.setup();
    render(<LibraryBrowser items={items} categories={toolCategories()} defaultOs="macos" />);

    const group = screen.getByRole("link", { name: /Group and Ungroup/ });
    expect(group).toHaveTextContent("Cmd");
    expect(screen.getByRole("button", { name: "Mac shortcuts" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "Windows shortcuts" }));
    expect(screen.getByRole("link", { name: /Group and Ungroup/ })).toHaveTextContent("Ctrl");
  });

  it("filters by search and recovers from empty results", async () => {
    const user = userEvent.setup();
    render(<LibraryBrowser items={items} categories={toolCategories()} defaultOs={null} />);

    await user.type(screen.getByRole("searchbox", { name: "Search the library" }), "zzzz");
    expect(await screen.findByText(/Nothing matches/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByText(`${items.length} entries`)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^Shapes/ }));
    const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/library/rectangle");
    expect(hrefs).not.toContain("/library/pen");
  });
});
