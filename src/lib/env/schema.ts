import { z } from "zod";

/**
 * Environment schemas. Kept free of `server-only` so they can be unit tested.
 *
 * Every integration is optional at boot so the app stays deployable while
 * phases land. Features check `isConfigured` helpers (see ./server.ts) and
 * fail with a clear message instead of crashing the whole app.
 */

const optionalString = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .optional();

const optionalUrl = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .pipe(z.url().optional())
  .optional();

export const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().trim().pipe(z.url()).default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: optionalUrl,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalString,
  NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY: optionalString,
  NEXT_PUBLIC_SENTRY_DSN: optionalUrl,
});

export const AI_PROVIDERS = ["anthropic", "mock"] as const;
export type AiProvider = (typeof AI_PROVIDERS)[number];

export const serverEnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

    // Supabase (service role is server-only; bypasses RLS — use sparingly)
    SUPABASE_SERVICE_ROLE_KEY: optionalString,

    // AI
    AI_PROVIDER: z.enum(AI_PROVIDERS).default("mock"),
    AI_ALLOW_MOCK_IN_PRODUCTION: z
      .enum(["true", "false"])
      .default("false")
      .transform((v) => v === "true"),
    ANTHROPIC_API_KEY: optionalString,
    AI_MODEL_REASONING: z.string().trim().default("claude-opus-5-5"),
    AI_MODEL_FAST: z.string().trim().default("claude-sonnet-5-5"),

    // Payments (Paystack). Prices live in Paystack plans, never in code.
    PAYSTACK_SECRET_KEY: optionalString,
    PAYSTACK_PLAN_CODE_PRO_MONTHLY: optionalString,
    PAYSTACK_PLAN_CODE_PRO_YEARLY: optionalString,

    // Background jobs / cron authentication
    CRON_SECRET: optionalString,

    // Monitoring
    SENTRY_DSN: optionalUrl,
    SENTRY_AUTH_TOKEN: optionalString,
  })
  .superRefine((env, ctx) => {
    if (env.AI_PROVIDER === "anthropic" && !env.ANTHROPIC_API_KEY) {
      ctx.addIssue({
        code: "custom",
        path: ["ANTHROPIC_API_KEY"],
        message: "ANTHROPIC_API_KEY is required when AI_PROVIDER=anthropic",
      });
    }
    if (
      env.NODE_ENV === "production" &&
      env.AI_PROVIDER === "mock" &&
      !env.AI_ALLOW_MOCK_IN_PRODUCTION
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["AI_PROVIDER"],
        message:
          "AI_PROVIDER=mock is not allowed in production. Configure a live provider, or set AI_ALLOW_MOCK_IN_PRODUCTION=true for a clearly labelled preview deployment.",
      });
    }
  });

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Format zod issues into a single readable message without leaking values. */
export function formatEnvError(error: z.ZodError): string {
  return error.issues
    .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("\n");
}

export function parsePublicEnv(source: Record<string, string | undefined>): PublicEnv {
  const result = publicEnvSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid public environment variables:\n${formatEnvError(result.error)}`);
  }
  return result.data;
}

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid server environment variables:\n${formatEnvError(result.error)}`);
  }
  return result.data;
}
