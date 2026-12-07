import { z } from "zod";

import { assertSameOrigin, handle, HttpError, readJson, requireApiUser } from "@/lib/api/http";
import { getPlanningService } from "@/lib/planning/supabase-repo";

const noStore = { "Cache-Control": "no-store" };
const MAX_BODY_BYTES = 64 * 1024;

/** The learner's review of the latest analysis (null before an analysis succeeds). */
export const GET = handle(
  async (_request, ctx: RouteContext<"/api/projects/[projectId]/review">) => {
    const user = await requireApiUser();
    const { projectId } = await ctx.params;
    const review = await getPlanningService().getReview({ userId: user.id, projectId });
    return Response.json({ review }, { headers: noStore });
  },
);

/** Save corrections without confirming. The review itself is validated by the service. */
export const PUT = handle(
  async (request, ctx: RouteContext<"/api/projects/[projectId]/review">) => {
    assertSameOrigin(request);
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
      throw new HttpError(413, "Too many changes to save at once.", "too_large");
    }
    const user = await requireApiUser();
    const { projectId } = await ctx.params;
    const body = await readJson(request, z.object({ review: z.unknown() }));
    const review = await getPlanningService().saveReview({
      userId: user.id,
      projectId,
      review: body.review,
    });
    return Response.json({ review }, { headers: noStore });
  },
);

/** Discard corrections and return to the AI's analysis. */
export const DELETE = handle(
  async (request, ctx: RouteContext<"/api/projects/[projectId]/review">) => {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { projectId } = await ctx.params;
    const body = await readJson(request, z.object({ analysisId: z.uuid() }));
    const review = await getPlanningService().resetReview({
      userId: user.id,
      projectId,
      analysisId: body.analysisId,
    });
    return Response.json({ review }, { headers: noStore });
  },
);
