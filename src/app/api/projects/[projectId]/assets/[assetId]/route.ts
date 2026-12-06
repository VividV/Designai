import { editAssetSchema } from "@/lib/api/asset-schemas";
import { assertSameOrigin, handle, readJson, requireApiUser } from "@/lib/api/http";
import { getAssetService } from "@/lib/projects/supabase-repo";

type Ctx = RouteContext<"/api/projects/[projectId]/assets/[assetId]">;

export const maxDuration = 60;

/** Crop / rotate an image, or make it the main reference. */
export const PATCH = handle(async (request, ctx: Ctx) => {
  assertSameOrigin(request);
  const user = await requireApiUser();
  const { projectId, assetId } = await ctx.params;
  const body = await readJson(request, editAssetSchema);
  const service = getAssetService();
  const row = await service.editAsset({ userId: user.id, projectId, assetId, ...body });
  const [asset] = await service.toDTOs([row]);
  return Response.json({ asset }, { headers: { "Cache-Control": "no-store" } });
});

export const DELETE = handle(async (request, ctx: Ctx) => {
  assertSameOrigin(request);
  const user = await requireApiUser();
  const { projectId, assetId } = await ctx.params;
  await getAssetService().deleteAsset({ userId: user.id, projectId, assetId });
  return new Response(null, { status: 204 });
});
