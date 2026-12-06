import { describe, expect, it } from "vitest";

import { isAuthPagePath, isProtectedPath, safeNextPath } from "@/lib/routes";

describe("safeNextPath (open-redirect protection)", () => {
  it.each([
    ["/dashboard", "/dashboard"],
    ["/projects/123?tab=steps#s2", "/projects/123?tab=steps#s2"],
  ])("allows same-origin path %s", (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });

  it.each([
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "javascript:alert(1)",
    "dashboard",
    "",
    "/\u0000x",
    undefined,
    null,
    42,
  ])("rejects %s", (input) => {
    expect(safeNextPath(input)).toBe("/dashboard");
  });

  it("uses the provided fallback", () => {
    expect(safeNextPath("//x", "/onboarding")).toBe("/onboarding");
  });
});

describe("route access rules", () => {
  it("protects app areas, including nested paths", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    expect(isProtectedPath("/projects/abc")).toBe(true);
    expect(isProtectedPath("/settings")).toBe(true);
  });

  it("does not protect public pages or look-alike prefixes", () => {
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/login")).toBe(false);
    expect(isProtectedPath("/dashboardx")).toBe(false);
  });

  it("identifies auth pages signed-in users should skip", () => {
    expect(isAuthPagePath("/login")).toBe(true);
    expect(isAuthPagePath("/register")).toBe(true);
    expect(isAuthPagePath("/forgot-password")).toBe(false);
  });
});
