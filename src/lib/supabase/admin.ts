import "server-only";

import { createClient } from "@supabase/supabase-js";

import { serverEnv } from "@/lib/env/server";

import type { Database } from "./database.types";
import { getSupabasePublicConfig, SupabaseNotConfiguredError } from "./config";

/**
 * Service-role client. BYPASSES Row Level Security.
 * Only for trusted server code (AI jobs, webhooks) after authorising the user.
 * Always filter by the authorised user's id explicitly.
 */
export function createAdminClient() {
  const config = getSupabasePublicConfig();
  const serviceKey = serverEnv().SUPABASE_SERVICE_ROLE_KEY;
  if (!config || !serviceKey) throw new SupabaseNotConfiguredError();
  return createClient<Database>(config.url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
