import { finaliseUploadSchema } from "@/lib/api/asset-schemas";
import { assertSameOrigin, handle, readJson, requireApiUser } from "@/lib/api/http";
import { getAssetService } from "@/lib/projects/supabase-repo";

export const maxDuration = 60;

/** Step 2 of an upload: validate, sanitise and process the stored file. */
export const POST = handle(
  async (request, ctx: RouteContext<"/api/projects/[projectId]/assets">) => {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { projectId } = await ctx.params;
    const body = await readJson(request, finaliseUploadSchema);
    const service = getAssetService();
    const row = await service.finaliseUpload({ userId: user.id, projectId, ...body });
    const [asset] = await service.toDTOs([row]);
    return Response.json({ asset }, { status: 201, headers: { "Cache-Control": "no-store" } });
  },
);
