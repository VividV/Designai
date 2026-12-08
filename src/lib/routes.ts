/** Central route map and access rules (shared by proxy, pages and actions). */
export const routes = {
  home: "/",
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  authConfirm: "/auth/confirm",
  onboarding: "/onboarding",
  dashboard: "/dashboard",
  settings: "/settings",
  projects: "/projects",
  projectNew: "/projects/new",
  project: (id: string) => `/projects/${id}`,
  projectAnalysis: (id: string) => `/projects/${id}/analysis`,
  projectReview: (id: string) => `/projects/${id}/review`,
  projectPlan: (id: string) => `/projects/${id}/plan`,
  projectTutorial: (id: string) => `/projects/${id}/tutorial`,
  library: "/library",
  libraryTool: (slug: string) => `/library/${slug}`,
} as const;

/** Areas that require a signed-in user. */
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/onboarding",
  "/settings",
  "/projects",
  "/tutorials",
  "/library",
  "/billing",
  "/reset-password",
];

/** Pages a signed-in user should not see (they are redirected to the dashboard). */
const AUTH_PAGES = ["/login", "/register"];

const matches = (pathname: string, prefix: string) =>
  pathname === prefix || pathname.startsWith(`${prefix}/`);

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => matches(pathname, p));
}

export function isAuthPagePath(pathname: string): boolean {
  return AUTH_PAGES.some((p) => matches(pathname, p));
}

/**
 * Sanitise a post-login redirect target. Only same-origin relative paths are
 * allowed, preventing open redirects (e.g. "//evil.com", "/\\evil.com").
 */
export function safeNextPath(next: unknown, fallback: string = routes.dashboard): string {
  if (typeof next !== "string" || next.length === 0 || next.length > 512) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f]/.test(next)) return fallback;
  try {
    const url = new URL(next, "http://internal.invalid");
    if (url.origin !== "http://internal.invalid") return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
