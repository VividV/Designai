// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

let config: { url: string; anonKey: string } | null = null;
let claims: { sub: string } | null = null;

vi.mock("@/lib/supabase/config", () => ({ getSupabasePublicConfig: () => config }));
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: { getClaims: async () => ({ data: claims ? { claims } : null }) },
  }),
}));

const { updateSession } = await import("@/lib/supabase/proxy");
const req = (path: string) => new NextRequest(new URL(path, "http://localhost:3000"));

beforeEach(() => {
  config = { url: "https://x.supabase.co", anonKey: "anon" };
  claims = null;
});

describe("proxy auth gate", () => {
  it("redirects signed-out users from protected pages to login, keeping the destination", async () => {
    const res = await updateSession(req("/settings?tab=profile"));
    expect(res.status).toBe(307);
    const location = new URL(res.headers.get("location")!);
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toBe("/settings?tab=profile");
  });

  it("lets signed-out users see public pages", async () => {
    const res = await updateSession(req("/"));
    expect(res.headers.get("location")).toBeNull();
  });

  it("sends signed-in users away from login to the dashboard", async () => {
    claims = { sub: "user-1" };
    const res = await updateSession(req("/login"));
    expect(new URL(res.headers.get("location")!).pathname).toBe("/dashboard");
  });

  it("lets signed-in users reach protected pages", async () => {
    claims = { sub: "user-1" };
    const res = await updateSession(req("/dashboard"));
    expect(res.headers.get("location")).toBeNull();
  });

  it("still protects app pages when auth is not configured", async () => {
    config = null;
    const res = await updateSession(req("/dashboard"));
    expect(new URL(res.headers.get("location")!).pathname).toBe("/login");
  });
});
