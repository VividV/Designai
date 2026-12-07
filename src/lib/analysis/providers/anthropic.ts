import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import {
  requestStructured,
  toAiError as toAiErrorWithCopy,
  usageFromMessage,
  type AiErrorCopy,
} from "@/lib/ai/anthropic";

import { ANALYSIS_SYSTEM_PROMPT, analysisUserText } from "../prompt";
import { modelAnalysisSchema } from "../schema";
import type { AnalysisProvider } from "./types";

export { usageFromMessage };

const OUTPUT_FORMAT = betaZodOutputFormat(modelAnalysisSchema);

const COPY: AiErrorCopy = {
  not_configured: "AI analysis isn’t set up correctly on this site.",
  bad_input: "This image couldn’t be analysed. Try re-uploading it as a PNG or JPG.",
  refused: "This image can’t be analysed. Please choose a different design.",
  truncated: "This design is too detailed to analyse in one go. Try cropping to the main part.",
  invalid_output: "The analysis came back in an unexpected shape.",
  fallback: "Something went wrong while analysing your design.",
};

/** Map SDK errors to learner-safe AiErrors worded for analysis. */
export const toAiError = (error: unknown) => toAiErrorWithCopy(error, COPY);

export function createAnthropicAnalysisProvider(opts: {
  apiKey: string;
  model: string;
  client?: Anthropic;
}): AnalysisProvider {
  const client = opts.client ?? new Anthropic({ apiKey: opts.apiKey, maxRetries: 2 });

  return {
    name: "anthropic",
    model: opts.model,
    isMock: false,
    analyse(input) {
      return requestStructured({
        client,
        model: opts.model,
        system: ANALYSIS_SYSTEM_PROMPT,
        schema: modelAnalysisSchema,
        jsonSchema: OUTPUT_FORMAT.schema,
        copy: COPY,
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: input.image.mediaType,
              data: input.image.bytes.toString("base64"),
            },
          },
          {
            type: "text",
            text: analysisUserText({
              imageWidth: input.image.width,
              imageHeight: input.image.height,
              title: input.project.title,
              notes: input.project.description,
              skillLevel: input.learner.skillLevel,
            }),
          },
        ],
      });
    },
  };
}
