import "server-only";

import { z } from "zod";

import { AnalysisError } from "@/lib/analysis/service";
import { PlanningError } from "@/lib/planning/service";
import { TutorialError } from "@/lib/tutorials/service";
import { NotFoundError } from "@/lib/projects/asset-service";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/session";
import { publicEnv } from "@/lib/env/public";
import { UploadError } from "@/lib/uploads/errors";
import { SupabaseNotConfiguredError } from "@/lib/supabase/config";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code = "error",
  ) {
    super(message);
  }
}

export const jsonError = (status: number, message: string, code = "error") =>
  Response.json({ error: { code, message } }, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Reject cross-site requests to state-changing endpoints. Browsers always send
 * Origin on POST/PATCH/DELETE fetches; it must match this app's origin.
 */
export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) throw new HttpError(403, "Missing origin.", "forbidden");
  const allowed = new Set([
    new URL(publicEnv.NEXT_PUBLIC_APP_URL).origin,
    new URL(request.url).origin,
  ]);
  if (!allowed.has(origin)) throw new HttpError(403, "Cross-site request blocked.", "forbidden");
}

export async function requireApiUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, "Please sign in again.", "unauthorised");
  return user;
}

export async function readJson<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<z.infer<T>> {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    throw new HttpError(415, "Expected a JSON request.", "unsupported_media_type");
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new HttpError(400, "Malformed request.", "bad_request");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new HttpError(400, "Invalid request.", "bad_request");
  return parsed.data;
}

/** Wrap a route handler: map known errors to safe JSON responses; log the rest. */
export function handle<Ctx>(fn: (request: Request, ctx: Ctx) => Promise<Response>) {
  return async (request: Request, ctx: Ctx): Promise<Response> => {
    try {
      return await fn(request, ctx);
    } catch (error) {
      if (error instanceof HttpError) return jsonError(error.status, error.message, error.code);
      if (error instanceof UploadError) return jsonError(error.status, error.message, error.code);
      if (error instanceof NotFoundError) return jsonError(404, error.message, "not_found");
      if (error instanceof AnalysisError) return jsonError(error.status, error.message, error.code);
      if (error instanceof PlanningError) return jsonError(error.status, error.message, error.code);
      if (error instanceof TutorialError) return jsonError(error.status, error.message, error.code);
      if (error instanceof SupabaseNotConfiguredError) {
        return jsonError(503, "Storage isn’t configured for this site yet.", "not_configured");
      }
      console.error("[api] unhandled error", error);
      return jsonError(500, "Something went wrong on our side. Please try again.", "internal");
    }
  };
}
