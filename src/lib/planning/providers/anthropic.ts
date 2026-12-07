import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import { requestStructured, type AiErrorCopy, type ContentBlock } from "@/lib/ai/anthropic";

import { planningSystemPrompt, planningUserText } from "../prompt";
import { modelPlanSchema } from "../schema";
import type { PlanProvider } from "./types";

const OUTPUT_FORMAT = betaZodOutputFormat(modelPlanSchema);

const COPY: AiErrorCopy = {
  not_configured: "AI planning isn’t set up correctly on this site.",
  bad_input: "This design couldn’t be planned. Try re-analysing it.",
  refused: "This design can’t be planned. Please choose a different design.",
  truncated: "This design is too complex to plan in one go. Try removing some small parts.",
  invalid_output: "The build plan came back in an unexpected shape.",
  fallback: "Something went wrong while planning your build.",
};

export function createAnthropicPlanProvider(opts: {
  apiKey: string;
  model: string;
  client?: Anthropic;
}): PlanProvider {
  const client = opts.client ?? new Anthropic({ apiKey: opts.apiKey, maxRetries: 2 });

  return {
    name: "anthropic",
    model: opts.model,
    isMock: false,
    plan(input) {
      const content: ContentBlock[] = [];
      if (input.image) {
        content.push({
          type: "image",
          source: {
            type: "base64",
            media_type: input.image.mediaType,
            data: input.image.bytes.toString("base64"),
          },
        });
      }
      content.push({
        type: "text",
        text: planningUserText({
          analysis: input.analysis,
          learner: input.learner,
          title: input.project.title,
          notes: input.notes,
          feedback: input.feedback,
        }),
      });
      return requestStructured({
        client,
        model: opts.model,
        system: planningSystemPrompt(),
        schema: modelPlanSchema,
        jsonSchema: OUTPUT_FORMAT.schema,
        copy: COPY,
        content,
      });
    },
  };
}
