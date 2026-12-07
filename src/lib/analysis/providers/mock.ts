import sharp from "sharp";

import type { ModelAnalysis } from "../schema";
import type { AnalysisProvider } from "./types";

/**
 * MOCK provider for development without an AI key. It is never presented as
 * AI: rows are stored with is_mock = true and every text field says so.
 * Only the colour palette is real — measured from the image's pixels.
 */
export const MOCK_MODEL = "mock-analysis-v1";
export const MOCK_LABEL = "[Mock — not AI]";

const toHex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`.toUpperCase();

/** Most common colours, quantised and de-duplicated by visual distance. */
export async function measurePalette(bytes: Uint8Array, max = 6): Promise<string[]> {
  const { data, info } = await sharp(bytes)
    .flatten({ background: "#ffffff" })
    .resize(64, 64, { fit: "inside" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const counts = new Map<string, { n: number; rgb: [number, number, number] }>();
  for (let i = 0; i < data.length; i += info.channels) {
    const q = (v: number) => Math.min(255, Math.round(v / 24) * 24);
    const rgb: [number, number, number] = [q(data[i]!), q(data[i + 1]!), q(data[i + 2]!)];
    const key = rgb.join(",");
    const entry = counts.get(key) ?? { n: 0, rgb };
    entry.n++;
    counts.set(key, entry);
  }
  const picked: [number, number, number][] = [];
  for (const { rgb } of [...counts.values()].sort((a, b) => b.n - a.n)) {
    const far = picked.every((p) => Math.hypot(p[0] - rgb[0], p[1] - rgb[1], p[2] - rgb[2]) > 60);
    if (far) picked.push(rgb);
    if (picked.length >= max) break;
  }
  return picked.map((c) => toHex(...c));
}

export function createMockAnalysisProvider(opts: { delayMs?: number } = {}): AnalysisProvider {
  return {
    name: "mock",
    model: MOCK_MODEL,
    isMock: true,
    async analyse({ image }) {
      if (opts.delayMs) await new Promise((r) => setTimeout(r, opts.delayMs));
      const colours = await measurePalette(image.bytes);
      const { width: w, height: h } = image;
      const roles = [
        "background",
        "primary",
        "secondary",
        "accent",
        "outline",
        "highlight",
      ] as const;
      const output: ModelAnalysis = {
        suitability: {
          verdict: "good",
          reasons: [
            `${MOCK_LABEL} Placeholder verdict. Connect an AI provider for a real assessment.`,
          ],
        },
        summary: `${MOCK_LABEL} AI is not connected, so this is sample data, not an analysis of your design. Only the colour palette was measured from your image.`,
        designType: "other",
        style: {
          keywords: ["mock"],
          description: `${MOCK_LABEL} No style analysis was performed.`,
        },
        canvas: {
          orientation: w === h ? "square" : w > h ? "landscape" : "portrait",
          background: `${MOCK_LABEL} Not analysed.`,
          backgroundHex: colours[0] ?? null,
        },
        palette: colours.map((hex, i) => ({
          hex,
          name: `Measured colour ${i + 1}`,
          role: roles[i] ?? "accent",
          usage: "Measured from image pixels (not AI).",
        })),
        components: [
          {
            id: "c1",
            name: "Sample component A (mock)",
            description: `${MOCK_LABEL} Placeholder showing how components will appear.`,
            kind: "shape",
            geometry: "ellipse",
            box: { x: w * 0.2, y: h * 0.2, width: w * 0.35, height: h * 0.35 },
            layer: 1,
            count: 1,
            symmetry: "none",
            fillHex: colours[1] ?? null,
            strokeHex: null,
            strokeWeight: "none",
            effects: [],
            parentId: null,
            confidence: 0,
            uncertainty: "Mock data — nothing was actually detected.",
          },
          {
            id: "c2",
            name: "Sample component B (mock)",
            description: `${MOCK_LABEL} Placeholder showing how components will appear.`,
            kind: "shape",
            geometry: "rectangle",
            box: { x: w * 0.5, y: h * 0.5, width: w * 0.3, height: h * 0.3 },
            layer: 2,
            count: 1,
            symmetry: "none",
            fillHex: colours[2] ?? null,
            strokeHex: null,
            strokeWeight: "none",
            effects: [],
            parentId: null,
            confidence: 0,
            uncertainty: "Mock data — nothing was actually detected.",
          },
        ],
        typography: [],
        layout: { composition: `${MOCK_LABEL} Not analysed.`, symmetry: "none" },
        difficulty: {
          level: "beginner",
          estimatedMinutes: 30,
          reasons: [`${MOCK_LABEL} Placeholder estimate.`],
        },
        skillsPractised: [],
        uncertainties: ["This is mock output. Connect an AI provider for a real analysis."],
        overallConfidence: 0,
      };
      return {
        output,
        model: MOCK_MODEL,
        usage: [
          {
            model: MOCK_MODEL,
            inputTokens: 0,
            outputTokens: 0,
            cacheWriteTokens: 0,
            cacheReadTokens: 0,
          },
        ],
      };
    },
  };
}
