import { after } from "next/server";

import { assertSameOrigin, handle, requireApiUser } from "@/lib/api/http";
import { getAnalysisService } from "@/lib/analysis/supabase-repo";

/** The analysis runs after the response, within this route's time limit. */
export const maxDuration = 300;

const noStore = { "Cache-Control": "no-store" };

/** Latest analysis for the project (the browser polls this while a job runs). */
export const GET = handle(
  async (_request, ctx: RouteContext<"/api/projects/[projectId]/analysis">) => {
    const user = await requireApiUser();
    const { projectId } = await ctx.params;
    const analysis = await getAnalysisService().getLatest({ userId: user.id, projectId });
    return Response.json({ analysis }, { headers: noStore });
  },
);

/** Start (or re-run) the analysis of the main reference image. */
export const POST = handle(
  async (request, ctx: RouteContext<"/api/projects/[projectId]/analysis">) => {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { projectId } = await ctx.params;
    const service = getAnalysisService();
    const { analysis, started } = await service.start({ userId: user.id, projectId });
    if (started) after(() => service.run(analysis.id));
    return Response.json({ analysis }, { status: started ? 202 : 200, headers: noStore });
  },
);
