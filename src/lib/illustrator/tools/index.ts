import { toolSchema, type IllustratorTool } from "../schema";
import { colourTools } from "./colour";
import { combineTools } from "./combine";
import { drawingTools } from "./drawing";
import { effectTools } from "./effects";
import { navigationTools } from "./navigation";
import { organiseTools } from "./organise";
import { selectionTools } from "./selection";
import { shapeTools } from "./shapes";
import { transformTools } from "./transform";
import { typeTools } from "./type";

/** Every authored entry, in toolbar-ish order. Validated in tests and at seed time. */
export const RAW_TOOLS: readonly IllustratorTool[] = [
  ...selectionTools,
  ...drawingTools,
  ...shapeTools,
  ...typeTools,
  ...transformTools,
  ...combineTools,
  ...colourTools,
  ...effectTools,
  ...organiseTools,
  ...navigationTools,
];

export class KnowledgeBaseError extends Error {}

/** Validates entries and cross-references. Returns a list of problems (empty when valid). */
export function validateTools(tools: readonly IllustratorTool[]): string[] {
  const problems: string[] = [];
  const slugs = new Set<string>();
  const aliasOwner = new Map<string, string>();

  for (const tool of tools) {
    const parsed = toolSchema.safeParse(tool);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        problems.push(`${tool.slug}: ${issue.path.join(".")} ${issue.message}`);
      }
    }
    if (slugs.has(tool.slug)) problems.push(`${tool.slug}: duplicate slug`);
    slugs.add(tool.slug);

    for (const alias of [tool.name.toLowerCase(), ...tool.aliases]) {
      const owner = aliasOwner.get(alias);
      if (owner && owner !== tool.slug)
        problems.push(`${tool.slug}: alias "${alias}" already used by ${owner}`);
      aliasOwner.set(alias, tool.slug);
    }
  }

  for (const tool of tools) {
    for (const ref of tool.related) {
      if (ref === tool.slug) problems.push(`${tool.slug}: relates to itself`);
      else if (!slugs.has(ref)) problems.push(`${tool.slug}: unknown related slug "${ref}"`);
    }
    const parent = tool.location.nestedUnder;
    if (parent && !slugs.has(parent))
      problems.push(`${tool.slug}: unknown nestedUnder "${parent}"`);
  }
  return problems;
}
