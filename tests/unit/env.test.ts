import { describe, expect, it } from "vitest";

import { parsePublicEnv, parseServerEnv } from "@/lib/env/schema";

describe("server env", () => {
  it("defaults to clearly labelled mock AI mode in development", () => {
    const env = parseServerEnv({ NODE_ENV: "development" });
    expect(env.AI_PROVIDER).toBe("mock");
    expect(env.AI_MODEL_REASONING).toBeTruthy();
  });

  it("treats empty strings as unset", () => {
    const env = parseServerEnv({ NODE_ENV: "development", PAYSTACK_SECRET_KEY: "" });
    expect(env.PAYSTACK_SECRET_KEY).toBeUndefined();
  });

  it("requires an API key for a live AI provider", () => {
    expect(() => parseServerEnv({ AI_PROVIDER: "anthropic" })).toThrow(/ANTHROPIC_API_KEY/);
    expect(
      parseServerEnv({ AI_PROVIDER: "anthropic", ANTHROPIC_API_KEY: "sk-test" }).AI_PROVIDER,
    ).toBe("anthropic");
  });

  it("refuses mock AI in production unless explicitly allowed", () => {
    expect(() => parseServerEnv({ NODE_ENV: "production" })).toThrow(/not allowed in production/);
    expect(
      parseServerEnv({ NODE_ENV: "production", AI_ALLOW_MOCK_IN_PRODUCTION: "true" }).AI_PROVIDER,
    ).toBe("mock");
  });

  it("never includes secret values in error messages", () => {
    try {
      parseServerEnv({ AI_PROVIDER: "anthropic", SENTRY_DSN: "not-a-url-secret-123" });
      expect.unreachable();
    } catch (e) {
      expect(String(e)).not.toContain("secret-123");
    }
  });
});

describe("public env", () => {
  it("provides a default app URL", () => {
    expect(parsePublicEnv({}).NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
  });

  it("rejects an invalid Supabase URL", () => {
    expect(() => parsePublicEnv({ NEXT_PUBLIC_SUPABASE_URL: "nope" })).toThrow();
  });
});
