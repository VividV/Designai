import { after } from "next/server";

import { assertSameOrigin, handle, requireApiUser } from "@/lib/api/http";
import { getTutorialService } from "@/lib/tutorials/supabase-repo";

/** The tutorial is written after the response, within this route's time limit. */
export const maxDuration = 300;

const noStore = { "Cache-Control": "no-store" };

/** Latest tutorial (the browser polls this while a job runs). */
export const GET = handle(
  async (_request, ctx: RouteContext<"/api/projects/[projectId]/tutorial">) => {
    const user = await requireApiUser();
    const { projectId } = await ctx.params;
    const tutorial = await getTutorialService().getLatest({ userId: user.id, projectId });
    return Response.json({ tutorial }, { headers: noStore });
  },
);

/** Write a tutorial from the project's current build plan. */
export const POST = handle(
  async (request, ctx: RouteContext<"/api/projects/[projectId]/tutorial">) => {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { projectId } = await ctx.params;
    const service = getTutorialService();
    const { tutorial, started } = await service.start({ userId: user.id, projectId });
    if (started) after(() => service.run(tutorial.id));
    return Response.json({ tutorial }, { status: started ? 202 : 200, headers: noStore });
  },
);
