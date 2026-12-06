import "server-only";

import { PDF_RENDER_MAX_EDGE } from "./constants";
import { UploadError } from "./errors";

/** Render the first page of a PDF to a PNG with a white background. */
export async function renderPdfFirstPage(bytes: Uint8Array): Promise<Buffer> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  // Scripting is not supported by pdf.js in Node and no fonts or external
  // resources are fetched; only the drawing operators are rasterised.
  const task = pdfjs.getDocument({
    data: new Uint8Array(bytes), // pdf.js takes ownership of the buffer
    disableFontFace: true,
    useSystemFonts: false,
    enableXfa: false,
    stopAtErrors: false,
    verbosity: 0,
  });
  try {
    const doc = await task.promise;
    if (doc.numPages < 1) {
      throw new UploadError("empty_pdf", "This PDF has no pages.");
    }
    const page = await doc.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(4, PDF_RENDER_MAX_EDGE / Math.max(base.width, base.height));
    const viewport = page.getViewport({ scale });
    const factory = doc.canvasFactory as {
      create(
        w: number,
        h: number,
      ): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D };
    };
    const { canvas, context } = factory.create(
      Math.ceil(viewport.width),
      Math.ceil(viewport.height),
    );
    // White page background, like the PDF would appear in a viewer.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: context, viewport }).promise;
    return (canvas as unknown as { toBuffer(type: string): Buffer }).toBuffer("image/png");
  } catch (error) {
    if (error instanceof UploadError) throw error;
    const name = (error as { name?: string })?.name;
    if (name === "PasswordException") {
      throw new UploadError(
        "encrypted_pdf",
        "This PDF is password-protected. Remove the password, or export the page as a PNG, and try again.",
      );
    }
    throw new UploadError(
      "corrupt",
      "We couldn’t open this PDF. Try exporting the design as a PNG or JPG instead.",
    );
  } finally {
    await task.destroy();
  }
}
