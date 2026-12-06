import { describe, expect, it } from "vitest";

import { parseProjectListParams, toIlikePattern } from "@/lib/projects/search";

describe("toIlikePattern", () => {
  it("wraps plain text for a contains search", () => {
    expect(toIlikePattern("  rose logo ")).toBe("%rose logo%");
  });

  it("strips PostgREST filter syntax and LIKE wildcards (no filter injection)", () => {
    const p = toIlikePattern("x),user_id.neq.(abc,%_*\\'\"");
    expect(p).not.toMatch(/[,()\\'"]/);
    expect(p!.slice(1, -1)).not.toMatch(/[%_*]/);
  });

  it("returns null for empty input", () => {
    expect(toIlikePattern(" ,() ")).toBeNull();
  });
});

describe("parseProjectListParams", () => {
  it("falls back to defaults for unknown values", () => {
    expect(parseProjectListParams({ filter: "hacked", sort: ["title", "x"] })).toMatchObject({
      filter: "all",
      sort: "title",
    });
  });
});
