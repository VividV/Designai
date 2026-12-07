import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import type { z } from "zod";

import { AiError, type AiErrorCode } from "@/lib/ai/errors";
import type { TokenUsage } from "@/lib/ai/pricing";

type BetaMessage = Anthropic.Beta.BetaMessage;
export type ContentBlock = Anthropic.Beta.BetaContentBlockParam;

/** Learner-facing wording per failure, so each feature can explain itself. */
export type AiErrorCopy = Partial<Record<AiErrorCode | "fallback", string>>;

const DEFAULT_COPY: Required<AiErrorCopy> = {
  not_configured: "AI isn’t set up correctly on this site.",
  refused: "This request can’t be completed. Please try something different.",
  invalid_output: "The AI response came back in an unexpected shape.",
  truncated: "This was too much to handle in one go. Try something simpler.",
  rate_limited: "The AI service is busy right now. Please try again in a minute.",
  overloaded: "The AI service is having a moment. Please try again shortly.",
  unavailable: "We couldn’t reach the AI service. Please try again.",
  bad_input: "This input couldn’t be processed.",
  fallback: "Something went wrong with the AI service. Please try again.",
};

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

/** Map SDK errors to learner-safe AiErrors (never exposes SDK messages). */
export function toAiError(error: unknown, copy: AiErrorCopy = {}): AiError {
  if (error instanceof AiError) return error;
  const say = (code: keyof typeof DEFAULT_COPY) => copy[code] ?? DEFAULT_COPY[code];
  if (error instanceof Anthropic.RateLimitError) {
    return new AiError("rate_limited", say("rate_limited"), true, { cause: error });
  }
  if (error instanceof Anthropic.InternalServerError) {
    return new AiError("overloaded", say("overloaded"), true, { cause: error });
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return new AiError("unavailable", say("unavailable"), true, { cause: error });
  }
  if (
    error instanceof Anthropic.AuthenticationError ||
    error instanceof Anthropic.PermissionDeniedError
  ) {
    return new AiError("not_configured", say("not_configured"), false, { cause: error });
  }
  if (error instanceof Anthropic.BadRequestError) {
    return new AiError("bad_input", say("bad_input"), false, { cause: error });
  }
  return new AiError("unavailable", say("fallback"), true, { cause: error });
}

/**
 * One streamed request whose answer must match a JSON schema (structured
 * output), parsed and validated with zod. Streaming avoids HTTP timeouts on
 * long answers; only the final message is used.
 */
export async function requestStructured<T>(opts: {
  client: Anthropic;
  model: string;
  system: string;
  content: ContentBlock[];
  /** Validates the parsed JSON. */
  schema: z.ZodType<T>;
  /** JSON schema sent to the API (from betaZodOutputFormat). */
  jsonSchema: Record<string, unknown>;
  effort?: "low" | "medium" | "high";
  maxTokens?: number;
  timeoutMs?: number;
  copy?: AiErrorCopy;
}): Promise<{ output: T; model: string; usage: TokenUsage[] }> {
  const copy = opts.copy ?? {};
  const say = (code: keyof typeof DEFAULT_COPY) => copy[code] ?? DEFAULT_COPY[code];

  let message: BetaMessage;
  try {
    message = await opts.client.beta.messages
      .stream(
        {
          model: opts.model,
          // Thinking counts towards max_tokens, so leave generous room.
          max_tokens: opts.maxTokens ?? 32000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          output_config: {
            effort: opts.effort ?? "high",
            format: { type: "json_schema", schema: opts.jsonSchema },
          },
          system: opts.system,
          messages: [{ role: "user", content: opts.content }],
        },
        { timeout: opts.timeoutMs ?? 5 * 60 * 1000 },
      )
      .finalMessage();
  } catch (error) {
    throw toAiError(error, copy);
  }

  const usage = usageFromMessage(message, opts.model);
  if (message.stop_reason === "refusal") {
    throw new AiError("refused", say("refused"), false, { usage });
  }
  if (message.stop_reason === "max_tokens") {
    throw new AiError("truncated", say("truncated"), false, { usage });
  }

  const text = message.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (cause) {
    throw new AiError("invalid_output", say("invalid_output"), true, { cause, usage });
  }
  const parsed = opts.schema.safeParse(json);
  if (!parsed.success) {
    throw new AiError("invalid_output", say("invalid_output"), true, {
      cause: parsed.error,
      usage,
    });
  }
  return { output: parsed.data, model: String(message.model), usage };
}
