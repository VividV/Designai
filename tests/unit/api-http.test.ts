// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: async () => null }));

const { assertSameOrigin, handle, HttpError, readJson, requireApiUser } =
  await import("@/lib/api/http");
const { UploadError } = await import("@/lib/uploads/errors");
const { NotFoundError } = await import("@/lib/projects/asset-service");
const { AnalysisError } = await import("@/lib/analysis/service");
const { PlanningError } = await import("@/lib/planning/service");

const req = (headers: Record<string, string>, body?: string) =>
  new Request("http://localhost:3000/api/x", { method: "POST", headers, body });

describe("assertSameOrigin", () => {
  it("accepts same-origin requests", () => {
    expect(() => assertSameOrigin(req({ origin: "http://localhost:3000" }))).not.toThrow();
  });

  it("blocks cross-site and origin-less requests", () => {
    expect(() => assertSameOrigin(req({ origin: "https://evil.example" }))).toThrow(HttpError);
    expect(() => assertSameOrigin(req({}))).toThrow(HttpError);
  });
});

describe("readJson", () => {
  const schema = z.object({ n: z.number() });

  it("requires a JSON content type (blocks form-based CSRF)", async () => {
    await expect(
      readJson(req({ "content-type": "text/plain" }, '{"n":1}'), schema),
    ).rejects.toMatchObject({ status: 415 });
  });

  it("validates against the schema", async () => {
    await expect(
      readJson(req({ "content-type": "application/json" }, '{"n":"x"}'), schema),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      readJson(req({ "content-type": "application/json" }, "{oops"), schema),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      readJson(req({ "content-type": "application/json" }, '{"n":2}'), schema),
    ).resolves.toEqual({ n: 2 });
  });
});

describe("handle", () => {
  const run = (error: unknown) => handle(async () => Promise.reject(error))(req({}), {});

  it("maps known errors to safe JSON responses", async () => {
    expect((await run(new UploadError("too_large", "Too big", 413))).status).toBe(413);
    expect((await run(new NotFoundError())).status).toBe(404);
    expect((await run(new HttpError(403, "no"))).status).toBe(403);
  });

  it("maps analysis errors with their code", async () => {
    const res = await run(new AnalysisError("limit_reached", "Daily limit reached", 429));
    expect(res.status).toBe(429);
    expect(await res.json()).toMatchObject({ error: { code: "limit_reached" } });
    const busy = await run(new PlanningError("busy", "Plan running", 409));
    expect(busy.status).toBe(409);
    expect(await busy.json()).toMatchObject({ error: { code: "busy", message: "Plan running" } });
  });

  it("hides internal error details", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await run(new Error("connection string postgres://secret"));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("secret");
    spy.mockRestore();
  });

  it("requires a signed-in user", async () => {
    await expect(requireApiUser()).rejects.toMatchObject({ status: 401 });
  });
});
