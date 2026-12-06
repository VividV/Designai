import { z } from "zod";

export const PROJECT_FILTERS = [
  "all",
  "active",
  "drafts",
  "completed",
  "favourites",
  "archived",
] as const;
export const PROJECT_SORTS = ["recent", "newest", "oldest", "title"] as const;

export type ProjectFilter = (typeof PROJECT_FILTERS)[number];
export type ProjectSort = (typeof PROJECT_SORTS)[number];

export const projectListParamsSchema = z.object({
  q: z.string().trim().max(80).optional().catch(undefined),
  filter: z
    .enum(PROJECT_FILTERS)
    .optional()
    .catch(undefined)
    .transform((v) => v ?? "all"),
  sort: z
    .enum(PROJECT_SORTS)
    .optional()
    .catch(undefined)
    .transform((v) => v ?? "recent"),
  collection: z.string().trim().max(60).optional().catch(undefined),
});

export type ProjectListParams = z.infer<typeof projectListParamsSchema>;

export function parseProjectListParams(
  raw: Record<string, string | string[] | undefined>,
): ProjectListParams {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
  return projectListParamsSchema.parse({
    q: first(raw.q),
    filter: first(raw.filter),
    sort: first(raw.sort),
    collection: first(raw.collection),
  });
}

/**
 * Make free text safe to embed in a PostgREST `or=(...)` ilike filter.
 * Removes filter syntax characters and escapes LIKE wildcards.
 */
export function toIlikePattern(q: string): string | null {
  const cleaned = q
    .replace(/[,()"'\\:]/g, " ")
    .replace(/[%_*]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  return cleaned ? `%${cleaned}%` : null;
}
