import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { isProtectedPath, isAuthPagePath, routes } from "@/lib/routes";

import type { Database } from "./database.types";
import { getSupabasePublicConfig } from "./config";

/**
 * Refreshes the Supabase session cookie on every request and performs the
 * optimistic auth redirects. Pages and actions still verify the user
 * themselves (defence in depth); this is only the first gate.
 */
export async function updateSession(request: NextRequest) {
  const config = getSupabasePublicConfig();
  const { pathname, search } = request.nextUrl;

  if (!config) {
    // Auth not configured: protected areas cannot work, send users to login,
    // which explains the situation.
    if (isProtectedPath(pathname)) {
      return redirectTo(request, routes.login, pathname + search);
    }
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Do not run code between createServerClient and getClaims(): it refreshes
  // the session and must run on every request.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);

  if (!signedIn && isProtectedPath(pathname)) {
    return withCookies(redirectTo(request, routes.login, pathname + search), response);
  }
  if (signedIn && isAuthPagePath(pathname)) {
    return withCookies(redirectTo(request, routes.dashboard), response);
  }
  return response;
}

function redirectTo(request: NextRequest, path: string, next?: string) {
  const url = request.nextUrl.clone();
  url.pathname = path;
  url.search = "";
  if (next) url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}

/** Carry refreshed auth cookies over to a redirect response. */
function withCookies(target: NextResponse, source: NextResponse) {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));
  const cacheControl = source.headers.get("Cache-Control");
  if (cacheControl) target.headers.set("Cache-Control", cacheControl);
  return target;
}
