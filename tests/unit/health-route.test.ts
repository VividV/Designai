import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: async () => undefined }));

describe("GET /api/health", () => {
  const original = { ...process.env };

  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    process.env = { ...original };
  });

  it("reports integration status without secrets", async () => {
    process.env = {
      ...original,
      NODE_ENV: "test",
      AI_PROVIDER: "mock",
      PAYSTACK_SECRET_KEY: "sk_live_secret",
    };
    const { GET } = await import("@/app/api/health/route");
    const res = await GET();
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.status).toBe("ok");
    expect(body.integrations.ai).toBe("mock");
    expect(JSON.stringify(body)).not.toContain("sk_live_secret");
  });

  it("returns 503 when configuration is invalid", async () => {
    process.env = {
      ...original,
      NODE_ENV: "test",
      AI_PROVIDER: "anthropic",
      ANTHROPIC_API_KEY: "",
    };
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { GET } = await import("@/app/api/health/route");
    const res = await GET();
    expect(res.status).toBe(503);
    expect((await res.json()).status).toBe("misconfigured");
    errorSpy.mockRestore();
  });
});
