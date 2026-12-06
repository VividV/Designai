import { prepareUploadSchema } from "@/lib/api/asset-schemas";
import { assertSameOrigin, handle, readJson, requireApiUser } from "@/lib/api/http";
import { getAssetService } from "@/lib/projects/supabase-repo";

/**
 * Step 1 of an upload: returns a one-time signed URL. The browser sends the
 * file straight to private storage (avoids serverless body-size limits), then
 * calls POST /assets to have it validated and processed.
 */
export const POST = handle(
  async (request, ctx: RouteContext<"/api/projects/[projectId]/uploads">) => {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { projectId } = await ctx.params;
    const body = await readJson(request, prepareUploadSchema);
    const result = await getAssetService().prepareUpload({ userId: user.id, projectId, ...body });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  },
);
