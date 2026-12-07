import { GLOSSARY } from "./glossary";
import {
  CATEGORY_LABELS,
  TOOL_CATEGORIES,
  type IllustratorTool,
  type ToolCategory,
} from "./schema";
import { RAW_TOOLS } from "./tools";
import type { IllustratorVersion } from "./versions";

/**
 * Read-only lookup service over the Illustrator knowledge base. Pure data and
 * functions: safe for server components, route handlers, AI prompt building
 * and client components alike.
 */

export type LearnerOS = "windows" | "macos";
export type Keys = readonly string[];

const BY_SLUG = new Map(RAW_TOOLS.map((t) => [t.slug, t]));

export function listTools(category?: ToolCategory): readonly IllustratorTool[] {
  return category ? RAW_TOOLS.filter((t) => t.category === category) : RAW_TOOLS;
}

export function getTool(slug: string): IllustratorTool | null {
  return BY_SLUG.get(slug) ?? null;
}

export function toolCategories(): { value: ToolCategory; label: string; count: number }[] {
  return TOOL_CATEGORIES.map((value) => ({
    value,
    label: CATEGORY_LABELS[value],
    count: RAW_TOOLS.filter((t) => t.category === value).length,
  })).filter((c) => c.count > 0);
}

export function relatedTools(tool: IllustratorTool): IllustratorTool[] {
  return tool.related.map((slug) => BY_SLUG.get(slug)).filter((t): t is IllustratorTool => !!t);
}

export function glossary() {
  return GLOSSARY;
}

// ---------------------------------------------------------------------------
// Name resolution (used to link AI-generated steps to knowledge-base entries)
// ---------------------------------------------------------------------------

/** Lowercase, drop "(L)"-style hints and punctuation, normalise spelling. */
export function normaliseToolName(input: string): string {
  return input
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/&/g, " and ")
    .replace(/\bcolor\b/g, "colour")
    .replace(/[’'`"“”]/g, "")
    .replace(/[^a-z0-9+\-\\/~ ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const SUFFIXES = /\s+(tool|panel|effect|command|options|dialog)$/;

const ALIAS_INDEX: Map<string, string> = (() => {
  const index = new Map<string, string>();
  for (const tool of RAW_TOOLS) {
    for (const name of [tool.slug.replace(/-/g, " "), tool.name, ...tool.aliases]) {
      const key = normaliseToolName(name);
      if (key && !index.has(key)) index.set(key, tool.slug);
      const bare = key.replace(SUFFIXES, "");
      if (bare && !index.has(bare)) index.set(bare, tool.slug);
    }
  }
  return index;
})();

/** Longest aliases first, for "contains" matching inside longer phrases. */
const CONTAINS_CANDIDATES = [...ALIAS_INDEX.keys()]
  .filter((k) => k.length >= 5)
  .sort((a, b) => b.length - a.length);

function exact(fragment: string): IllustratorTool | null {
  const bySlug = BY_SLUG.get(fragment.trim().toLowerCase());
  if (bySlug) return bySlug;
  const key = normaliseToolName(fragment);
  if (!key) return null;
  const slug = ALIAS_INDEX.get(key) ?? ALIAS_INDEX.get(key.replace(SUFFIXES, ""));
  return slug ? BY_SLUG.get(slug)! : null;
}

/**
 * Map a free-form tool reference — typically from AI output — to an entry.
 * Handles "Ellipse Tool (L)", "Pathfinder > Unite", "Object → Clipping Mask → Make",
 * "Use the Shape Builder tool". Returns null rather than guessing wildly.
 */
export function resolveTool(input: string | null | undefined): IllustratorTool | null {
  if (!input || input.length > 200) return null;

  const direct = exact(input);
  if (direct) return direct;

  // Menu paths: try the most specific segment first, then pairs.
  const parts = input.split(/\s*(?:>|→|»|\/(?=\s))\s*/).filter(Boolean);
  if (parts.length > 1) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const hit = exact(parts[i]!);
      if (hit) return hit;
    }
    for (let i = parts.length - 2; i >= 0; i--) {
      const hit = exact(`${parts[i]} ${parts[i + 1]}`);
      if (hit) return hit;
    }
  }

  // Longest known name contained as whole words.
  const text = ` ${normaliseToolName(input)} `;
  for (const candidate of CONTAINS_CANDIDATES) {
    if (text.includes(` ${candidate} `)) return BY_SLUG.get(ALIAS_INDEX.get(candidate)!)!;
  }
  return null;
}

/** Simple relevance search for the library and the tutor. */
export function searchTools(query: string, category?: ToolCategory): IllustratorTool[] {
  const pool = listTools(category);
  const q = normaliseToolName(query);
  if (!q) return [...pool];
  const terms = q.split(" ");
  const scored = pool
    .map((tool) => {
      const names = [tool.name, ...tool.aliases].map(normaliseToolName);
      const body = normaliseToolName(`${tool.purpose} ${tool.explanation}`);
      let score = 0;
      if (names.some((n) => n === q)) score += 100;
      if (names.some((n) => n.startsWith(q))) score += 40;
      for (const term of terms) {
        if (names.some((n) => n.split(" ").includes(term))) score += 15;
        else if (names.some((n) => n.includes(term))) score += 8;
        else if (body.includes(term)) score += 3;
        else score -= 20;
      }
      return { tool, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.map((s) => s.tool);
}

// ---------------------------------------------------------------------------
// Personalisation (OS shortcuts and Illustrator version)
// ---------------------------------------------------------------------------

export function shortcutFor(tool: Pick<IllustratorTool, "shortcut">, os: LearnerOS): Keys | null {
  return os === "macos" ? tool.shortcut.mac : tool.shortcut.windows;
}

export function formatKeys(keys: Keys | null | undefined): string {
  return keys && keys.length ? keys.join("+") : "";
}

type YearRange = { min: number; max: number };
const FIRST_YEAR = 2010;
const LAST_YEAR = 2100;

/** The release-year range a learner’s version answer stands for; null = unknown. */
export function learnerYearRange(
  version: IllustratorVersion | string | null | undefined,
): YearRange | null {
  if (!version || version === "unsure") return null;
  if (version === "older") return { min: FIRST_YEAR, max: 2022 };
  if (version === "newer") return { min: 2027, max: LAST_YEAR };
  const year = Number(version);
  return Number.isInteger(year) && year >= FIRST_YEAR ? { min: year, max: year } : null;
}

export type Availability = "available" | "unavailable" | "check";

export type LearnerToolView = {
  tool: IllustratorTool;
  os: LearnerOS | null;
  /** Shortcut for the learner’s OS, or both when the OS is unknown. */
  shortcuts: { os: LearnerOS; keys: Keys }[];
  availability: Availability;
  /** Version notes relevant to the learner (all of them when the version is unknown). */
  versionNotes: string[];
};

export function toolForLearner(
  tool: IllustratorTool,
  learner: { os?: string | null; version?: string | null },
): LearnerToolView {
  const os: LearnerOS | null =
    learner.os === "windows" || learner.os === "macos" ? learner.os : null;
  const range = learnerYearRange(learner.version);

  const shortcuts = (os ? [os] : (["windows", "macos"] as const))
    .map((o) => ({ os: o, keys: shortcutFor(tool, o) }))
    .filter((s): s is { os: LearnerOS; keys: Keys } => !!s.keys);

  let availability: Availability = "available";
  if (tool.since) {
    if (!range) availability = "check";
    else if (range.max < tool.since) availability = "unavailable";
    else if (range.min < tool.since) availability = "check";
  }

  const versionNotes = tool.versionNotes
    .filter(({ appliesTo }) => {
      if (!range) return true;
      const min = appliesTo.min ?? FIRST_YEAR;
      const max = appliesTo.max ?? LAST_YEAR;
      return min <= range.max && max >= range.min;
    })
    .map((n) => n.note);

  return { tool, os, shortcuts, availability, versionNotes };
}

// ---------------------------------------------------------------------------
// AI prompt catalogue
// ---------------------------------------------------------------------------

let catalogueCache: string | null = null;

/**
 * Compact, deterministic catalogue for AI prompts so generated tutorials use
 * known tool names (and therefore get linked to verified shortcuts/locations).
 * Stable output keeps it prompt-cache friendly.
 */
export function toolCatalogForPrompt(): string {
  if (catalogueCache) return catalogueCache;
  const lines = RAW_TOOLS.map((t) => {
    const win = formatKeys(t.shortcut.windows) || "—";
    const mac = formatKeys(t.shortcut.mac) || "—";
    const menu = t.location.menu ? ` | menu: ${t.location.menu.join(" > ")}` : "";
    return `${t.slug} | ${t.name} | ${t.kind} | win: ${win} | mac: ${mac}${menu} | ${t.purpose}`;
  });
  catalogueCache = ["slug | name | kind | shortcuts | purpose", ...lines].join("\n");
  return catalogueCache;
}

/** Bumped whenever authored content changes meaningfully; stored with seeded rows. */
export const KNOWLEDGE_BASE_VERSION = 1;
