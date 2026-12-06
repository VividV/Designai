// @vitest-environment node
import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { detectFormat } from "@/lib/uploads/detect";
import { UploadError } from "@/lib/uploads/errors";
import { createDerivatives, normaliseCrop, normaliseUpload } from "@/lib/uploads/process";
import { sanitizeSvg } from "@/lib/uploads/sanitize-svg";

import {
  MALICIOUS_SVG,
  SIMPLE_SVG,
  makeImage,
  makePdf,
  makeRotatedJpegWithExif,
} from "../fixtures/files";

const errorCode = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    if (e instanceof UploadError) return e.code;
    throw e;
  }
  throw new Error("expected UploadError");
};

describe("detectFormat (magic bytes)", () => {
  it("identifies each supported format from content", async () => {
    expect(detectFormat(await makeImage("jpeg"))).toBe("jpeg");
    expect(detectFormat(await makeImage("png"))).toBe("png");
    expect(detectFormat(await makeImage("webp"))).toBe("webp");
    expect(detectFormat(makePdf())).toBe("pdf");
    expect(detectFormat(Buffer.from(SIMPLE_SVG))).toBe("svg");
  });

  it("ignores misleading names: an HTML or script file is not an image", () => {
    expect(detectFormat(Buffer.from("<html><script>alert(1)</script></html>"))).toBeNull();
    expect(detectFormat(Buffer.from("#!/bin/sh\nrm -rf /"))).toBeNull();
    expect(detectFormat(Buffer.from([0x4d, 0x5a, 0x90, 0x00]))).toBeNull(); // Windows .exe
    expect(detectFormat(Buffer.from("GIF89a......"))).toBeNull();
  });

  it("rejects binary data containing an <svg string", () => {
    expect(detectFormat(Buffer.concat([Buffer.from("<svg>"), Buffer.from([0, 1, 2])]))).toBeNull();
  });
});

describe("sanitizeSvg", () => {
  it("removes scripts, handlers, foreign content and external references", () => {
    const clean = sanitizeSvg(MALICIOUS_SVG);
    for (const banned of [
      "<script",
      "onload",
      "foreignObject",
      "iframe",
      "file:",
      "javascript:",
      "evil.example",
      "@import",
    ]) {
      expect(clean).not.toContain(banned);
    }
    expect(clean).toContain('fill="url(#grad)"'); // internal references survive
    expect(clean).toContain('href="#ok"');
  });

  it("keeps ordinary design markup including <style>", () => {
    const clean = sanitizeSvg(SIMPLE_SVG);
    expect(clean).toContain("<rect");
    expect(clean).toContain(".a{fill:#e85d3a}");
  });

  it("refuses entity declarations (XXE / billion laughs)", () => {
    const xxe = `<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY x SYSTEM "file:///etc/passwd">]><svg xmlns="http://www.w3.org/2000/svg">&x;</svg>`;
    expect(() => sanitizeSvg(xxe)).toThrow(UploadError);
  });
});

describe("normaliseUpload", () => {
  it.each(["jpeg", "png", "webp"] as const)(
    "normalises %s and keeps its format",
    async (format) => {
      const result = await normaliseUpload(await makeImage(format, 320, 200));
      expect(result.detected).toBe(format);
      expect(result.source).toMatchObject({ format, width: 320, height: 200 });
      expect(result.sha256).toMatch(/^[a-f0-9]{64}$/);
    },
  );

  it("applies EXIF orientation and strips all metadata", async () => {
    const result = await normaliseUpload(await makeRotatedJpegWithExif());
    expect(result.source).toMatchObject({ width: 100, height: 400 });
    const meta = await sharp(result.source.bytes).metadata();
    expect(meta.exif).toBeUndefined();
    expect(meta.orientation).toBeUndefined();
    expect(result.source.bytes.includes(Buffer.from("Secret Person"))).toBe(false);
  });

  it("downscales very large images to the source limit", async () => {
    const result = await normaliseUpload(await makeImage("png", 5000, 1000));
    expect(result.source.width).toBe(4096);
  });

  it("rasterises a sanitised SVG", async () => {
    const result = await normaliseUpload(
      Buffer.from(
        MALICIOUS_SVG.replace(
          'viewBox="0 0 10 10"',
          'viewBox="0 0 10 10" width="100" height="100"',
        ),
      ),
    );
    expect(result.detected).toBe("svg");
    expect(result.source.format).toBe("png");
    expect(result.source.width).toBeGreaterThanOrEqual(1000);
    expect(result.sanitizedSvg).not.toContain("<script");
  });

  it("renders the first page of a PDF", async () => {
    const result = await normaliseUpload(makePdf());
    expect(result.detected).toBe("pdf");
    expect(result.source.format).toBe("png");
    expect(result.source.width).toBe(result.source.height);
    const { dominant } = await sharp(result.source.bytes).stats();
    expect(dominant).toBeDefined();
  });

  it("rejects empty, oversized, unknown and corrupt files with friendly errors", async () => {
    expect(await errorCode(normaliseUpload(new Uint8Array()))).toBe("empty");
    expect(await errorCode(normaliseUpload(new Uint8Array(15 * 1024 * 1024 + 1)))).toBe(
      "too_large",
    );
    expect(await errorCode(normaliseUpload(Buffer.from("just some text")))).toBe(
      "unsupported_type",
    );
    const truncated = (await makeImage("png")).subarray(0, 40);
    expect(await errorCode(normaliseUpload(truncated))).toBe("corrupt");
    expect(await errorCode(normaliseUpload(Buffer.from("%PDF-1.4 garbage")))).toBe("corrupt");
  });
});

describe("crop and rotate", () => {
  it("clamps crops to the image and treats full-image crops as no crop", () => {
    const size = { width: 100, height: 50 };
    expect(normaliseCrop({ x: -5, y: 10, width: 200, height: 20 }, size)).toEqual({
      x: 0,
      y: 10,
      width: 100,
      height: 20,
    });
    expect(normaliseCrop({ x: 0, y: 0, width: 100, height: 50 }, size)).toBeNull();
    expect(() => normaliseCrop({ x: 0, y: 0, width: 4, height: 4 }, size)).toThrow(/too small/);
    expect(() => normaliseCrop({ x: Number.NaN, y: 0, width: 50, height: 50 }, size)).toThrow(
      UploadError,
    );
  });

  it("rotates before cropping, in rotated coordinates", async () => {
    const source = await makeImage("png", 400, 200);
    const result = await createDerivatives(source, {
      rotation: 90,
      crop: { x: 0, y: 0, width: 200, height: 100 },
    });
    expect(result.working).toMatchObject({ width: 200, height: 100 });
    const rotatedOnly = await createDerivatives(source, { rotation: 270 });
    expect(rotatedOnly.working).toMatchObject({ width: 200, height: 400 });
  });

  it("creates a small thumbnail", async () => {
    const result = await createDerivatives(await makeImage("jpeg", 3000, 1500));
    const meta = await sharp(result.thumbnail).metadata();
    expect(meta.format).toBe("webp");
    expect(Math.max(meta.width!, meta.height!)).toBe(480);
    expect(result.working.width).toBe(2048);
  });
});
