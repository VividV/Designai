import "server-only";

import { parseServerEnv, type ServerEnv } from "./schema";
import { publicEnv } from "./public";

let cached: ServerEnv | undefined;

/**
 * Server-only environment, validated on first access (not at import time) so
 * that `next build` succeeds before every integration is configured.
 */
export function serverEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}

/** Which integrations are configured. Never exposes secret values. */
export function integrationStatus() {
  const env = serverEnv();
  return {
    supabase: Boolean(
      publicEnv.NEXT_PUBLIC_SUPABASE_URL &&
      publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      env.SUPABASE_SERVICE_ROLE_KEY,
    ),
    ai: env.AI_PROVIDER === "mock" ? ("mock" as const) : ("live" as const),
    aiProvider: env.AI_PROVIDER,
    payments: Boolean(env.PAYSTACK_SECRET_KEY && publicEnv.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY),
    monitoring: Boolean(env.SENTRY_DSN || publicEnv.NEXT_PUBLIC_SENTRY_DSN),
  };
}

/** For tests only. */
export function __resetServerEnvCache() {
  cached = undefined;
}
