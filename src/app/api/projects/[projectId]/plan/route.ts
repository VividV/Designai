import { after } from "next/server";
import { z } from "zod";

import { assertSameOrigin, handle, HttpError, readJson, requireApiUser } from "@/lib/api/http";
import { getPlanningService } from "@/lib/planning/supabase-repo";

/** The plan runs after the response, within this route's time limit. */
export const maxDuration = 300;

const noStore = { "Cache-Control": "no-store" };
const MAX_BODY_BYTES = 64 * 1024;

/** Latest construction plan (the browser polls this while a job runs). */
export const GET = handle(async (_request, ctx: RouteContext<"/api/projects/[projectId]/plan">) => {
  const user = await requireApiUser();
  const { projectId } = await ctx.params;
  const plan = await getPlanningService().getLatestPlan({ userId: user.id, projectId });
  return Response.json({ plan }, { headers: noStore });
});

/**
 * Confirm the analysis and start a plan. With `review`, the learner's latest
 * corrections are saved first; without it, the stored review is used.
 */
export const POST = handle(async (request, ctx: RouteContext<"/api/projects/[projectId]/plan">) => {
  assertSameOrigin(request);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    throw new HttpError(413, "Too many changes to save at once.", "too_large");
  }
  const user = await requireApiUser();
  const { projectId } = await ctx.params;
  const body = await readJson(request, z.object({ review: z.unknown().optional() }));
  const service = getPlanningService();
  const { plan, started } = await service.start({
    userId: user.id,
    projectId,
    review: body.review,
  });
  if (started) after(() => service.run(plan.id));
  return Response.json({ plan }, { status: started ? 202 : 200, headers: noStore });
});
