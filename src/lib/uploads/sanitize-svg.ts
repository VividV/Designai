import createDOMPurify from "dompurify";
import { JSDOM } from "jsdom";

import { UploadError } from "./errors";

const SAFE_DATA_IMAGE = /^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=\s]+$/i;

/** Only same-document fragment links or embedded raster data are allowed. */
function isSafeReference(value: string): boolean {
  const v = value.trim();
  return v.startsWith("#") || SAFE_DATA_IMAGE.test(v);
}

/** Remove external references from CSS (url(), @import), keeping #fragment refs. */
export function sanitizeCss(css: string): string {
  return css
    .replace(/@import[^;]*;?/gi, "")
    .replace(/expression\s*\(/gi, "")
    .replace(/url\(\s*(['"]?)(.*?)\1\s*\)/gi, (match, _q, ref: string) =>
      isSafeReference(ref) ? match : "none",
    );
}

/**
 * Sanitise an SVG so it is safe to store, render to raster (librsvg) and show
 * in a browser. Removes scripts, event handlers, foreignObject, external
 * resources (http, file, javascript: URLs) and entity declarations.
 */
export function sanitizeSvg(input: Uint8Array | string): string {
  const raw = typeof input === "string" ? input : new TextDecoder().decode(input);

  // Entity declarations enable XXE / "billion laughs" attacks. Legit SVGs
  // exported by design tools do not need them.
  if (/<!ENTITY/i.test(raw)) {
    throw new UploadError(
      "unsafe_svg",
      "This SVG contains features we can’t safely open. Try exporting it again, or upload a PNG instead.",
    );
  }

  const window = new JSDOM("").window;
  const purify = createDOMPurify(window as unknown as Parameters<typeof createDOMPurify>[0]);

  purify.addHook("uponSanitizeAttribute", (_node, data) => {
    const name = data.attrName.toLowerCase();
    if (name === "href" || name === "xlink:href" || name === "src") {
      if (!isSafeReference(data.attrValue)) data.keepAttr = false;
    }
    if (name === "style") data.attrValue = sanitizeCss(data.attrValue);
    // Presentation attributes such as fill="url(http://…)" are also references.
    if (/url\(/i.test(data.attrValue)) data.attrValue = sanitizeCss(data.attrValue);
  });
  purify.addHook("uponSanitizeElement", (node) => {
    if (node.nodeName.toLowerCase() === "style" && node.textContent) {
      node.textContent = sanitizeCss(node.textContent);
    }
  });

  const clean = purify.sanitize(raw, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_TAGS: ["style", "use"],
    FORBID_TAGS: [
      "script",
      "foreignObject",
      "iframe",
      "embed",
      "object",
      "audio",
      "video",
      "animate",
      "set",
    ],
    FORBID_ATTR: ["onload", "onerror", "onclick", "onmouseover"],
    ALLOW_DATA_ATTR: false,
    WHOLE_DOCUMENT: false,
  });

  if (!/^\s*<svg[\s>]/i.test(clean)) {
    throw new UploadError(
      "corrupt",
      "We couldn’t read this SVG. Try exporting it again, or upload a PNG instead.",
    );
  }
  const withNs = /xmlns=/.test(clean.slice(0, 500))
    ? clean
    : clean.replace(/^\s*<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  return `<?xml version="1.0" encoding="UTF-8"?>\n${withNs}`;
}
