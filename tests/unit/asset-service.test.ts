// @vitest-environment node
import { randomUUID } from "node:crypto";

import { beforeEach, describe, expect, it } from "vitest";

import { cleanFilename, createAssetService, NotFoundError } from "@/lib/projects/asset-service";
import { incomingPath } from "@/lib/storage/object-storage";
import { UploadError } from "@/lib/uploads/errors";

import { makeImage, makePdf } from "../fixtures/files";
import { memoryDeps } from "../fixtures/memory-asset-deps";

const alice = randomUUID();
const bob = randomUUID();
let deps: ReturnType<typeof memoryDeps>;
let service: ReturnType<typeof createAssetService>;
let projectId: string;

beforeEach(() => {
  deps = memoryDeps();
  service = createAssetService({ repo: deps.repo, storage: deps.storage });
  projectId = randomUUID();
  deps.projects.set(projectId, { id: projectId, user_id: alice, status: "draft" });
});

/** Simulate the browser: get a signed URL, then put bytes at the incoming path. */
async function upload(
  bytes: Uint8Array,
  opts: { kind?: "primary" | "reference"; filename?: string; replaceAssetId?: string } = {},
) {
  const filename = opts.filename ?? "design.png";
  const { uploadId } = await service.prepareUpload({
    userId: alice,
    projectId,
    filename,
    size: bytes.byteLength,
    contentType: "image/png",
    replaceAssetId: opts.replaceAssetId,
  });
  deps.files.set(incomingPath(alice, projectId, uploadId), bytes);
  return service.finaliseUpload({
    userId: alice,
    projectId,
    uploadId,
    filename,
    kind: opts.kind ?? "primary",
    replaceAssetId: opts.replaceAssetId,
  });
}

describe("asset service", () => {
  it("processes an upload into source, working and thumbnail files and removes the raw upload", async () => {
    const row = await upload(await makeImage("png", 800, 600));
    expect(row).toMatchObject({ kind: "primary", source_format: "png", width: 800, height: 600 });
    const keys = [...deps.files.keys()];
    expect(keys.every((k) => k.startsWith(`${alice}/${projectId}/`))).toBe(true);
    expect(keys.some((k) => k.includes("/incoming/"))).toBe(false);
    expect(keys.filter((k) => k.includes(row.id))).toHaveLength(3);
    expect(deps.projects.get(projectId)!.status).toBe("uploaded");
  });

  it("removes the raw upload even when processing fails", async () => {
    await expect(
      upload(Buffer.from("<html>not an image</html>"), { filename: "x.png" }),
    ).rejects.toBeInstanceOf(UploadError);
    expect(deps.files.size).toBe(0);
    expect(deps.assets).toHaveLength(0);
  });

  it("records the detected format, not the claimed one", async () => {
    const row = await upload(makePdf(), { filename: "looks-like.png" });
    expect(row.source_format).toBe("pdf");
  });

  it("makes the first image primary and keeps later ones as references", async () => {
    await upload(await makeImage("png"), { kind: "reference" });
    const second = await upload(await makeImage("jpeg"), { kind: "reference" });
    expect(deps.assets.map((a) => a.kind).sort()).toEqual(["primary", "reference"]);
    expect(second.kind).toBe("reference");
  });

  it("demotes the old primary when a new primary is uploaded", async () => {
    const first = await upload(await makeImage("png"));
    const second = await upload(await makeImage("png"), { kind: "primary" });
    expect(deps.assets.find((a) => a.id === first.id)!.kind).toBe("reference");
    expect(second.kind).toBe("primary");
  });

  it("enforces the per-project image limit", async () => {
    for (let i = 0; i < 5; i++) await upload(await makeImage("png", 40, 40), { kind: "reference" });
    await expect(
      service.prepareUpload({
        userId: alice,
        projectId,
        filename: "6.png",
        size: 100,
        contentType: "image/png",
      }),
    ).rejects.toMatchObject({ code: "limit_reached" });
  });

  it("rejects oversized and unsupported uploads before issuing a URL", async () => {
    await expect(
      service.prepareUpload({
        userId: alice,
        projectId,
        filename: "a.png",
        size: 16 * 1024 * 1024,
        contentType: "image/png",
      }),
    ).rejects.toMatchObject({ code: "too_large" });
    await expect(
      service.prepareUpload({
        userId: alice,
        projectId,
        filename: "a.exe",
        size: 10,
        contentType: "application/x-msdownload",
      }),
    ).rejects.toMatchObject({ code: "unsupported_type" });
  });

  it("does not let another user touch the project", async () => {
    await expect(
      service.prepareUpload({
        userId: bob,
        projectId,
        filename: "a.png",
        size: 10,
        contentType: "image/png",
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
    const row = await upload(await makeImage("png"));
    await expect(
      service.deleteAsset({ userId: bob, projectId, assetId: row.id }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("rejects non-UUID upload ids (no path traversal)", async () => {
    await expect(
      service.finaliseUpload({
        userId: alice,
        projectId,
        uploadId: "../../other-user/x",
        filename: "a.png",
        kind: "primary",
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("re-derives previews when cropping and rotating", async () => {
    const row = await upload(await makeImage("png", 400, 200));
    const edited = await service.editAsset({
      userId: alice,
      projectId,
      assetId: row.id,
      rotation: 90,
      crop: { x: 0, y: 0, width: 100, height: 100 },
    });
    expect(edited).toMatchObject({
      rotation: 90,
      width: 100,
      height: 100,
      crop: { x: 0, y: 0, width: 100, height: 100 },
    });
  });

  it("replaces an image in place, keeping its role", async () => {
    const primary = await upload(await makeImage("png"));
    const replacement = await upload(await makeImage("jpeg", 50, 50), {
      kind: "reference",
      replaceAssetId: primary.id,
    });
    expect(replacement.kind).toBe("primary");
    expect(deps.assets.map((a) => a.id)).toEqual([replacement.id]);
    expect([...deps.files.keys()].some((k) => k.includes(primary.id))).toBe(false);
  });

  it("promotes the next reference and resets status when the primary is removed", async () => {
    const primary = await upload(await makeImage("png"));
    const ref = await upload(await makeImage("png"), { kind: "reference" });
    await service.deleteAsset({ userId: alice, projectId, assetId: primary.id });
    expect(deps.assets.find((a) => a.id === ref.id)!.kind).toBe("primary");
    await service.deleteAsset({ userId: alice, projectId, assetId: ref.id });
    expect(deps.projects.get(projectId)!.status).toBe("draft");
    expect(deps.files.size).toBe(0);
  });

  it("locks images while an analysis is running", async () => {
    const row = await upload(await makeImage("png"));
    deps.projects.get(projectId)!.status = "analysing";
    const busy = { code: "busy", status: 409 };
    await expect(upload(await makeImage("png"))).rejects.toMatchObject(busy);
    await expect(
      service.editAsset({ userId: alice, projectId, assetId: row.id, rotation: 90 }),
    ).rejects.toMatchObject(busy);
    await expect(
      service.deleteAsset({ userId: alice, projectId, assetId: row.id }),
    ).rejects.toMatchObject(busy);
    expect(deps.assets).toHaveLength(1);
    deps.projects.get(projectId)!.status = "generating";
    await expect(
      service.deleteAsset({ userId: alice, projectId, assetId: row.id }),
    ).rejects.toMatchObject({ code: "busy", message: /build plan/ });
  });

  it("returns signed URLs and never storage paths to the browser", async () => {
    const row = await upload(await makeImage("png"));
    const [dto] = await service.toDTOs([row]);
    expect(dto.thumbnailUrl).toMatch(/^https:\/\/storage\.test\/sign\//);
    expect(Object.keys(dto)).not.toContain("storage_path");
  });
});

describe("cleanFilename", () => {
  it("strips paths and control characters", () => {
    expect(cleanFilename("../../etc/passwd")).toBe("passwd");
    expect(cleanFilename("C:\\Users\\a\\logo\u0007.png")).toBe("logo.png");
    expect(cleanFilename("")).toBe("upload");
  });
});
