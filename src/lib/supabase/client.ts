"use client";

import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "./database.types";
import { getSupabasePublicConfig, SupabaseNotConfiguredError } from "./config";

/** Browser Supabase client (anon key + user session cookie; RLS applies). */
export function createClient() {
  const config = getSupabasePublicConfig();
  if (!config) throw new SupabaseNotConfiguredError();
  return createBrowserClient<Database>(config.url, config.anonKey);
}
