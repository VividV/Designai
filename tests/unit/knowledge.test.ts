// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { GLOSSARY } from "@/lib/illustrator/glossary";
import {
  getTool,
  learnerYearRange,
  listTools,
  resolveTool,
  searchTools,
  toolCatalogForPrompt,
  toolCategories,
  toolForLearner,
} from "@/lib/illustrator/knowledge";
import { buildSeedSql } from "@/lib/illustrator/seed";
import { RAW_TOOLS, validateTools } from "@/lib/illustrator/tools";

describe("knowledge base content", () => {
  it("has no validation or cross-reference problems", () => {
    expect(validateTools(RAW_TOOLS)).toEqual([]);
  });

  it("covers at least 25 tools, with both Windows and Mac shortcuts where any exist", () => {
    expect(RAW_TOOLS.length).toBeGreaterThanOrEqual(25);
    for (const tool of RAW_TOOLS) {
      expect(tool.shortcut.windows === null, tool.slug).toBe(tool.shortcut.mac === null);
    }
  });

  it("uses Mac modifier names on Mac and Windows names on Windows", () => {
    for (const tool of RAW_TOOLS) {
      const tips = tool.keyTips.map((t) => t.keys);
      for (const keys of [tool.shortcut, ...tips]) {
        expect(keys.mac ?? [], tool.slug).not.toContain("Ctrl");
        expect(keys.mac ?? [], tool.slug).not.toContain("Alt");
        expect(keys.windows ?? [], tool.slug).not.toContain("Cmd");
        expect(keys.windows ?? [], tool.slug).not.toContain("Option");
      }
    }
  });

  it("detects broken references", () => {
    const pen = getTool("pen")!;
    const broken = [{ ...pen, related: ["nope"] }, { ...pen }];
    const problems = validateTools(broken);
    expect(problems).toContain('pen: unknown related slug "nope"');
    expect(problems).toContain("pen: duplicate slug");
  });

  it("knows verified core shortcuts", () => {
    expect(getTool("shape-builder")!.shortcut.windows).toEqual(["Shift", "M"]);
    expect(getTool("pathfinder")!.shortcut.mac).toEqual(["Shift", "Cmd", "F9"]);
    expect(getTool("clipping-mask")!.shortcut.windows).toEqual(["Ctrl", "7"]);
    expect(getTool("create-outlines")!.shortcut.mac).toEqual(["Shift", "Cmd", "O"]);
    expect(getTool("ellipse")!.shortcut.windows).toEqual(["L"]);
  });

  it("has glossary entries that reference real tools", () => {
    for (const entry of GLOSSARY) {
      for (const slug of entry.related)
        expect(getTool(slug), `${entry.term} → ${slug}`).not.toBeNull();
    }
  });

  it("groups tools into labelled categories", () => {
    const cats = toolCategories();
    expect(cats.reduce((n, c) => n + c.count, 0)).toBe(RAW_TOOLS.length);
    expect(listTools("shapes").every((t) => t.category === "shapes")).toBe(true);
  });
});

describe("resolveTool", () => {
  it.each([
    ["Ellipse Tool (L)", "ellipse"],
    ["ellipse", "ellipse"],
    ["Pathfinder > Unite", "pathfinder"],
    ["Pathfinder → Minus Front", "pathfinder"],
    ["Object > Clipping Mask > Make", "clipping-mask"],
    ["Effect → Stylize → Drop Shadow", "drop-shadow"],
    ["Use the Shape Builder tool", "shape-builder"],
    ["Direct Selection Tool (A)", "direct-selection"],
    ["Selection Tool", "selection"],
    ["Color Picker", "eyedropper"],
    ["Text tool", "type"],
    ["Type on a Path Tool", "type-on-a-path"],
    ["Object > Repeat > Radial", "repeat"],
    ["Rectangle Tool", "rectangle"],
    ["Rounded Rectangle Tool", "rounded-rectangle"],
    ["Pen", "pen"],
  ])("%s → %s", (input, slug) => {
    expect(resolveTool(input)?.slug).toBe(slug);
  });

  it("resolves every catalogue slug to itself (plans name tools by slug)", () => {
    for (const tool of listTools()) expect(resolveTool(tool.slug)?.slug).toBe(tool.slug);
  });

  it.each(["", "Photoshop magic", "Content-Aware Fill", "x".repeat(300)])(
    "returns null for %j",
    (input) => {
      expect(resolveTool(input)).toBeNull();
    },
  );
});

describe("searchTools", () => {
  it("ranks exact names first", () => {
    expect(searchTools("pen")[0]!.slug).toBe("pen");
    expect(searchTools("circle")[0]!.slug).toBe("ellipse");
  });

  it("filters by category and drops non-matches", () => {
    expect(searchTools("gradient", "shapes")).toEqual([]);
    expect(searchTools("qwertyuiop")).toEqual([]);
    expect(searchTools("").length).toBe(RAW_TOOLS.length);
  });
});

describe("toolForLearner", () => {
  const curvature = getTool("curvature")!;

  it("maps version answers to release years", () => {
    expect(learnerYearRange("2025")).toEqual({ min: 2025, max: 2025 });
    expect(learnerYearRange("older")).toEqual({ min: 2010, max: 2022 });
    expect(learnerYearRange("newer")?.min).toBe(2027);
    expect(learnerYearRange("unsure")).toBeNull();
    expect(learnerYearRange(null)).toBeNull();
  });

  it("shows only the learner's OS shortcut, or both when unknown", () => {
    const mac = toolForLearner(getTool("group")!, { os: "macos", version: "2025" });
    expect(mac.shortcuts).toEqual([{ os: "macos", keys: ["Cmd", "G"] }]);
    const unknown = toolForLearner(getTool("group")!, { os: null });
    expect(unknown.shortcuts.map((s) => s.os)).toEqual(["windows", "macos"]);
  });

  it("works out availability from the first release year", () => {
    expect(toolForLearner(curvature, { version: "2024" }).availability).toBe("available");
    expect(toolForLearner(curvature, { version: "older" }).availability).toBe("check");
    // "older" spans 2010–2022, which includes 2021+ where Repeat exists.
    expect(toolForLearner(getTool("repeat")!, { version: "older" }).availability).toBe("check");
    const future = { ...getTool("repeat")!, since: 2026 };
    expect(toolForLearner(future, { version: "2024" }).availability).toBe("unavailable");
    expect(toolForLearner(curvature, { version: "unsure" }).availability).toBe("check");
    expect(toolForLearner(getTool("pen")!, { version: "older" }).availability).toBe("available");
  });

  it("filters version notes to the learner's version", () => {
    const repeat = getTool("repeat")!;
    expect(toolForLearner(repeat, { version: "2025" }).versionNotes).toEqual([]);
    expect(toolForLearner(repeat, { version: "older" }).versionNotes).toHaveLength(1);
    expect(toolForLearner(repeat, { version: "unsure" }).versionNotes).toHaveLength(1);
  });
});

describe("AI catalogue and database seed", () => {
  it("lists every tool once in a stable prompt catalogue", () => {
    const catalogue = toolCatalogForPrompt();
    expect(catalogue).toBe(toolCatalogForPrompt());
    expect(catalogue.split("\n")).toHaveLength(RAW_TOOLS.length + 1);
    expect(catalogue).toContain(
      "shape-builder | Shape Builder Tool | tool | win: Shift+M | mac: Shift+M",
    );
  });

  it("keeps the generated seed SQL in sync with the source (run `npm run kb:seed`)", () => {
    const onDisk = readFileSync(
      resolve(__dirname, "../../supabase/seed/illustrator_tools.sql"),
      "utf8",
    );
    expect(onDisk).toBe(buildSeedSql());
  });
});
