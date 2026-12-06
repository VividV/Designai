import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import type { ProjectAssetRow, ProjectRow } from "@/lib/supabase/database.types";
import { supabaseStorage } from "@/lib/storage/supabase-storage";
import { DESIGN_BUCKET } from "@/lib/uploads/constants";

import { SIGNED_URL_TTL_SECONDS } from "./asset-service";
import { toIlikePattern, type ProjectListParams } from "./search";
import { getAssetService } from "./supabase-repo";
import type { ProjectSummary } from "./types";

/** Reads run as the signed-in user, so Row Level Security applies. */

async function thumbnailsFor(projectIds: string[]): Promise<Record<string, string>> {
  if (projectIds.length === 0) return {};
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_assets")
    .select("project_id, thumbnail_path")
    .in("project_id", projectIds)
    .eq("kind", "primary");
  if (error) throw new Error(`thumbnails: ${error.message}`);
  const rows = (data ?? []).filter(
    (r): r is { project_id: string; thumbnail_path: string } => !!r.thumbnail_path,
  );
  const urls = await supabaseStorage(DESIGN_BUCKET).signedUrls(
    rows.map((r) => r.thumbnail_path),
    SIGNED_URL_TTL_SECONDS,
  );
  return Object.fromEntries(
    rows.map((r) => [r.project_id, urls[r.thumbnail_path]]).filter(([, u]) => u),
  );
}

function toSummary(row: ProjectRow, thumbnailUrl: string | null): ProjectSummary {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    collection: row.collection,
    isFavourite: row.is_favourite,
    archived: row.archived_at !== null,
    lastActivityAt: row.last_activity_at,
    createdAt: row.created_at,
    thumbnailUrl,
  };
}

export async function listProjects(params: ProjectListParams): Promise<ProjectSummary[]> {
  const supabase = await createClient();
  let query = supabase.from("projects").select("*").limit(200);

  if (params.filter === "archived") query = query.not("archived_at", "is", null);
  else query = query.is("archived_at", null);

  if (params.filter === "drafts") query = query.in("status", ["draft", "uploaded"]);
  if (params.filter === "active") query = query.not("status", "in", "(draft,uploaded,completed)");
  if (params.filter === "completed") query = query.eq("status", "completed");
  if (params.filter === "favourites") query = query.eq("is_favourite", true);
  if (params.collection) query = query.eq("collection", params.collection);

  const pattern = params.q ? toIlikePattern(params.q) : null;
  if (pattern) query = query.or(`title.ilike.${pattern},description.ilike.${pattern}`);

  const order: Record<ProjectListParams["sort"], [keyof ProjectRow, boolean]> = {
    recent: ["last_activity_at", false],
    newest: ["created_at", false],
    oldest: ["created_at", true],
    title: ["title", true],
  };
  const [column, ascending] = order[params.sort];
  const { data, error } = await query.order(column, { ascending });
  if (error) throw new Error(`listProjects: ${error.message}`);

  const rows = data ?? [];
  const thumbs = await thumbnailsFor(rows.map((r) => r.id));
  return rows.map((r) => toSummary(r, thumbs[r.id] ?? null));
}

export async function listCollections(): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select("collection")
    .not("collection", "is", null);
  if (error) throw new Error(`listCollections: ${error.message}`);
  return [...new Set((data ?? []).map((r) => r.collection as string))].sort((a, b) =>
    a.localeCompare(b),
  );
}

export const getProject = cache(async (projectId: string) => {
  const supabase = await createClient();
  const { data: project, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .maybeSingle();
  if (error) {
    // An invalid UUID is a "not found", not a server error.
    if (error.code === "22P02") return null;
    throw new Error(`getProject: ${error.message}`);
  }
  if (!project) return null;

  const { data: assets, error: assetError } = await supabase
    .from("project_assets")
    .select("*")
    .eq("project_id", projectId)
    .order("position");
  if (assetError) throw new Error(`getProject assets: ${assetError.message}`);

  return {
    project,
    assets: await getAssetService().toDTOs((assets ?? []) as ProjectAssetRow[]),
  };
});

export async function getDashboardSummary() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .is("archived_at", null)
    .order("last_activity_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(`dashboard: ${error.message}`);
  const rows = data ?? [];
  const recent = rows.slice(0, 6);
  const thumbs = await thumbnailsFor(recent.map((r) => r.id));
  return {
    counts: {
      total: rows.length,
      inProgress: rows.filter((r) => !["draft", "uploaded", "completed"].includes(r.status)).length,
      completed: rows.filter((r) => r.status === "completed").length,
    },
    recent: recent.map((r) => toSummary(r, thumbs[r.id] ?? null)),
  };
}
