import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import { requestStructured, type AiErrorCopy, type ContentBlock } from "@/lib/ai/anthropic";

import { tutorialSystemPrompt, tutorialUserText } from "../prompt";
import { modelTutorialSchema } from "../schema";
import type { TutorialProvider } from "./types";

const OUTPUT_FORMAT = betaZodOutputFormat(modelTutorialSchema);

const COPY: AiErrorCopy = {
  not_configured: "AI tutorials aren’t set up correctly on this site.",
  bad_input: "This tutorial couldn’t be written. Try making the plan again.",
  refused: "A tutorial can’t be written for this design. Please choose a different design.",
  truncated:
    "This design needs too many steps to write in one go. Try removing some small parts in your review.",
  invalid_output: "The tutorial came back in an unexpected shape.",
  fallback: "Something went wrong while writing your tutorial.",
};

/**
 * Medium effort keeps a long tutorial within the job's time limit; the
 * validator and one corrected retry catch mistakes.
 */
export function createAnthropicTutorialProvider(opts: {
  apiKey: string;
  model: string;
  client?: Anthropic;
}): TutorialProvider {
  const client = opts.client ?? new Anthropic({ apiKey: opts.apiKey, maxRetries: 1 });

  return {
    name: "anthropic",
    model: opts.model,
    isMock: false,
    write(input) {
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
        text: tutorialUserText({
          plan: input.plan,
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
        system: tutorialSystemPrompt(),
        schema: modelTutorialSchema,
        jsonSchema: OUTPUT_FORMAT.schema,
        copy: COPY,
        content,
        effort: "medium",
        maxTokens: 48000,
        timeoutMs: 4 * 60 * 1000,
      });
    },
  };
}
