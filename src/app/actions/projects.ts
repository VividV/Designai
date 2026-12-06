"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/lib/auth/session";
import { routes } from "@/lib/routes";
import { createClient } from "@/lib/supabase/server";
import { supabaseStorage } from "@/lib/storage/supabase-storage";
import { projectFolder } from "@/lib/storage/object-storage";
import { DESIGN_BUCKET } from "@/lib/uploads/constants";
import { toFieldErrors, type FormState } from "@/lib/validation/auth";
import { projectDetailsFromForm, projectDetailsSchema } from "@/lib/validation/project";

const projectId = z.uuid();

export async function createProjectAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser(routes.projectNew);
  const values = projectDetailsFromForm(formData);
  const parsed = projectDetailsSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = await supabase.from("projects").insert(parsed.data).select("id").single();
  if (error || !data) {
    console.error("[projects] create failed", error?.code);
    return {
      status: "error",
      message: "We couldn’t create your project. Please try again.",
      values,
    };
  }
  redirect(routes.project(data.id));
}

export async function updateProjectDetailsAction(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  if (!projectId.safeParse(id).success) return { status: "error", message: "Project not found." };
  const values = projectDetailsFromForm(formData);
  const parsed = projectDetailsSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .update({ ...parsed.data, last_activity_at: new Date().toISOString() })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) {
    return { status: "error", message: "We couldn’t save your changes. Please try again.", values };
  }
  refresh();
  return { status: "success", message: "Project details saved." };
}

/** Small mutations triggered from menus and toggles. RLS scopes them to the owner. */
async function patchProject(
  id: string,
  patch: { is_favourite?: boolean; archived_at?: string | null },
) {
  await requireUser();
  if (!projectId.safeParse(id).success) return { ok: false };
  const supabase = await createClient();
  const { data, error } = await supabase.from("projects").update(patch).eq("id", id).select("id");
  if (error || !data?.length) return { ok: false };
  refresh();
  return { ok: true };
}

export async function setFavouriteAction(id: string, favourite: boolean) {
  return patchProject(id, { is_favourite: favourite });
}

export async function setArchivedAction(id: string, archived: boolean) {
  return patchProject(id, { archived_at: archived ? new Date().toISOString() : null });
}

/** Permanently delete a project, its database rows (cascade) and its files. */
export async function deleteProjectAction(id: string, options: { redirectTo?: string } = {}) {
  const user = await requireUser();
  if (!projectId.safeParse(id).success) return { ok: false };

  const supabase = await createClient();
  // Confirms ownership through RLS before touching storage.
  const { data: project } = await supabase.from("projects").select("id").eq("id", id).maybeSingle();
  if (!project) return { ok: false };

  const storage = supabaseStorage(DESIGN_BUCKET);
  const files = await storage.list(projectFolder(user.id, id));
  await storage.remove(files);

  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) {
    console.error("[projects] delete failed", error.code);
    return { ok: false };
  }
  if (options.redirectTo === routes.projects) redirect(routes.projects);
  refresh();
  return { ok: true };
}
