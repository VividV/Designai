import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import type { ProfileRow } from "@/lib/supabase/database.types";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { routes } from "@/lib/routes";

export type CurrentUser = { id: string; email: string | null };

/**
 * Data Access Layer: the single place that resolves the signed-in user.
 * Uses getClaims(), which verifies the JWT signature, rather than trusting
 * the cookie contents. Deduplicated per request with React cache().
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return { id: data.claims.sub, email: (data.claims.email as string | undefined) ?? null };
});

/** Resolve the user or redirect to login. Use in every protected page/action. */
export async function requireUser(next?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(next ? `${routes.login}?next=${encodeURIComponent(next)}` : routes.login);
  }
  return user;
}

export const getProfile = cache(async (userId: string): Promise<ProfileRow | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(`Could not load profile: ${error.message}`);
  return data;
});

/** Signed-in user with a completed onboarding profile; redirects otherwise. */
export async function requireOnboardedUser(next?: string) {
  const user = await requireUser(next);
  const profile = await getProfile(user.id);
  if (!profile?.onboarded_at) redirect(routes.onboarding);
  return { user, profile };
}
