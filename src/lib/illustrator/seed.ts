import { formatKeys, KNOWLEDGE_BASE_VERSION } from "./knowledge";
import type { IllustratorTool } from "./schema";
import { RAW_TOOLS, validateTools } from "./tools";

/** Flat row shape for public.illustrator_tools (columns written by the seed). */
export type IllustratorToolSeedRow = {
  slug: string;
  name: string;
  category: string;
  kind: string;
  difficulty: string;
  icon: string;
  aliases: string[];
  shortcut_windows: string | null;
  shortcut_mac: string | null;
  toolbar_location: string;
  menu_path: string | null;
  purpose: string;
  beginner_explanation: string;
  instructions: string[];
  common_mistakes: string[];
  related_slugs: string[];
  examples: string[];
  min_version: string | null;
  version_notes: IllustratorTool["versionNotes"];
  data: IllustratorTool;
  content_version: number;
};

export const SEED_COLUMNS = [
  "slug",
  "name",
  "category",
  "kind",
  "difficulty",
  "icon",
  "aliases",
  "shortcut_windows",
  "shortcut_mac",
  "toolbar_location",
  "menu_path",
  "purpose",
  "beginner_explanation",
  "instructions",
  "common_mistakes",
  "related_slugs",
  "examples",
  "min_version",
  "version_notes",
  "data",
  "content_version",
] as const satisfies readonly (keyof IllustratorToolSeedRow)[];

export function toSeedRow(tool: IllustratorTool): IllustratorToolSeedRow {
  return {
    slug: tool.slug,
    name: tool.name,
    category: tool.category,
    kind: tool.kind,
    difficulty: tool.difficulty,
    icon: tool.icon,
    aliases: tool.aliases,
    shortcut_windows: formatKeys(tool.shortcut.windows) || null,
    shortcut_mac: formatKeys(tool.shortcut.mac) || null,
    toolbar_location: tool.location.description,
    menu_path: tool.location.menu?.join(" > ") ?? null,
    purpose: tool.purpose,
    beginner_explanation: tool.explanation,
    instructions: tool.steps,
    common_mistakes: tool.commonMistakes.map((m) => `${m.mistake} Fix: ${m.fix}`),
    related_slugs: tool.related,
    examples: tool.examples,
    min_version: tool.since ? String(tool.since) : null,
    version_notes: tool.versionNotes,
    data: tool,
    content_version: KNOWLEDGE_BASE_VERSION,
  };
}

/** Validated rows; throws if the knowledge base has problems. */
export function seedRows(tools: readonly IllustratorTool[] = RAW_TOOLS): IllustratorToolSeedRow[] {
  const problems = validateTools(tools);
  if (problems.length) throw new Error(`Knowledge base is invalid:\n${problems.join("\n")}`);
  return tools.map(toSeedRow);
}

const QUOTE_TAG = "$kb$";

/**
 * Idempotent SQL upsert for every entry. Rows are embedded as one JSON
 * document and expanded with jsonb_populate_recordset, so no value is ever
 * concatenated into SQL. Entries removed from the source are left in place
 * (tutorial steps may reference them); see docs/ARCHITECTURE.md ADR-011.
 */
export function buildSeedSql(rows: IllustratorToolSeedRow[] = seedRows()): string {
  const json = JSON.stringify(rows);
  if (json.includes(QUOTE_TAG)) throw new Error(`Seed content must not contain ${QUOTE_TAG}`);
  const cols = SEED_COLUMNS.join(", ");
  const updates = SEED_COLUMNS.filter((c) => c !== "slug")
    .map((c) => `  ${c} = excluded.${c}`)
    .join(",\n");
  return [
    "-- GENERATED FILE — do not edit. Source: src/lib/illustrator/tools/*.ts",
    "-- Regenerate with `npm run kb:seed`. Safe to run repeatedly.",
    "",
    `insert into public.illustrator_tools (${cols})`,
    `select ${cols}`,
    `from jsonb_populate_recordset(null::public.illustrator_tools, ${QUOTE_TAG}${json}${QUOTE_TAG}::jsonb)`,
    "on conflict (slug) do update set",
    `${updates};`,
    "",
  ].join("\n");
}
