import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import { AiError } from "@/lib/ai/errors";
import type { TokenUsage } from "@/lib/ai/pricing";

import { ANALYSIS_SYSTEM_PROMPT, analysisUserText } from "../prompt";
import { modelAnalysisSchema } from "../schema";
import type { AnalysisProvider } from "./types";

type BetaMessage = Anthropic.Beta.BetaMessage;

const OUTPUT_FORMAT = betaZodOutputFormat(modelAnalysisSchema);

/** Token usage per model that ran (the requested model, then any fallback). */
export function usageFromMessage(message: BetaMessage, requestedModel: string): TokenUsage[] {
  const iterations = message.usage.iterations ?? [];
  const parts: TokenUsage[] = [];
  for (const it of iterations) {
    if (it.type !== "message" && it.type !== "fallback_message") continue;
    parts.push({
      model: it.type === "fallback_message" ? String(it.model) : requestedModel,
      inputTokens: it.input_tokens,
      outputTokens: it.output_tokens,
      cacheWriteTokens: it.cache_creation_input_tokens ?? 0,
      cacheReadTokens: it.cache_read_input_tokens ?? 0,
    });
  }
  if (parts.length > 0) return parts;
  return [
    {
      model: String(message.model),
      inputTokens: message.usage.input_tokens,
      outputTokens: message.usage.output_tokens,
      cacheWriteTokens: message.usage.cache_creation_input_tokens ?? 0,
      cacheReadTokens: message.usage.cache_read_input_tokens ?? 0,
    },
  ];
}

/** Map SDK errors to learner-safe AiErrors. */
export function toAiError(error: unknown): AiError {
  if (error instanceof AiError) return error;
  if (error instanceof Anthropic.RateLimitError) {
    return new AiError(
      "rate_limited",
      "The AI service is busy right now. Please try again in a minute.",
      true,
      { cause: error },
    );
  }
  if (error instanceof Anthropic.InternalServerError) {
    return new AiError(
      "overloaded",
      "The AI service is having a moment. Please try again shortly.",
      true,
      { cause: error },
    );
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return new AiError("unavailable", "We couldn’t reach the AI service. Please try again.", true, {
      cause: error,
    });
  }
  if (
    error instanceof Anthropic.AuthenticationError ||
    error instanceof Anthropic.PermissionDeniedError
  ) {
    return new AiError(
      "not_configured",
      "AI analysis isn’t set up correctly on this site.",
      false,
      { cause: error },
    );
  }
  if (error instanceof Anthropic.BadRequestError) {
    return new AiError(
      "bad_input",
      "This image couldn’t be analysed. Try re-uploading it as a PNG or JPG.",
      false,
      { cause: error },
    );
  }
  return new AiError("unavailable", "Something went wrong while analysing your design.", true, {
    cause: error,
  });
}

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
    async analyse(input) {
      let message: BetaMessage;
      try {
        // Streamed so a long response never hits an HTTP timeout; we only need the final message.
        message = await client.beta.messages
          .stream(
            {
              model: opts.model,
              max_tokens: 32000,
              betas: ["server-side-fallback-2026-07-01"],
              fallbacks: "default",
              output_config: {
                effort: "high",
                format: { type: "json_schema", schema: OUTPUT_FORMAT.schema },
              },
              system: ANALYSIS_SYSTEM_PROMPT,
              messages: [
                {
                  role: "user",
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
                },
              ],
            },
            { timeout: 5 * 60 * 1000 },
          )
          .finalMessage();
      } catch (error) {
        throw toAiError(error);
      }

      const usage = usageFromMessage(message, opts.model);
      if (message.stop_reason === "refusal") {
        throw new AiError(
          "refused",
          "This image can’t be analysed. Please choose a different design.",
          false,
          { usage },
        );
      }
      if (message.stop_reason === "max_tokens") {
        throw new AiError(
          "truncated",
          "This design is too detailed to analyse in one go. Try cropping to the main part.",
          false,
          { usage },
        );
      }

      const text = message.content
        .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
        .map((b) => b.text)
        .join("");
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch (cause) {
        throw new AiError("invalid_output", "The analysis came back incomplete.", true, {
          cause,
          usage,
        });
      }
      const parsed = modelAnalysisSchema.safeParse(json);
      if (!parsed.success) {
        throw new AiError(
          "invalid_output",
          "The analysis came back in an unexpected shape.",
          true,
          {
            cause: parsed.error,
            usage,
          },
        );
      }
      return { output: parsed.data, model: String(message.model), usage };
    },
  };
}
